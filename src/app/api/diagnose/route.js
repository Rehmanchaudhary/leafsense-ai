/* Backend leaf-disease inference: POST /api/diagnose
 *
 * Contract
 *   POST multipart/form-data with an "image" file field (JPEG/PNG/WebP,
 *   max 10 MB). This is the one supported request shape; the scan page
 *   sends the original uploaded file so the server preprocesses exactly
 *   the photo the farmer took.
 *
 *   200 { source: "backend", modelVersion, dataset, threshold,
 *         top5: [{ label, confidence }], accepted }
 *       accepted = top confidence >= threshold from labels.json. A
 *       low-confidence result is still returned with accepted:false —
 *       the caller must not present it as a diagnosis.
 *   400 { error: "bad_image" | "bad_request", message }
 *   413 { error: "image_too_large", message }
 *   503 { error: "model_unavailable", message } — model files absent or
 *       failed to load. Never a fabricated diagnosis.
 *   500 { error: "inference_failed", message }
 *
 *   GET returns status without running inference:
 *   200 { ready: boolean, modelVersion?, dataset?, threshold? }
 *       (ready:false while the model files are not deployed yet; the
 *       metadata fields are included only when labels.json is readable.)
 *
 * Implementation notes
 *   - Same model files as the on-device path: public/models/
 *     plant-disease.onnx (input "input" float32 [1,3,224,224],
 *     ImageNet-normalized RGB; output "logits") and labels.json
 *     ({ modelVersion, dataset, inputSize, mean, std, threshold,
 *     labels[] }), read from disk under process.cwd().
 *   - Inference runs on onnxruntime-web's WASM backend in Node — the
 *     package already ships a Node entry point and the same self-hosted
 *     WASM binaries in public/ort/ serve both browser and server, so
 *     there is no native onnxruntime-node binary to bundle. That avoids
 *     the Vercel serverless caveats of onnxruntime-node (platform
 *     binaries, output-file tracing for .node/.so files, function size).
 *     Caveats that remain on Vercel: public/ files must be traced into
 *     the function bundle (see outputFileTracingIncludes in
 *     next.config.mjs), the first request pays WASM + model load
 *     (cold start), and single-threaded WASM is slower than native —
 *     acceptable for a verification path; on-device stays primary.
 *   - The session is a module-level singleton, cached across requests
 *     on a warm instance. A failed load clears the cache so a later
 *     request can retry once the model files land.
 *   - Preprocessing mirrors src/lib/inference.js: EXIF-rotate,
 *     center-crop to square, resize to inputSize, ImageNet normalize
 *     with mean/std from labels.json (defaults below). */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { rateLimit, tooManyRequests } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL_PATH = path.join(process.cwd(), "public", "models", "plant-disease.onnx");
const LABELS_PATH = path.join(process.cwd(), "public", "models", "labels.json");
const ORT_WASM_DIR = path.join(process.cwd(), "public", "ort") + path.sep;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const DEFAULT_INPUT_SIZE = 224;
const DEFAULT_MEAN = [0.485, 0.456, 0.406];
const DEFAULT_STD = [0.229, 0.224, 0.225];
/* Safety fallback only if labels.json omits a threshold (same rule as
 * the on-device path): below 50% a prediction is never a diagnosis. */
const FALLBACK_THRESHOLD = 0.5;

function errorResponse(status, error, message) {
  return NextResponse.json({ error, message }, { status });
}

function unavailable(message, cause) {
  const err = new Error(message);
  err.code = "MODEL_UNAVAILABLE";
  if (cause) err.cause = cause;
  return err;
}

async function readMetadata() {
  let raw;
  try {
    raw = await readFile(LABELS_PATH, "utf8");
  } catch (err) {
    throw unavailable(
      "The disease model is not deployed on the server yet (labels.json is missing). On-device diagnosis still works.",
      err
    );
  }
  let meta;
  try {
    meta = JSON.parse(raw);
  } catch (err) {
    throw unavailable("The disease model metadata on the server could not be read.", err);
  }
  if (!meta || !Array.isArray(meta.labels) || meta.labels.length === 0) {
    throw unavailable("The disease model metadata on the server contains no labels.");
  }
  return {
    modelVersion: meta.modelVersion ?? "unknown",
    dataset: meta.dataset ?? "unknown dataset",
    inputSize:
      Number.isInteger(meta.inputSize) && meta.inputSize > 0
        ? meta.inputSize
        : DEFAULT_INPUT_SIZE,
    mean: Array.isArray(meta.mean) && meta.mean.length === 3 ? meta.mean : DEFAULT_MEAN,
    std: Array.isArray(meta.std) && meta.std.length === 3 ? meta.std : DEFAULT_STD,
    threshold:
      typeof meta.threshold === "number" && meta.threshold > 0 && meta.threshold < 1
        ? meta.threshold
        : FALLBACK_THRESHOLD,
    labels: meta.labels,
  };
}

async function createSession() {
  const metadata = await readMetadata();
  let modelBytes;
  try {
    modelBytes = await readFile(MODEL_PATH);
  } catch (err) {
    throw unavailable(
      "The disease model is not deployed on the server yet (plant-disease.onnx is missing). On-device diagnosis still works.",
      err
    );
  }
  // Dynamic imports keep the WASM runtime and sharp out of any bundle
  // that does not serve this route; both are server-external packages
  // (see next.config.mjs).
  const ort = await import("onnxruntime-web");
  ort.env.wasm.wasmPaths = ORT_WASM_DIR;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  let session;
  try {
    session = await ort.InferenceSession.create(new Uint8Array(modelBytes), {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all",
    });
  } catch (err) {
    throw unavailable("The disease model could not be loaded on the server.", err);
  }
  return { ort, session, metadata };
}

