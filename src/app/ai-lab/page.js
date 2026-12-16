"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, FlaskConical, ScanSearch, ShieldCheck, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CONFUSION_LABELS, CONFUSION_MATRIX, FIELD_VALIDATION, FULL_EVAL,
  MODEL_CARD, OOD_RESULTS, QUANTIZATION,
} from "@/lib/modelMetrics";

/* AI Lab — Model Performance.
 * Every number is a measured result transcribed from the evaluation
 * record (files/model-evaluation.md). On 2026-12-16 the shipped model
 * was re-evaluated on the FULL 10,948-image held-out test split
 * (ml/evaluate_full.py): 95.35% accuracy, full 38x38 confusion matrix,
 * threshold curve and an out-of-distribution rejection test below.
 * Inference time is not quoted: it is device-dependent and
 * was not benchmarked as a single honest number. */

const SORTS = [
  ["f1-asc", "Weakest F1 first"],
  ["f1-desc", "Strongest F1 first"],
  ["crop", "Grouped by crop"],
];


/* Full academic model card (Mitchell et al., "Model Cards for Model
 * Reporting", 2019) + datasheet summary (Gebru et al., "Datasheets
 * for Datasets", 2021). Every number is a measured result from
 * modelMetrics.js; field validation is pending and no field-accuracy
 * figure is claimed anywhere. */
