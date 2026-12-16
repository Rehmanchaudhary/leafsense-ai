/* On-device leaf-disease inference with ONNX Runtime Web.
 *
 * Model contract (files served from public/models/, produced by the
 * training pipeline — this module never invents a result if they are
 * missing):
 *   /models/plant-disease.onnx — input "input" float32 [1,3,224,224],
 *     ImageNet-normalized RGB; output "logits" [1,38].
 *   /models/labels.json — { modelVersion, dataset, inputSize, mean, std,
 *     threshold, testAccuracy (0-1), testImages, labels[38] } with labels
 *     in model output order.
 *
 * Everything runs in the browser: the runtime WASM is self-hosted under
 * /ort/ (see scripts/copy-ort.mjs) and precached by the service worker
 * together with the model, so scans keep working offline. Inference is
 * single-threaded (numThreads = 1) so the page does not need COOP/COEP
 * cross-origin-isolation headers on Vercel. */

const MODEL_URL = "/models/plant-disease.onnx";
const LABELS_URL = "/models/labels.json";
const DEFAULT_INPUT_SIZE = 224;
const DEFAULT_MEAN = [0.485, 0.456, 0.406];
const DEFAULT_STD = [0.229, 0.224, 0.225];
/* Safety fallback only if labels.json omits a threshold: below 50%
 * confidence a prediction is never presented as a diagnosis. The value
 * actually used is returned in the metadata and shown in the UI. */
const FALLBACK_THRESHOLD = 0.5;

let sessionPromise = null;

function unavailableError(message, cause) {
  const err = new Error(message);
  err.code = "MODEL_UNAVAILABLE";
  if (cause) err.cause = cause;
  return err;
}

async function fetchLabels() {
  let res;
  try {
    res = await fetch(LABELS_URL);
  } catch (err) {
    throw unavailableError(
      "The disease model could not be downloaded. Check your connection and try again.",
      err
    );
  }
  if (!res.ok) {
    throw unavailableError(
      `The disease model is not available on this deployment yet (labels request returned ${res.status}).`
    );
  }
  let meta;
  try {
    meta = await res.json();
  } catch (err) {
    throw unavailableError("The disease model metadata could not be read.", err);
  }
  if (!meta || !Array.isArray(meta.labels) || meta.labels.length === 0) {
    throw unavailableError("The disease model metadata contains no labels.");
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
    testAccuracy: typeof meta.testAccuracy === "number" ? meta.testAccuracy : null,
    testImages: Number.isInteger(meta.testImages) ? meta.testImages : null,
    testCorrect: Number.isInteger(meta.testCorrect) ? meta.testCorrect : null,
    labels: meta.labels,
  };
}

async function createSession() {
  if (typeof window === "undefined") {
    throw unavailableError("On-device inference only runs in the browser.");
  }
  // Dynamic import keeps the runtime out of the server bundle and loads it
  // only when a scan actually runs. The "/wasm" entry is the WASM-only
  // build (no WebGPU/WebGL payloads).
  const ort = await import("onnxruntime-web/wasm");
  ort.env.wasm.wasmPaths = "/ort/";
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;

  const metadata = await fetchLabels();
  let session;
  try {
    session = await ort.InferenceSession.create(MODEL_URL, {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all",
    });
  } catch (err) {
    throw unavailableError(
      "The disease model could not be loaded on this device. It may not be deployed yet, or the download was interrupted.",
      err
    );
  }
  return { ort, session, metadata };
}

/* Lazy singleton: the model + runtime load once per page session.
 * A failed load clears the cache so the user can retry (e.g. after
 * reconnecting) instead of being stuck with a rejected promise. */
function loadModel() {
  if (!sessionPromise) {
    sessionPromise = createSession().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

/* Center-crop to a square, resize to inputSize, and build a CHW float32
 * tensor normalized with the ImageNet mean/std from labels.json.
 * Accepts an HTMLImageElement or a canvas. */
function preprocess(ort, source, metadata) {
  const size = metadata.inputSize;
  const srcW = source.naturalWidth || source.width;
  const srcH = source.naturalHeight || source.height;
  if (!srcW || !srcH) throw new Error("The uploaded image could not be read.");

  const side = Math.min(srcW, srcH);
  const sx = Math.floor((srcW - side) / 2);
  const sy = Math.floor((srcH - side) / 2);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const plane = size * size;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) {
      input[c * plane + i] =
        (data[i * 4 + c] / 255 - metadata.mean[c]) / metadata.std[c];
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

/* Out-of-distribution guardrail signals from the full softmax:
 * entropy (nats, max ln(38)≈3.64) and top1-top2 margin. A photo the
 * model has never seen anything like tends to spread probability
 * across classes (high entropy, small margin) even when top-1 passes
 * the confidence threshold. Thresholds are conservative so normal
 * accepted scans still accept; see AI Lab. */
export const OOD_LIMITS = { maxEntropy: 1.8, minMargin: 0.1 };
export function oodStats(logits) {
  const max = Math.max(...logits);
  const exps = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((v) => v / sum).sort((a, b) => b - a);
  const entropy = -probs.reduce((s, p) => s + (p > 0 ? p * Math.log(p) : 0), 0);
  const margin = probs[0] - (probs[1] || 0);
  return {
    entropy, margin,
    uncertain: entropy > OOD_LIMITS.maxEntropy || margin < OOD_LIMITS.minMargin,
  };
}

/* Run one scan. Resolves to { top5: [{label, confidence}], metadata }.
 * Rejects with err.code === "MODEL_UNAVAILABLE" when the model files
 * cannot be loaded, so the UI can show an honest unavailable state
 * instead of a fabricated result. Confidence gating against
 * metadata.threshold is the caller's job. */
export async function runInference(source) {
  const { ort, session, metadata } = await loadModel();
  const tensor = preprocess(ort, source, metadata);
  const results = await session.run({ input: tensor });
  const output = results.logits ?? results[session.outputNames[0]];
  if (!output || !output.data) {
    throw new Error("The model returned no output for this photo.");
  }
  const logits = output.data;
  if (logits.length !== metadata.labels.length) {
    throw new Error(
      `Model output (${logits.length} classes) does not match its label list (${metadata.labels.length}).`
    );
  }
  return { top5: softmaxTopK(logits, metadata.labels, 5), ood: oodStats(logits), metadata };
}