/* Module-level singleton: one session per warm server instance.
 * A failed load clears the cache so the next request retries instead
 * of replaying the failure (e.g. after the model files are deployed). */
let sessionPromise = null;
function loadModel() {
  if (!sessionPromise) {
    sessionPromise = createSession().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

/* Decode + EXIF-rotate + center-crop/resize to inputSize + ImageNet
 * normalize into a CHW float32 tensor. Throws { code: "BAD_IMAGE" }
 * for anything sharp cannot decode as an image. */
async function preprocess(ort, imageBuffer, metadata) {
  const sharp = (await import("sharp")).default;
  const size = metadata.inputSize;
  let data;
  let info;
  try {
    ({ data, info } = await sharp(imageBuffer, { failOn: "error" })
      .rotate()
      .resize(size, size, { fit: "cover", position: "centre" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }));
  } catch (err) {
    const bad = new Error("The uploaded file could not be decoded as an image. Send a JPEG or PNG leaf photo.");
    bad.code = "BAD_IMAGE";
    bad.cause = err;
    throw bad;
  }
  if (info.width !== size || info.height !== size || info.channels !== 3) {
    const bad = new Error("The uploaded image could not be prepared for analysis.");
    bad.code = "BAD_IMAGE";
    throw bad;
  }
  const plane = size * size;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) {
      input[c * plane + i] = (data[i * 3 + c] / 255 - metadata.mean[c]) / metadata.std[c];
    }
  }
  return new ort.Tensor("float32", input, [1, 3, size, size]);
}

function softmaxTopK(logits, labels, k) {
  const max = Math.max(...logits);
  const exps = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps
    .map((v, i) => ({ label: labels[i], confidence: v / sum }))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, k);
}

export async function GET() {
  try {
    const metadata = await readMetadata();
    // Labels alone do not mean inference can run; require the model
    // file to exist too, without paying session creation here.
    try {
      const { stat } = await import("node:fs/promises");
      const info = await stat(MODEL_PATH);
      if (!info.isFile() || info.size === 0) throw new Error("empty model file");
    } catch {
      return NextResponse.json({
        ready: false,
        modelVersion: metadata.modelVersion,
        dataset: metadata.dataset,
        threshold: metadata.threshold,
      });
    }
    return NextResponse.json({
      ready: true,
      modelVersion: metadata.modelVersion,
      dataset: metadata.dataset,
      threshold: metadata.threshold,
    });
  } catch {
    return NextResponse.json({ ready: false });
  }
}

export async function POST(request) {
  const rl = rateLimit(request, "diagnose", { limit: 30, windowMs: 60_000 });
  if (rl.limited) return tooManyRequests(rl.retryAfterSec, "Too many diagnosis requests from this connection. On-device diagnosis still works; please wait a moment before server verification.");
  let form;
  try {
    form = await request.formData();
  } catch {
    return errorResponse(
      400,
      "bad_request",
      'Send the leaf photo as multipart/form-data with an "image" file field.'
    );
  }
  const image = form.get("image");
  if (!image || typeof image === "string" || typeof image.arrayBuffer !== "function") {
    return errorResponse(
      400,
      "bad_request",
      'Missing "image" file field. Send the leaf photo as multipart/form-data with an "image" file field.'
    );
  }
  if (image.size === 0) {
    return errorResponse(400, "bad_image", "The uploaded image file is empty.");
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return errorResponse(
      413,
      "image_too_large",
      `The uploaded image is larger than ${MAX_IMAGE_BYTES / (1024 * 1024)} MB. Send a smaller leaf photo.`
    );
  }
  const imageBuffer = Buffer.from(await image.arrayBuffer());

  let model;
  try {
    model = await loadModel();
  } catch (err) {
    return errorResponse(
      503,
      "model_unavailable",
      err?.message || "The disease model is not available on the server yet."
    );
  }

  try {
    const tensor = await preprocess(model.ort, imageBuffer, model.metadata);
    const results = await model.session.run({ input: tensor });
    const output = results.logits ?? results[model.session.outputNames[0]];
    if (!output || !output.data) {
      return errorResponse(500, "inference_failed", "The model returned no output for this photo.");
    }
    if (output.data.length !== model.metadata.labels.length) {
      return errorResponse(
        500,
        "inference_failed",
        `Model output (${output.data.length} classes) does not match its label list (${model.metadata.labels.length}).`
      );
    }
    const top5 = softmaxTopK(output.data, model.metadata.labels, 5);
    return NextResponse.json({
      source: "backend",
      modelVersion: model.metadata.modelVersion,
      dataset: model.metadata.dataset,
      threshold: model.metadata.threshold,
      top5,
      accepted: top5[0].confidence >= model.metadata.threshold,
    });
  } catch (err) {
    if (err?.code === "BAD_IMAGE") {
      return errorResponse(400, "bad_image", err.message);
    }
    return errorResponse(
      500,
      "inference_failed",
      "Server-side analysis failed for this photo. The on-device result, if any, still stands."
    );
  }
}