function downloadModelCard() {
  const m = MODEL_CARD, f = FULL_EVAL, o = OOD_RESULTS;
  const lines = [
    "# Model Card — Crop Disease Detection (MobileNetV2 + MLP-256)",
    "",
    "Format follows Mitchell et al. (2019), *Model Cards for Model Reporting*; the dataset",
    "section summarises a datasheet in the sense of Gebru et al. (2021), *Datasheets for Datasets*.",
    "",
    "## Model details",
    `- Architecture: ${m.architecture}`,
    `- Model version: ${m.version}`,
    `- Shipped file: ${m.onnxVariant}, ${m.onnxBytes.toLocaleString()} bytes`,
    `- Inference: ${m.inference}`,
    `- Decision rule: a diagnosis is shown only if top-1 confidence >= ${m.threshold}, softmax entropy <= 1.8 nats, top-1/top-2 margin >= 10 points, and the photo passes a >=15% green-leaf coverage gate; otherwise the scan is rejected with retake guidance`,
    `- Evaluation date of headline metrics: ${f.date} (full held-out test split)`,
    "",
    "## Intended use",
    "- Screening aid: identify which of 38 known crop-disease classes a single-leaf photo most resembles, then show verified cultural/mechanical control guidance (English / Roman Urdu) so the farmer can act early and confirm with a local agriculture expert.",
    "- Primary users: smallholder farmers and students in Punjab, Pakistan, including low-connectivity field use (the model runs on-device and offline after first load).",
    "- Intended as decision support with a human expert in the loop, not as an autonomous treatment prescriber.",
    "",
    "## Out-of-scope uses",
    "- Crops outside the 38 classes — in particular wheat, rice, cotton and sugarcane are NOT supported; the model has never seen them and will reject or misclassify such leaves.",
    "- Sole basis for chemical treatment decisions: the system never outputs chemical dosage or product rates; dosage must come from the registered product label and a local expert.",
    "- Diagnosis from a text or voice description (the chatbot refuses this and routes to photo scanning).",
    "- Whole-field / canopy / multi-leaf scenes, non-leaf objects, and clinical severity grading (the in-app severity figure is an experimental discolouration signal, not a classifier output or a clinical grade).",
    "- Any use that treats the lab-photo accuracy below as a field-accuracy guarantee.",
    "",
    "## Training data",
    `- Source dataset: ${m.dataset} — ${m.datasetImages.toLocaleString()} labelled images, ${m.classes} classes, ${m.species} species.`,
    "- Split: the dataset's own leaf-grouped split (train 43,356 / test 10,948), so photos of the same leaf stay on one side and near-duplicates cannot leak across train and test.",
    `- Subset actually trained on: stratified subset of at most 250 images/class, ${m.trainUsed.toLocaleString()} images (seed 42), plus one horizontal-flip copy each = ${m.trainRowsWithFlip.toLocaleString()} rows. The MobileNetV2 backbone was frozen (ImageNet-pretrained); only the MLP-256 head was trained.`,
    "- Head type was chosen on a separate validation holdout (MLP-256: 97.16% vs logistic regression 96.15%); the test set played no part in that choice.",
    "- Quantization (static int8 QDQ) was calibrated on training-subset images only. Test images were never used for training or calibration.",
    "",
    "## Evaluation data",
    `- Full held-out PlantVillage test split: ${f.n.toLocaleString()} images, all of them, re-measured ${f.date}; per-class support ranges from 32 (Potato Healthy) to 1,156 images.`,
    `- An earlier capped-subset evaluation (${m.earlierSubset.testImages.toLocaleString()} images, at most 60/class: ${m.earlierSubset.accuracy}%, macro F1 ${m.earlierSubset.macroF1}) is superseded by the full-split result and kept only for the record.`,
    "- Out-of-distribution rejection was measured separately (see Metrics).",
    `- Field validation: PENDING. ${FIELD_VALIDATION.note}`,
    "",
    "## Metrics (full held-out test split, unless labelled otherwise)",
    `- Accuracy: ${f.accuracy}% (${f.correct.toLocaleString()} / ${f.n.toLocaleString()} correct); 95% Wilson confidence interval ${f.wilson95[0]}%–${f.wilson95[1]}%`,
    `- Macro precision / recall / F1: ${f.macro.precision} / ${f.macro.recall} / ${f.macro.f1} (macro weights every class equally, including the weakest)`,
    `- Top-5 accuracy: ${f.top5Accuracy}%`,
    "- Weakest classes include Potato Healthy (F1 0.740, only 32 test images), Tomato Early blight (F1 0.746) and Corn Cercospora / Gray leaf spot (F1 0.830); errors concentrate between visually similar diseases of the same crop (full per-class table and 38x38 confusion matrix are shown on the AI Lab page).",
    "",
    "### Confidence-threshold trade-off (measured operating points, full test split)",
    "",
    "| Threshold | Coverage kept | Accuracy on kept scans | Errors rejected |",
    "|---|---|---|---|",
    ...f.thresholdCurve.map((t) => `| ${t.threshold.toFixed(2)}${t.threshold === 0.7 ? " (shipped)" : ""} | ${(t.coverage * 100).toFixed(1)}% (${t.kept.toLocaleString()}) | ${(t.keptAccuracy * 100).toFixed(2)}% | ${t.errorsRejected} of ${t.totalErrors} |`),
    "",
    "### Out-of-distribution rejection (app gates, measured 2026-12-16; small samples, indicative)",
    `- Non-plant objects (CIFAR-10, n=${o.categories.cifar10_objects.n}): ${(o.categories.cifar10_objects.rejectionRate * 100).toFixed(1)}% rejected, ${o.categories.cifar10_objects.acceptedAsDiagnosis} wrongly accepted`,
    `- Synthetic solids/gradients/noise (n=${o.categories.synthetic.n}): ${(o.categories.synthetic.rejectionRate * 100).toFixed(1)}% rejected, ${o.categories.synthetic.acceptedAsDiagnosis} wrongly accepted`,
    `- Heavily blurred leaf photos (n=${o.categories.blurred_leaves.n}): ${(o.categories.blurred_leaves.rejectionRate * 100).toFixed(1)}% rejected, ${o.categories.blurred_leaves.acceptedAsDiagnosis} wrongly accepted`,
    "- Quantization variant comparison was measured on the earlier capped subset (same 2,247 images for every variant): fp32 95.86% / macro F1 0.9581; dynamic int8 93.95% / 0.9387 (rejected, drop over one point); shipped static int8 95.37%* / 0.9531* (*subset figure; full-split headline above).",
    "- Inference latency is not quoted: it is device-dependent and was not benchmarked as a single honest number.",
    "",
    "## Limitations",
    "- Controlled backgrounds: PlantVillage leaves sit on plain backgrounds under controlled light. Cluttered field photos, multiple leaves, shadows and early-stage symptoms will score lower; the headline accuracy is a lab-photo benchmark, not a field claim, and field validation is still pending.",
    "- Closed set: the model always picks one of 38 classes. A crop or disease outside them is forced toward the nearest class; the confidence/entropy/margin gates only partly guard against this (see OOD results — rejection is high but not total).",
    "- Subset training: frozen backbone, flip-only augmentation, 9,340 of 43,356 training images — chosen to fit modest hardware. Fine-tuning on the full dataset is the improvement path.",
    "- Small classes have wide per-class confidence intervals (e.g. Potato Healthy, 32 test images).",
    "- Severity shown in the app is an experimental discolouration measurement, not a clinical severity grade and not an output of this classifier.",
    "",
    "## Ethical considerations",
    "- A false disease diagnosis can cause unnecessary spraying: cost to the farmer, pesticide resistance, and environmental harm. A false 'healthy' can let disease spread. The 0.7 rejection threshold, OOD gates and expert-confirmation wording exist to reduce both, at the cost of more retakes.",
    "- Chemical dosage is never generated by the model, the knowledge base or the optional LLM explainer; users are directed to the registered product label and a local agriculture expert.",
    "- Coverage inequity: Punjab staple crops (wheat, rice, cotton, sugarcane) are absent from the dataset, so the farmers who most need support for those crops cannot use this model for them yet; the app states this rather than guessing.",
    "- Privacy: photos are processed on-device by default and leave the device only on explicit server verification; account sync stores scan records, not photos. Per-user database rows are protected by Row Level Security.",
    "- Language access: guidance is provided in English and Roman Urdu; other regional languages are not yet covered.",
    "",
    "## Maintenance and versioning",
    `- This card describes exactly one artefact: version ${m.version}, ${m.onnxVariant}, ${m.onnxBytes.toLocaleString()} bytes. Any retraining, new classes or threshold change ships as a new version with a new card.`,
    "- A new version must be re-evaluated on the full held-out split (accuracy, macro F1, per-class table, threshold curve, OOD rejection) before release, and its numbers replace — never mix with — this card's.",
    "- Next scientific step: field-photo validation on independently collected, expert-labelled field images; until then no field-accuracy number is claimed. Adding Punjab staple crops requires a labelled field dataset collected with consent and expert verification, split so the same plant/field cannot leak across train and test.",
    "",
    "## Datasheet summary — PlantVillage (Gebru et al. 2021 format, condensed)",
    "- Motivation: a public benchmark for plant leaf-disease identification, enabling models that support earlier disease detection where experts are scarce.",
    `- Composition: ${m.datasetImages.toLocaleString()} labelled images of single leaves, ${m.classes} crop-disease classes across ${m.species} species, photographed on plain/controlled backgrounds. Classes are imbalanced (held-out test support 32–1,156 images per class). No people or personal data are depicted.`,
    "- Collection: as distributed via Hugging Face (geraldmc/plantvillage-full) with a leaf-grouped train/test split (43,356 / 10,948). The original creators' full collection protocol is theirs to document; this project did not collect or relabel any PlantVillage images.",
    "- Preprocessing in this project: stratified training subset (at most 250/class, seed 42) plus one horizontal-flip copy each; frozen ImageNet-pretrained MobileNetV2 features with a trained MLP-256 head; static-int8 quantization calibrated on training-subset images only; test split untouched until evaluation.",
    "- Recommended uses: research, education and prototype screening with expert confirmation. Not recommended as the sole basis for chemical treatment, for unsupported crops, or as evidence of field performance.",
    "- Distribution and licence: PlantVillage is distributed under CC0-1.0 (public domain dedication); this model card accompanies the app so users can judge fitness for their use.",
    "- Maintenance: the dataset is maintained by its original creators/distributors. This project maintains the versioned model and this card; any future field dataset will be documented with its own datasheet (consent, labelling process, split design).",
    "",
    "## Per-class precision / recall / F1 (full held-out test set, 10,948 images, 2026-12-16)",
    "",
    "| Class | Precision | Recall | F1 | Test images |",
    "|---|---|---|---|---|",
    ...f.perClass.map((r) => `| ${r.label} | ${r.precision.toFixed(3)} | ${r.recall.toFixed(3)} | ${r.f1.toFixed(3)} | ${r.support} |`),
    "",
    "## References",
    "- Mitchell, M. et al. (2019). Model Cards for Model Reporting. FAT* '19.",
    "- Gebru, T. et al. (2021). Datasheets for Datasets. Communications of the ACM.",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown" }));
  const a = document.createElement("a");
  a.href = url; a.download = "model-card.md"; a.click();
  URL.revokeObjectURL(url);
}

/* Linear interpolation between the REAL measured threshold-curve
 * points in modelMetrics. Values between points are labelled as
 * interpolation, never presented as separate measurements. */
function interpolateThreshold(t) {
  const pts = FULL_EVAL.thresholdCurve;
  const exact = pts.find((p) => Math.abs(p.threshold - t) < 1e-9);
  if (exact) return { ...exact, measured: true };
  let lo = pts[0], hi = pts[pts.length - 1];
  for (let i = 0; i < pts.length - 1; i++) {
    if (t > pts[i].threshold && t < pts[i + 1].threshold) { lo = pts[i]; hi = pts[i + 1]; break; }
  }
  const k = (t - lo.threshold) / (hi.threshold - lo.threshold);
  const mix = (key) => lo[key] + k * (hi[key] - lo[key]);
  return {
    threshold: t, measured: false, lo: lo.threshold, hi: hi.threshold,
    coverage: mix("coverage"), keptAccuracy: mix("keptAccuracy"),
    kept: Math.round(mix("kept")), errorsRejected: Math.round(mix("errorsRejected")),
    totalErrors: lo.totalErrors,
  };
}

function ThresholdExplorer() {
  const [t, setT] = useState(0.7);
  const r = interpolateThreshold(t);
  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor="threshold-slider" style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
        Explore the confidence threshold: {t.toFixed(2)}{" "}
        {r.measured
          ? <Badge variant="success">measured point</Badge>
          : <Badge variant="warning">interpolated between measured {r.lo.toFixed(2)} and {r.hi.toFixed(2)}</Badge>}
      </label>
      <input id="threshold-slider" type="range" min="0.5" max="0.95" step="0.01" value={t}
        aria-label="Confidence threshold explorer, measured points at 0.50, 0.60, 0.70, 0.80, 0.90 and 0.95"
        onChange={(e) => setT(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: "#2e7d32" }} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "8px 0" }} role="group" aria-label="Snap to a measured threshold point">
        {FULL_EVAL.thresholdCurve.map((p) => (
          <Button key={p.threshold} size="sm" variant={t === p.threshold ? "default" : "outline"}
            onClick={() => setT(p.threshold)}>
            {p.threshold.toFixed(2)}{p.threshold === 0.7 ? " shipped" : ""}
          </Button>
        ))}
      </div>
      <div className="kv"><span>Coverage kept{r.measured ? "" : " (interpolated)"}</span><b>{(r.coverage * 100).toFixed(1)}% ({r.kept.toLocaleString()} of {FULL_EVAL.n.toLocaleString()})</b></div>
      <div className="kv"><span>Accuracy on kept scans{r.measured ? "" : " (interpolated)"}</span><b>{(r.keptAccuracy * 100).toFixed(2)}%</b></div>
      <div className="kv"><span>Test errors rejected instead of shown{r.measured ? "" : " (interpolated)"}</span><b>{r.errorsRejected} of {r.totalErrors}</b></div>
      <p style={{ marginTop: 10, fontSize: 13.5 }}>
        Only the six marked thresholds were measured on the full test set; values between them are
        linear interpolation between those measured points, not separate measurements. This slider
        is exploratory — <b>the shipped app threshold stays 0.70</b> and moving the slider changes
        nothing in the scanner.
      </p>
    </div>
  );
}

/* Layered architecture (sir's flow: Authentication -> image input ->
 * own model API -> KB/LLM explainer -> outputs). Content mirrors
 * files/architecture-and-tech-stack.md. */
const ARCH_LAYERS = [
  ["1 · Authentication & account", [["Supabase Auth", "email / password sign-in"], ["Offline scan queue", "device scans sync on sign-in"]]],
  ["2 · Image & text input", [["Leaf photo upload", "quality gate: ≥15% leaf coverage"], ["Chat / voice input", "English · Roman Urdu"]]],
  ["3 · Own model API", [["On-device ONNX model", "MobileNetV2 + MLP · offline"], ["POST /api/diagnose", "same model, server verification"], ["Guardrails", "conf ≥ 0.7 · entropy · margin"]]],
  ["4 · Knowledge base + LLM explainer", [["Verified treatment KB", "38 classes · no invented dosage"], ["Groq LLM (optional)", "rephrases KB only · temperature 0"]]],
  ["5 · Outputs", [["Diagnosis report", "treatment guidance"], ["Dashboard", "outbreak-risk score"], ["Alerts", "n8n · email · WhatsApp"], ["Scout simulation", "rover + drone · labelled"]]],
];

function ArchitectureDiagram() {
  const W = 960, bandH = 96, gap = 20, H = ARCH_LAYERS.length * bandH + (ARCH_LAYERS.length - 1) * gap;
  const fills = ["#eef4ee", "#e6f0e6", "#dceadd", "#e6f0e6", "#eef4ee"];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: "100%", height: "auto" }}
      aria-label="Layered architecture: authentication, then image and text input, then the own model API on-device and server-side, then the verified knowledge base with an optional LLM explainer, then reports, dashboard, alerts and the scout simulation">
      {ARCH_LAYERS.map(([title, boxes], i) => {
        const y = i * (bandH + gap);
        const innerX = 24, innerW = W - 48, bw = (innerW - (boxes.length - 1) * 14) / boxes.length;
        return (
          <g key={title}>
            <rect x="8" y={y} width={W - 16} height={bandH} rx="12" fill={fills[i]} stroke="rgba(46,125,50,0.45)" />
            <text x="24" y={y + 24} fontSize="15" fontWeight="700" fill="#1b2a1e">{title}</text>
            {boxes.map(([name, sub], j) => (
              <g key={name}>
                <rect x={innerX + j * (bw + 14)} y={y + 34} width={bw} height="50" rx="8" fill="#ffffff" stroke="rgba(46,125,50,0.35)" />
                <text x={innerX + j * (bw + 14) + bw / 2} y={y + 56} fontSize="13.5" fontWeight="600" textAnchor="middle" fill="#1b2a1e">{name}</text>
                <text x={innerX + j * (bw + 14) + bw / 2} y={y + 74} fontSize="11.5" textAnchor="middle" fill="#43564a">{sub}</text>
              </g>
            ))}
            {i < ARCH_LAYERS.length - 1 && (
              <g stroke="#2e7d32" strokeWidth="2.5" fill="#2e7d32">
                <line x1={W / 2} y1={y + bandH + 2} x2={W / 2} y2={y + bandH + gap - 6} />
                <path d={`M ${W / 2 - 6} ${y + bandH + gap - 8} L ${W / 2 + 6} ${y + bandH + gap - 8} L ${W / 2} ${y + bandH + gap - 1} Z`} stroke="none" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function AiLabPage() {
  const [sort, setSort] = useState("f1-asc");
  const rows = useMemo(() => {
    const list = FULL_EVAL.perClass.map((r) => ({ ...r, crop: r.label.split(" — ")[0] }));
    if (sort === "f1-asc") list.sort((a, b) => a.f1 - b.f1);
    else if (sort === "f1-desc") list.sort((a, b) => b.f1 - a.f1);
    else list.sort((a, b) => a.crop.localeCompare(b.crop) || a.f1 - b.f1);
    return list;
  }, [sort]);
  const maxConfusion = Math.max(...FULL_EVAL.topConfusionPairs.map((c) => c.count));

  return (
    <main className="page">
      <div className="wrap">
        <span className="eyebrow"><FlaskConical size={14} aria-hidden="true" /> AI Lab · Model performance</span>
        <h1>Proof the AI works —<br /><span className="grad-text">measured, not claimed.</span></h1>
        <p className="lede" style={{ maxWidth: 800 }}>
          A trained computer-vision model runs directly in your browser by default (offline after
          first load); the identical model is also available server-side for optional verification.
          Below is exactly how it was trained and tested, where it is weakest, and what the
          headline accuracy does and does not mean.
        </p>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "4px 0 18px" }}>
          <Badge variant="success">Accuracy {FULL_EVAL.accuracy}% (full test set)</Badge>
          <Badge variant="outline">{FULL_EVAL.correct.toLocaleString()} / {FULL_EVAL.n.toLocaleString()} test images</Badge>
          <Badge variant="outline">Macro F1 {FULL_EVAL.macro.f1}</Badge>
          <Badge variant="outline">38 classes</Badge>
          <Button size="sm" variant="outline" onClick={downloadModelCard}>
            <Download size={15} aria-hidden="true" /> Download model card (.md)
          </Button>
        </div>

        <div className="hero-metric" style={{ maxWidth: 860 }}>
          <div className="big">{FULL_EVAL.accuracy}%</div>
          <p>
            <b>What this means:</b> the shipped model correctly identified{" "}
            <b>{FULL_EVAL.correct.toLocaleString()} of {FULL_EVAL.n.toLocaleString()} held-out test leaf images it had never seen during training</b>{" "}
            — the full test split, re-measured 16 Dec 2026 (macro F1 {FULL_EVAL.macro.f1}, top-5 accuracy {FULL_EVAL.top5Accuracy}%, 38 classes; 95% Wilson confidence interval {FULL_EVAL.wilson95[0]}%–{FULL_EVAL.wilson95[1]}%). The earlier capped-subset result was 95.37% on 2,247 images, consistent with this.{" "}
            <span className="caveat">
              Honest caveat: PlantVillage lab photos on plain backgrounds under controlled light —
              real field accuracy will be lower, which is why low-confidence scans are rejected,
              never guessed.
            </span>
          </p>
        </div>

        <Card id="architecture" style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>System architecture</CardTitle>
            <CardDescription>
              The product flow layer by layer: authentication, image input, our own model API
              (on-device plus server), the verified knowledge base with an optional LLM explainer,
              then outputs. Diagnosis comes only from the trained model; treatment only from the
              knowledge base — the LLM never diagnoses and never invents dosage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ArchitectureDiagram />
            <div style={{ marginTop: 14 }}>
              <div className="kv"><span>React 19 + Next.js 15 (frontend)</span><b>One codebase for UI and API routes; deploys natively on Vercel</b></div>
              <div className="kv"><span>Node.js API routes (backend)</span><b>/api/diagnose, /api/chat, /api/automation/* — same language as the frontend, serverless</b></div>
              <div className="kv"><span>MobileNetV2 + MLP-256, static-int8 ONNX (2,951,680 bytes)</span><b>Small enough to cache on-device; the identical file runs in the browser (WASM, offline) and on the server</b></div>
              <div className="kv"><span>PostgreSQL via Supabase + Row Level Security</span><b>Relational users/fields/scans data with joins and integrity; each farmer can only access their own rows</b></div>
              <div className="kv"><span>Supabase Auth</span><b>Managed email/password sign-in paired directly with the database and its security policies</b></div>
              <div className="kv"><span>Verified KB + optional Groq explainer</span><b>KB is the single source of truth; the LLM only rephrases KB answers (temperature 0), so it cannot invent a diagnosis or dosage</b></div>
              <div className="kv"><span>Open-Meteo weather</span><b>Free live weather with no API key, feeding the transparent outbreak-risk score (weather 60 + recent scans 40)</b></div>
              <div className="kv"><span>Vercel hosting</span><b>Global CDN plus serverless Node.js; one live link for demonstration</b></div>
            </div>
          </CardContent>
        </Card>

        <div className="grid2" style={{ marginTop: 26 }}>
          <Card>
            <CardHeader>
              <CardTitle>Model card</CardTitle>
              <CardDescription>The exact model shipped in this app.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="kv"><span>Architecture</span><b>{MODEL_CARD.architecture}</b></div>
              <div className="kv"><span>Model version</span><b>{MODEL_CARD.version}</b></div>
              <div className="kv"><span>Dataset</span><b>{MODEL_CARD.dataset}</b></div>
              <div className="kv"><span>Dataset size</span><b>{MODEL_CARD.datasetImages.toLocaleString()} images · {MODEL_CARD.classes} classes · {MODEL_CARD.species} species</b></div>
              <div className="kv"><span>Training subset used</span><b>{MODEL_CARD.trainUsed.toLocaleString()} images (+ flip copy = {MODEL_CARD.trainRowsWithFlip.toLocaleString()} rows)</b></div>
              <div className="kv"><span>Held-out test set</span><b>{MODEL_CARD.testImages.toLocaleString()} images · {MODEL_CARD.correct.toLocaleString()} correct</b></div>
              <div className="kv"><span>Accuracy / macro F1 (full test set)</span><b>{FULL_EVAL.accuracy}% / {FULL_EVAL.macro.f1}</b></div>
              <div className="kv"><span>Shipped file</span><b>{MODEL_CARD.onnxVariant} · {MODEL_CARD.onnxBytes.toLocaleString()} bytes</b></div>
              <div className="kv"><span>Inference</span><b>{MODEL_CARD.inference}</b></div>
              <div className="kv"><span>Confidence threshold</span><b>{MODEL_CARD.threshold} — below this, no diagnosis is shown</b></div>
              <p style={{ marginTop: 12, fontSize: 13.5 }}>
                Inference speed depends on the farmer&apos;s device, so no single millisecond figure
                is quoted. The model file is small enough to cache for fully offline scanning.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dataset split &amp; leakage control</CardTitle>
              <CardDescription>How the test number was kept honest.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul style={{ paddingLeft: 18, display: "grid", gap: 8 }}>
                <li>The dataset&apos;s own <b>leaf-grouped split</b> was used (train 43,356 / test 10,948), so photos of the same leaf stay on one side — near-duplicates cannot leak across train and test.</li>
                <li>A stratified subset was trained on: at most 250 images/class (9,340 total, seed 42) plus one horizontal-flip copy each.</li>
                <li>Test images were <b>never used for training or calibration</b> — quantization calibration used training-subset images only. The first evaluation used a capped subset (2,247 images, at most 60/class, 95.37%); on 16 Dec 2026 the shipped model was run on <b>all 10,948</b> held-out test images: <b>{FULL_EVAL.accuracy}%</b>.</li>
                <li>Head type was chosen on a separate validation holdout (MLP-256: 97.16% vs logistic regression 96.15%); the test set played no part in that choice.</li>
                <li>Out-of-distribution guardrail: a scan is also rejected as uncertain when softmax entropy exceeds 1.8 nats or the top-1/top-2 margin is under 10 points, on top of the 0.7 confidence threshold and the 15% green-leaf coverage photo gate. Thresholds are conservative so normal accepted scans still accept.</li>
                <li>Per-class support on the full test set ranges from 32 (Potato Healthy — the whole class is small) to 1,156 images, so small classes still have wide per-class confidence intervals. Macro F1 ({FULL_EVAL.macro.f1}) is lower than accuracy because it weights every class equally, including the weakest.</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>Model card &amp; datasheet — academic summary</CardTitle>
            <CardDescription>
              Following Mitchell et al. (2019), <i>Model Cards for Model Reporting</i>, and Gebru
              et al. (2021), <i>Datasheets for Datasets</i>. The downloadable model-card.md contains
              the full text with the per-class table; this is the same content in brief.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid2">
              <div>
                <h3 style={{ marginBottom: 8 }}>Model card (Mitchell et al.)</h3>
                <ul style={{ paddingLeft: 18, display: "grid", gap: 8 }}>
                  <li><b>Intended use:</b> screening aid for farmers/students — identify which of 38 known classes a single-leaf photo resembles, show verified cultural-control guidance in English/Roman Urdu, and prompt expert confirmation. Decision support, not an autonomous prescriber.</li>
                  <li><b>Out of scope:</b> wheat, rice, cotton, sugarcane and any crop outside the 38 classes; sole basis for chemical treatment; diagnosis from text/voice; whole-field scenes; clinical severity grading.</li>
                  <li><b>Training data:</b> PlantVillage leaf-grouped train split (43,356); stratified subset of 9,340 images (≤250/class, seed 42) + flip copy, frozen MobileNetV2 backbone, MLP-256 head chosen on a validation holdout.</li>
                  <li><b>Evaluation data:</b> full held-out test split, 10,948 images, never used for training or calibration, re-measured 16 Dec 2026. Field validation is <b>pending</b> — no field-accuracy number is claimed.</li>
                  <li><b>Metrics:</b> {FULL_EVAL.accuracy}% accuracy ({FULL_EVAL.correct.toLocaleString()}/{FULL_EVAL.n.toLocaleString()}), 95% Wilson CI {FULL_EVAL.wilson95[0]}–{FULL_EVAL.wilson95[1]}%, macro F1 {FULL_EVAL.macro.f1}, top-5 {FULL_EVAL.top5Accuracy}%, shipped threshold 0.7 (94.9% coverage, 97.41% kept accuracy).</li>
                  <li><b>Limitations:</b> controlled-background lab photos, closed 38-class set, subset training, small classes with wide intervals, experimental severity signal.</li>
                  <li><b>Ethical considerations:</b> false positives risk unnecessary spraying (cost, resistance, environment) and false &lsquo;healthy&rsquo; risks spread — hence rejection gates and expert-in-the-loop wording; dosage is never generated; staple-crop absence is stated, not guessed over; photos stay on-device by default.</li>
                  <li><b>Maintenance/versioning:</b> this card describes exactly {MODEL_CARD.version} ({MODEL_CARD.onnxBytes.toLocaleString()} bytes); any retrain or new class ships as a new version, re-evaluated on the full held-out split plus field photos before release.</li>
                </ul>
              </div>
              <div>
                <h3 style={{ marginBottom: 8 }}>Datasheet summary — PlantVillage (Gebru et al.)</h3>
                <ul style={{ paddingLeft: 18, display: "grid", gap: 8 }}>
                  <li><b>Motivation:</b> public benchmark for leaf-disease identification where agricultural experts are scarce.</li>
                  <li><b>Composition:</b> 54,304 labelled single-leaf images, 38 classes, 14 species, plain/controlled backgrounds, imbalanced classes (test support 32–1,156); no people or personal data.</li>
                  <li><b>Collection:</b> as distributed via Hugging Face (geraldmc/plantvillage-full) with a leaf-grouped split (train 43,356 / test 10,948); this project collected and relabelled none of it.</li>
                  <li><b>Preprocessing (this project):</b> stratified subset + flip augmentation, frozen-backbone features, static-int8 quantization calibrated on training images only.</li>
                  <li><b>Recommended uses:</b> research, education, prototype screening with expert confirmation — not sole-basis chemical decisions, unsupported crops, or field-performance claims.</li>
                  <li><b>Distribution/licence:</b> CC0-1.0 (public domain dedication).</li>
                  <li><b>Maintenance:</b> dataset maintained by its original creators; this project maintains the versioned model and card, and any future field dataset gets its own datasheet (consent, expert labelling, leakage-safe split).</li>
                </ul>
                <Button size="sm" variant="outline" onClick={downloadModelCard} style={{ marginTop: 12 }}>
                  <Download size={15} aria-hidden="true" /> Download full model card + datasheet (.md)
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>Quantization: smaller file, measured cost</CardTitle>
            <CardDescription>Variant comparison measured on the earlier capped held-out subset (2,247 images, at most 60/class) — the same subset for every variant, marked *. The shipped model's headline on the full 10,948-image test set is 95.35% (macro F1 0.9441) above. Dynamic int8 was rejected because its accuracy drop exceeded one point.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="report-table-wrap" style={{ marginTop: 0 }}>
              <table className="report-table">
                <thead><tr><th>Variant</th><th>Size</th><th>Subset test accuracy*</th><th>Subset macro F1*</th></tr></thead>
                <tbody>
                  {QUANTIZATION.map((q) => (
                    <tr key={q.variant}><td>{q.variant}</td><td>{q.size}</td><td>{q.accuracy}</td><td>{q.macroF1}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>


        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>Supported crops — and what is not supported yet</CardTitle>
            <CardDescription>All 38 classes come from PlantVillage: 14 species.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="kv"><span>Most relevant to Punjab farming</span><b>Tomato (10 classes) · Potato (3) · Corn / maize (4) · Pepper bell (2) · Orange / citrus (1) · Grape (4) · Peach (2) · Squash (1) · Strawberry (2)</b></div>
            <div className="kv"><span>In the dataset, less locally relevant</span><b>Apple (4) · Cherry (2) · Blueberry (1) · Raspberry (1) · Soybean (1)</b></div>
            <div className="kv"><span>Not supported yet</span><b>Wheat, rice, cotton and sugarcane are NOT supported — the model has never seen them and will reject or misclassify such leaves. Adding Punjab staple crops needs a labelled field dataset.</b></div>
            <h3 style={{ margin: "16px 0 8px" }}>Roadmap for the missing crops <Badge variant="outline">planned — not built yet</Badge></h3>
            <ol style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
              <li><b>Field-validate the current 38 classes first</b> on independently collected, expert-labelled field photos — that result decides how much of the lab-photo accuracy survives real backgrounds, light and early symptoms.</li>
              <li><b>Collect a labelled Punjab field dataset</b> for wheat, rice, cotton and sugarcane: farmer consent, expert-verified labels, varied districts, seasons, growth stages, backgrounds and phone cameras — documented with its own datasheet.</li>
              <li><b>Split without leakage:</b> group by plant/field (never by photo) so near-duplicates cannot cross train/test, and keep a held-out field test set that training and calibration never touch.</li>
              <li><b>Retrain and re-measure everything:</b> per-class precision/recall/F1, confusion pairs, threshold curve and out-of-distribution rejection on the field test set, published as a new model version with a new model card.</li>
              <li><b>Ship only what is measured:</b> until a crop passes that evaluation, the app keeps saying it is not supported instead of guessing — a wrong confident answer on a staple crop is worse than an honest rejection.</li>
            </ol>
          </CardContent>
        </Card>

        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>Per-class precision, recall &amp; F1</CardTitle>
            <CardDescription>
              All 38 classes on the full held-out test set (10,948 images). Weakest first by
              default — Potato Healthy (F1 0.740, only 32 test images), Tomato Early blight
              (0.746) and Corn Cercospora / Gray leaf spot (0.830) are where this model
              genuinely struggles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }} role="group" aria-label="Sort per-class table">
              {SORTS.map(([value, label]) => (
                <Button key={value} size="sm" variant={sort === value ? "default" : "outline"} onClick={() => setSort(value)}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="report-table-wrap" style={{ marginTop: 0, maxHeight: 560, overflowY: "auto" }}>
              <table className="report-table">
                <thead><tr><th>Class</th><th>Precision</th><th>Recall</th><th>F1</th><th>Test images</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className={r.f1 < 0.9 ? "row-weak" : undefined}>
                      <td>{r.label}{r.f1 < 0.9 ? <> <Badge variant="warning">weakest</Badge></> : null}</td>
                      <td>{r.precision.toFixed(3)}</td>
                      <td>{r.recall.toFixed(3)}</td>
                      <td><b>{r.f1.toFixed(3)}</b></td>
                      <td>{r.support}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="grid2" style={{ marginTop: 18 }}>
          <Card>
            <CardHeader>
              <CardTitle>Top confusion pairs</CardTitle>
              <CardDescription>
                Top true → predicted errors on the full test set (509 errors total). The full
                38×38 confusion matrix heatmap is below. Errors concentrate between visually
                similar diseases of the same crop.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {FULL_EVAL.topConfusionPairs.map(({ true: from, predicted: to, count }) => (
                <div key={`${from}-${to}`} className="confusion-row">
                  <span>{from} <ArrowRight size={13} aria-hidden="true" /> {to}</span>
                  <span className="confusion-bar" aria-hidden="true">
                    <i style={{ width: `${(count / maxConfusion) * 100}%` }} />
                  </span>
                  <b>{count}</b>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Confidence rejection trade-off</CardTitle>
              <CardDescription>
                Operating points of the shipped model on the full test set. At the chosen 0.7
                threshold it keeps 94.9% of scans, accuracy on kept scans rises to 97.41%, and
                240 of its 509 test errors are rejected instead of shown as diagnoses.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThresholdExplorer />
              <div className="report-table-wrap" style={{ marginTop: 0 }}>
                <table className="report-table" style={{ minWidth: 0 }}>
                  <thead><tr><th>Threshold</th><th>Coverage</th><th>Kept accuracy</th><th>Errors rejected</th></tr></thead>
                  <tbody>
                    {FULL_EVAL.thresholdCurve.map((t) => (
                      <tr key={t.threshold} className={t.threshold === 0.7 ? "row-chosen" : undefined}>
                        <td>{t.threshold.toFixed(2)}{t.threshold === 0.7 ? <> <Badge variant="success">chosen</Badge></> : null}</td>
                        <td>{(t.coverage * 100).toFixed(1)}% ({t.kept.toLocaleString()})</td>
                        <td>{(t.keptAccuracy * 100).toFixed(2)}%</td>
                        <td>{t.errorsRejected} of {t.totalErrors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p style={{ marginTop: 12, fontSize: 13.5 }}>
                Field photos are out-of-distribution relative to PlantVillage, so the real
                rejection rate will be higher — that is the intended, honest behaviour.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>Full confusion matrix (38×38, full test set)</CardTitle>
            <CardDescription>
              Rows are the true class, columns the predicted class; cell shading is the share of
              that row. The diagonal is correct predictions. Hover any cell for exact counts.
              Off-diagonal clusters sit inside tomato and corn diseases — visually similar
              lesions of the same crop.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ overflowX: "auto" }}>
              <table aria-label="Confusion matrix, rows true class, columns predicted class"
                style={{ borderCollapse: "collapse", fontSize: 9, lineHeight: 1 }}>
                <thead>
                  <tr><th style={{ textAlign: "left", paddingRight: 6 }}>true ↓ / pred →</th>
                    {CONFUSION_LABELS.map((l, j) => (
                      <th key={j} title={l} style={{ writingMode: "vertical-rl", height: 92, fontWeight: 400, padding: 1 }}>{l}</th>
                    ))}</tr>
                </thead>
                <tbody>
                  {CONFUSION_MATRIX.map((row, i) => {
                    const total = row.reduce((a, b) => a + b, 0);
                    return (
                      <tr key={i}>
                        <th title={CONFUSION_LABELS[i]} style={{ textAlign: "left", fontWeight: 400, whiteSpace: "nowrap", paddingRight: 6 }}>{CONFUSION_LABELS[i]} ({total})</th>
                        {row.map((v, j) => {
                          const share = total ? v / total : 0;
                          const bg = v === 0 ? "transparent"
                            : i === j ? `rgba(46,125,50,${0.15 + 0.85 * share})`
                            : `rgba(198,40,40,${Math.min(1, 0.25 + share * 3)})`;
                          return (
                            <td key={j} title={`${CONFUSION_LABELS[i]} → ${CONFUSION_LABELS[j]}: ${v} of ${total}`}
                              style={{ background: bg, width: 15, height: 15, textAlign: "center",
                                       color: share > 0.45 ? "#fff" : "inherit", border: "1px solid rgba(128,128,128,0.15)" }}>
                              {v > 0 && (i === j || v >= 10) ? v : ""}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="grid2" style={{ marginTop: 18 }}>
          <Card>
            <CardHeader>
              <CardTitle>Threshold trade-off curve</CardTitle>
              <CardDescription>
                Coverage (share of scans kept) against accuracy on kept scans, full test set.
                Raising the threshold trades coverage for kept accuracy; 0.7 is the chosen
                operating point.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                const pts = FULL_EVAL.thresholdCurve;
                const W = 520, H = 260, L = 52, B = 34, T = 12, R = 12;
                const x = (v) => L + ((v - 0.82) / (1.0 - 0.82)) * (W - L - R);
                const y = (v) => H - B - ((v - 0.95) / (1.0 - 0.95)) * (H - B - T);
                const line = pts.map((t) => `${x(t.coverage)},${y(t.keptAccuracy)}`).join(" ");
                return (
                  <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: "100%", height: "auto" }}
                    aria-label="Coverage versus kept accuracy at thresholds 0.5 to 0.95">
                    {[0.85, 0.9, 0.95, 1.0].map((v) => (
                      <g key={v}>
                        <line x1={x(v)} y1={T} x2={x(v)} y2={H - B} stroke="rgba(128,128,128,0.25)" />
                        <text x={x(v)} y={H - 12} fontSize="11" textAnchor="middle" fill="currentColor">{Math.round(v * 100)}%</text>
                      </g>
                    ))}
                    {[0.96, 0.98, 1.0].map((v) => (
                      <g key={v}>
                        <line x1={L} y1={y(v)} x2={W - R} y2={y(v)} stroke="rgba(128,128,128,0.25)" />
                        <text x={L - 6} y={y(v) + 4} fontSize="11" textAnchor="end" fill="currentColor">{Math.round(v * 100)}%</text>
                      </g>
                    ))}
                    <polyline points={line} fill="none" stroke="#2e7d32" strokeWidth="2.5" />
                    {pts.map((t) => (
                      <g key={t.threshold}>
                        <circle cx={x(t.coverage)} cy={y(t.keptAccuracy)} r={t.threshold === 0.7 ? 6 : 4}
                          fill={t.threshold === 0.7 ? "#c62828" : "#2e7d32"} />
                        <text x={x(t.coverage)} y={y(t.keptAccuracy) - 10} fontSize="11" textAnchor="middle" fill="currentColor">
                          {t.threshold.toFixed(2)}{t.threshold === 0.7 ? " chosen" : ""}
                        </text>
                      </g>
                    ))}
                    <text x={(L + W) / 2} y={H - 0} fontSize="11" textAnchor="middle" fill="currentColor">coverage kept</text>
                  </svg>
                );
              })()}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Out-of-distribution rejection test</CardTitle>
              <CardDescription>
                Measured 16 Dec 2026 with the app&apos;s exact gates: green-leaf coverage below
                15% blocks the scan; otherwise a diagnosis needs confidence ≥ 0.7, entropy ≤ 1.8
                and top-1/top-2 margin ≥ 10 points. Small samples — indicative, not a guarantee.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="report-table-wrap" style={{ marginTop: 0 }}>
                <table className="report-table" style={{ minWidth: 0 }}>
                  <thead><tr><th>Input</th><th>n</th><th>Rejected</th><th>Wrongly accepted</th></tr></thead>
                  <tbody>
                    <tr><td>Non-plant objects (CIFAR-10: vehicles, animals)</td>
                      <td>{OOD_RESULTS.categories.cifar10_objects.n}</td>
                      <td>{(OOD_RESULTS.categories.cifar10_objects.rejectionRate * 100).toFixed(1)}%</td>
                      <td>{OOD_RESULTS.categories.cifar10_objects.acceptedAsDiagnosis}</td></tr>
                    <tr><td>Synthetic solids / gradients / noise</td>
                      <td>{OOD_RESULTS.categories.synthetic.n}</td>
                      <td>{(OOD_RESULTS.categories.synthetic.rejectionRate * 100).toFixed(1)}%</td>
                      <td>{OOD_RESULTS.categories.synthetic.acceptedAsDiagnosis}</td></tr>
                    <tr><td>Heavily blurred leaf photos</td>
                      <td>{OOD_RESULTS.categories.blurred_leaves.n}</td>
                      <td>{(OOD_RESULTS.categories.blurred_leaves.rejectionRate * 100).toFixed(1)}%</td>
                      <td>{OOD_RESULTS.categories.blurred_leaves.acceptedAsDiagnosis}</td></tr>
                  </tbody>
                </table>
              </div>
              <p style={{ marginTop: 12, fontSize: 13.5 }}>
                Honest reading: the gates reject most non-leaf inputs, but not all — 25 of 500
                object photos (mostly green-background animals) still passed. That is exactly
                why the app asks for one close-up leaf and why expert confirmation stays in the
                loop. Field-photo validation is still pending; no field accuracy is claimed.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid2" style={{ marginTop: 18 }}>
          <Card>
            <CardHeader>
              <CardTitle><TriangleAlert size={17} aria-hidden="true" /> Limitations, plainly</CardTitle>
            </CardHeader>
            <CardContent>
              <ul style={{ paddingLeft: 18, display: "grid", gap: 8 }}>
                <li><b>Controlled backgrounds:</b> PlantVillage leaves sit on plain backgrounds under controlled light. Cluttered field photos, multiple leaves, shadows and early-stage symptoms will score lower — {FULL_EVAL.accuracy}% is a lab-photo benchmark, not a field claim.</li>
                <li><b>Closed set:</b> the model always picks one of 38 classes. A crop or disease outside them is forced into the nearest class; the confidence threshold only partly guards against this.</li>
                <li><b>Subset training:</b> frozen backbone, flip-only augmentation, 9,340 of 43,356 training images — chosen to fit modest hardware. Fine-tuning on the full dataset is the improvement path.</li>
                <li><b>Severity is experimental:</b> the discolouration percentage is an image measurement used as a severity signal only — not a clinical severity grade, and not an output of the classifier.</li>
                <li><b>Not yet field-validated:</b> {FIELD_VALIDATION.note}</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle><ShieldCheck size={17} aria-hidden="true" /> Security &amp; data protection</CardTitle>
            </CardHeader>
            <CardContent>
              <ul style={{ paddingLeft: 18, display: "grid", gap: 8 }}>
                <li><b>Row Level Security is enabled</b> on every PostgreSQL table (profiles, fields, scans, scan_treatments, alerts) — a signed-in farmer can only read or write their own rows; the public anon key alone can access nothing.</li>
                <li>Photos are processed <b>on-device</b> by default and are not uploaded; a photo leaves the device only if the farmer explicitly taps server verification. Account sync stores scan records, not photos.</li>
                <li>API routes validate input (message length, image type/size) and apply per-IP rate limiting with honest 429 responses.</li>
                <li>Server-only keys never reach the browser bundle; treatment guidance never invents chemical dosage.</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="cta" style={{ marginTop: 26 }}>
          <h2>Try the AI yourself</h2>
          <p>
            Upload a leaf photo and see the prediction, confidence, top candidates, treatment
            guidance — and whether the model accepts or honestly rejects the image.
          </p>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <Button asChild size="lg"><Link href="/scan"><ScanSearch size={18} aria-hidden="true" /> Open leaf scan</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/reports">See scan reports</Link></Button>
          </div>
        </div>
      </div>
    </main>
  );
}
