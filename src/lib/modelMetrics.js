/* Measured model metrics — transcribed from files/model-evaluation.md.
 * Headline accuracy/macro F1 are the shipped static-int8 ONNX model on
 * the FULL held-out test set (10,948 images, re-measured 2026-12-16;
 * see FULL_EVAL below). The earlier capped-subset evaluation
 * (2,247 images, 95.37%, macro F1 0.9531) is retained only where
 * explicitly labelled as that earlier subset. Nothing is estimated. */

export const MODEL_CARD = {
  architecture: "MobileNetV2 (ImageNet-pretrained, frozen) + MLP-256 head",
  version: "mobilenetv2-plantvillage-v1",
  dataset: "PlantVillage (Hugging Face geraldmc/plantvillage-full), CC0-1.0",
  datasetImages: 54304,
  classes: 38,
  species: 14,
  trainUsed: 9340,
  trainRowsWithFlip: 18680,
  testImages: 10948,
  correct: 10439,
  accuracy: 95.35,
  macroF1: 0.9441,
  earlierSubset: { testImages: 2247, correct: 2143, accuracy: 95.37, macroF1: 0.9531 },
  fp32Accuracy: 95.86,
  onnxBytes: 2951680,
  onnxVariant: "Static int8 QDQ ONNX (opset 13)",
  inference: "ONNX Runtime Web (WASM) in the browser; same model server-side at POST /api/diagnose",
  threshold: 0.7,
};

/* Earlier capped-subset table (2,247 images) — superseded by FULL_EVAL.perClass; kept for the record, not shown as headline. */
export const PER_CLASS = [
  ["Apple — Apple scab", 0.951, 0.967, 0.959, 60],
  ["Apple — Black rot", 1.0, 1.0, 1.0, 60],
  ["Apple — Cedar apple rust", 1.0, 1.0, 1.0, 55],
  ["Apple — Healthy", 0.968, 1.0, 0.984, 60],
  ["Blueberry — Healthy", 0.968, 1.0, 0.984, 60],
  ["Cherry (including sour) — Powdery mildew", 1.0, 0.983, 0.992, 60],
  ["Cherry (including sour) — Healthy", 0.968, 1.0, 0.984, 60],
  ["Corn (maize) — Cercospora leaf spot Gray leaf spot", 0.893, 0.833, 0.862, 60],
  ["Corn (maize) — Common rust", 1.0, 0.983, 0.992, 60],
  ["Corn (maize) — Northern Leaf Blight", 0.831, 0.9, 0.864, 60],
  ["Corn (maize) — Healthy", 1.0, 1.0, 1.0, 60],
  ["Grape — Black rot", 1.0, 0.967, 0.983, 60],
  ["Grape — Esca (Black Measles)", 0.968, 1.0, 0.984, 60],
  ["Grape — Leaf blight (Isariopsis Leaf Spot)", 1.0, 1.0, 1.0, 60],
  ["Grape — Healthy", 0.984, 1.0, 0.992, 60],
  ["Orange — Haunglongbing (Citrus greening)", 1.0, 0.983, 0.992, 60],
  ["Peach — Bacterial spot", 1.0, 0.967, 0.983, 60],
  ["Peach — Healthy", 0.984, 1.0, 0.992, 60],
  ["Pepper bell — Bacterial spot", 1.0, 0.983, 0.992, 60],
  ["Pepper bell — Healthy", 0.952, 0.983, 0.967, 60],
  ["Potato — Early blight", 1.0, 1.0, 1.0, 60],
  ["Potato — Late blight", 0.983, 0.95, 0.966, 60],
  ["Potato — Healthy", 1.0, 0.844, 0.915, 32],
  ["Raspberry — Healthy", 1.0, 1.0, 1.0, 60],
  ["Soybean — Healthy", 0.967, 0.967, 0.967, 60],
  ["Squash — Powdery mildew", 1.0, 1.0, 1.0, 60],
  ["Strawberry — Leaf scorch", 1.0, 1.0, 1.0, 60],
  ["Strawberry — Healthy", 1.0, 1.0, 1.0, 60],
  ["Tomato — Bacterial spot", 0.897, 0.867, 0.881, 60],
  ["Tomato — Early blight", 0.906, 0.8, 0.85, 60],
  ["Tomato — Late blight", 0.879, 0.967, 0.921, 60],
  ["Tomato — Leaf Mold", 0.982, 0.933, 0.957, 60],
  ["Tomato — Septoria leaf spot", 0.848, 0.933, 0.889, 60],
  ["Tomato — Spider mites Two-spotted spider mite", 0.859, 0.917, 0.887, 60],
  ["Tomato — Target Spot", 0.817, 0.817, 0.817, 60],
  ["Tomato — Tomato Yellow Leaf Curl Virus", 0.948, 0.917, 0.932, 60],
  ["Tomato — Tomato mosaic virus", 0.952, 1.0, 0.976, 60],
  ["Tomato — Healthy", 0.982, 0.917, 0.948, 60],
].map(([label, precision, recall, f1, support]) => ({
  label, precision, recall, f1, support,
  crop: label.split(" — ")[0],
}));

/* Earlier capped-subset top confusion pairs — superseded by the full
 * 38×38 CONFUSION_MATRIX below; kept for the record only. */
export const CONFUSION_PAIRS = [
  ["Corn — Cercospora / Gray leaf spot", "Corn — Northern Leaf Blight", 10],
  ["Corn — Northern Leaf Blight", "Corn — Cercospora / Gray leaf spot", 6],
  ["Tomato — Target Spot", "Tomato — Spider mites", 5],
  ["Tomato — Healthy", "Tomato — Target Spot", 4],
  ["Tomato — Bacterial spot", "Tomato — Early blight", 3],
  ["Tomato — Bacterial spot", "Tomato — Septoria leaf spot", 3],
  ["Tomato — Early blight", "Tomato — Late blight", 3],
  ["Tomato — Early blight", "Tomato — Septoria leaf spot", 3],
  ["Tomato — Septoria leaf spot", "Tomato — Target Spot", 3],
  ["Apple — Apple scab", "Apple — Healthy", 2],
  ["Grape — Black rot", "Grape — Esca (Black Measles)", 2],
  ["Potato — Late blight", "Tomato — Late blight", 2],
  ["Potato — Healthy", "Soybean — Healthy", 2],
  ["Tomato — Early blight", "Tomato — Bacterial spot", 2],
  ["Tomato — Early blight", "Tomato — Spider mites", 2],
];

/* Earlier capped-subset confidence-rejection trade-off — superseded by FULL_EVAL.thresholdCurve; kept for the record only. */
export const THRESHOLD_TABLE = [
  { threshold: 0.5, coverage: "98.7% (2,217)", keptAccuracy: "96.21%", rejected: 30, errorsRejected: 20, errorsKept: 84 },
  { threshold: 0.6, coverage: "97.2% (2,185)", keptAccuracy: "96.70%", rejected: 62, errorsRejected: 32, errorsKept: 72 },
  { threshold: 0.7, coverage: "95.2% (2,140)", keptAccuracy: "97.34%", rejected: 107, errorsRejected: 47, errorsKept: 57, chosen: true },
  { threshold: 0.8, coverage: "93.4% (2,098)", keptAccuracy: "97.71%", rejected: 149, errorsRejected: 56, errorsKept: 48 },
  { threshold: 0.9, coverage: "90.2% (2,026)", keptAccuracy: "98.27%", rejected: 221, errorsRejected: 69, errorsKept: 35 },
];

export const QUANTIZATION = [
  { variant: "fp32", size: "10.22 MB", accuracy: "95.86%", macroF1: "0.9581" },
  { variant: "Dynamic int8 (rejected: drop > 1 point)", size: "2.75 MB", accuracy: "93.95%", macroF1: "0.9387" },
  { variant: "Static int8 QDQ (shipped)", size: "2.95 MB", accuracy: "95.37%*", macroF1: "0.9531*" },
];

/* ===== Extended evaluation, 2026-12-16 (ml/evaluate_full.py) =====
 * Shipped static-int8 ONNX run on the FULL held-out PlantVillage test
 * split (all 10,948 split=test rows, no cap; same leaf-grouped split,
 * same preprocessing as train.py). Numbers from ml/artifacts/full_eval.json
 * and ood_eval.json — measured, not estimated. */

export const FULL_EVAL = {
 "date": "2026-12-16",
 "n": 10948,
 "correct": 10439,
 "accuracy": 95.35,
 "wilson95": [
  94.94,
  95.73
 ],
 "top5Accuracy": 99.85,
 "macro": {
  "precision": 0.9365,
  "recall": 0.9539,
  "f1": 0.9441
 },
 "perClass": [
  {
   "label": "Apple \u2014 Apple scab",
   "precision": 0.9837,
   "recall": 0.9837,
   "f1": 0.9837,
   "support": 123
  },
  {
   "label": "Apple \u2014 Black rot",
   "precision": 0.9764,
   "recall": 1.0,
   "f1": 0.988,
   "support": 124
  },
  {
   "label": "Apple \u2014 Cedar apple rust",
   "precision": 0.9818,
   "recall": 0.9818,
   "f1": 0.9818,
   "support": 55
  },
  {
   "label": "Apple \u2014 Healthy",
   "precision": 0.9605,
   "recall": 0.9753,
   "f1": 0.9678,
   "support": 324
  },
  {
   "label": "Blueberry \u2014 Healthy",
   "precision": 0.9454,
   "recall": 0.9964,
   "f1": 0.9702,
   "support": 278
  },
  {
   "label": "Cherry (including sour) \u2014 Powdery mildew",
   "precision": 0.9802,
   "recall": 0.9841,
   "f1": 0.9822,
   "support": 252
  },
  {
   "label": "Cherry (including sour) \u2014 Healthy",
   "precision": 0.9728,
   "recall": 1.0,
   "f1": 0.9862,
   "support": 179
  },
  {
   "label": "Corn (maize) \u2014 Cercospora leaf spot Gray leaf spot",
   "precision": 0.8073,
   "recall": 0.8544,
   "f1": 0.8302,
   "support": 103
  },
  {
   "label": "Corn (maize) \u2014 Common rust",
   "precision": 0.9958,
   "recall": 0.9916,
   "f1": 0.9937,
   "support": 238
  },
  {
   "label": "Corn (maize) \u2014 Northern Leaf Blight",
   "precision": 0.9219,
   "recall": 0.8985,
   "f1": 0.91,
   "support": 197
  },
  {
   "label": "Corn (maize) \u2014 Healthy",
   "precision": 0.9957,
   "recall": 1.0,
   "f1": 0.9978,
   "support": 232
  },
  {
   "label": "Grape \u2014 Black rot",
   "precision": 0.9859,
   "recall": 0.8898,
   "f1": 0.9354,
   "support": 236
  },
  {
   "label": "Grape \u2014 Esca (Black Measles)",
   "precision": 0.9094,
   "recall": 0.9855,
   "f1": 0.9459,
   "support": 275
  },
  {
   "label": "Grape \u2014 Leaf blight (Isariopsis Leaf Spot)",
   "precision": 0.9954,
   "recall": 1.0,
   "f1": 0.9977,
   "support": 216
  },
  {
   "label": "Grape \u2014 Healthy",
   "precision": 1.0,
   "recall": 1.0,
   "f1": 1.0,
   "support": 85
  },
  {
   "label": "Orange \u2014 Haunglongbing (Citrus greening)",
   "precision": 0.9974,
   "recall": 0.9905,
   "f1": 0.9939,
   "support": 1156
  },
  {
   "label": "Peach \u2014 Bacterial spot",
   "precision": 0.9911,
   "recall": 0.9716,
   "f1": 0.9813,
   "support": 458
  },
  {
   "label": "Peach \u2014 Healthy",
   "precision": 0.8831,
   "recall": 1.0,
   "f1": 0.9379,
   "support": 68
  },
  {
   "label": "Pepper bell \u2014 Bacterial spot",
   "precision": 0.9684,
   "recall": 0.9735,
   "f1": 0.971,
   "support": 189
  },
  {
   "label": "Pepper bell \u2014 Healthy",
   "precision": 0.951,
   "recall": 0.9572,
   "f1": 0.9541,
   "support": 304
  },
  {
   "label": "Potato \u2014 Early blight",
   "precision": 1.0,
   "recall": 0.98,
   "f1": 0.9899,
   "support": 200
  },
  {
   "label": "Potato \u2014 Late blight",
   "precision": 0.9312,
   "recall": 0.88,
   "f1": 0.9049,
   "support": 200
  },
  {
   "label": "Potato \u2014 Healthy",
   "precision": 0.6585,
   "recall": 0.8438,
   "f1": 0.7397,
   "support": 32
  },
  {
   "label": "Raspberry \u2014 Healthy",
   "precision": 0.9722,
   "recall": 1.0,
   "f1": 0.9859,
   "support": 70
  },
  {
   "label": "Soybean \u2014 Healthy",
   "precision": 0.9979,
   "recall": 0.9518,
   "f1": 0.9743,
   "support": 996
  },
  {
   "label": "Squash \u2014 Powdery mildew",
   "precision": 1.0,
   "recall": 0.9973,
   "f1": 0.9986,
   "support": 367
  },
  {
   "label": "Strawberry \u2014 Leaf scorch",
   "precision": 1.0,
   "recall": 0.9961,
   "f1": 0.998,
   "support": 254
  },
  {
   "label": "Strawberry \u2014 Healthy",
   "precision": 0.9892,
   "recall": 1.0,
   "f1": 0.9946,
   "support": 92
  },
  {
   "label": "Tomato \u2014 Bacterial spot",
   "precision": 0.9191,
   "recall": 0.8844,
   "f1": 0.9014,
   "support": 424
  },
  {
   "label": "Tomato \u2014 Early blight",
   "precision": 0.6641,
   "recall": 0.85,
   "f1": 0.7456,
   "support": 200
  },
  {
   "label": "Tomato \u2014 Late blight",
   "precision": 0.9249,
   "recall": 0.9031,
   "f1": 0.9139,
   "support": 382
  },
  {
   "label": "Tomato \u2014 Leaf Mold",
   "precision": 0.8857,
   "recall": 0.9688,
   "f1": 0.9254,
   "support": 192
  },
  {
   "label": "Tomato \u2014 Septoria leaf spot",
   "precision": 0.9454,
   "recall": 0.9139,
   "f1": 0.9294,
   "support": 360
  },
  {
   "label": "Tomato \u2014 Spider mites Two-spotted spider mite",
   "precision": 0.8776,
   "recall": 0.8958,
   "f1": 0.8866,
   "support": 336
  },
  {
   "label": "Tomato \u2014 Target Spot",
   "precision": 0.8357,
   "recall": 0.8505,
   "f1": 0.843,
   "support": 281
  },
  {
   "label": "Tomato \u2014 Tomato Yellow Leaf Curl Virus",
   "precision": 0.9835,
   "recall": 0.9486,
   "f1": 0.9657,
   "support": 1069
  },
  {
   "label": "Tomato \u2014 Tomato mosaic virus",
   "precision": 0.8523,
   "recall": 1.0,
   "f1": 0.9202,
   "support": 75
  },
  {
   "label": "Tomato \u2014 Healthy",
   "precision": 0.948,
   "recall": 0.9509,
   "f1": 0.9495,
   "support": 326
  }
 ],
 "topConfusionPairs": [
  {
   "true": "Tomato \u2014 Bacterial spot",
   "predicted": "Tomato \u2014 Early blight",
   "count": 29
  },
  {
   "true": "Grape \u2014 Black rot",
   "predicted": "Grape \u2014 Esca (Black Measles)",
   "count": 26
  },
  {
   "true": "Tomato \u2014 Late blight",
   "predicted": "Tomato \u2014 Early blight",
   "count": 21
  },
  {
   "true": "Tomato \u2014 Tomato Yellow Leaf Curl Virus",
   "predicted": "Tomato \u2014 Bacterial spot",
   "count": 20
  },
  {
   "true": "Corn (maize) \u2014 Northern Leaf Blight",
   "predicted": "Corn (maize) \u2014 Cercospora leaf spot Gray leaf spot",
   "count": 20
  },
  {
   "true": "Tomato \u2014 Target Spot",
   "predicted": "Tomato \u2014 Spider mites Two-spotted spider mite",
   "count": 19
  },
  {
   "true": "Tomato \u2014 Tomato Yellow Leaf Curl Virus",
   "predicted": "Tomato \u2014 Spider mites Two-spotted spider mite",
   "count": 14
  },
  {
   "true": "Corn (maize) \u2014 Cercospora leaf spot Gray leaf spot",
   "predicted": "Corn (maize) \u2014 Northern Leaf Blight",
   "count": 14
  },
  {
   "true": "Potato \u2014 Late blight",
   "predicted": "Tomato \u2014 Late blight",
   "count": 12
  },
  {
   "true": "Tomato \u2014 Spider mites Two-spotted spider mite",
   "predicted": "Tomato \u2014 Target Spot",
   "count": 11
  },
  {
   "true": "Tomato \u2014 Healthy",
   "predicted": "Tomato \u2014 Target Spot",
   "count": 11
  },
  {
   "true": "Soybean \u2014 Healthy",
   "predicted": "Potato \u2014 Healthy",
   "count": 11
  }
 ],
 "thresholdCurve": [
  {
   "threshold": 0.5,
   "kept": 10802,
   "coverage": 0.9867,
   "keptAccuracy": 0.9603,
   "rejected": 146,
   "errorsRejected": 80,
   "errorsKept": 429,
   "totalErrors": 509
  },
  {
   "threshold": 0.6,
   "kept": 10608,
   "coverage": 0.9689,
   "keptAccuracy": 0.9674,
   "rejected": 340,
   "errorsRejected": 163,
   "errorsKept": 346,
   "totalErrors": 509
  },
  {
   "threshold": 0.7,
   "kept": 10394,
   "coverage": 0.9494,
   "keptAccuracy": 0.9741,
   "rejected": 554,
   "errorsRejected": 240,
   "errorsKept": 269,
   "totalErrors": 509
  },
  {
   "threshold": 0.8,
   "kept": 10127,
   "coverage": 0.925,
   "keptAccuracy": 0.9811,
   "rejected": 821,
   "errorsRejected": 318,
   "errorsKept": 191,
   "totalErrors": 509
  },
  {
   "threshold": 0.9,
   "kept": 9701,
   "coverage": 0.8861,
   "keptAccuracy": 0.9874,
   "rejected": 1247,
   "errorsRejected": 387,
   "errorsKept": 122,
   "totalErrors": 509
  },
  {
   "threshold": 0.95,
   "kept": 9274,
   "coverage": 0.8471,
   "keptAccuracy": 0.992,
   "rejected": 1674,
   "errorsRejected": 435,
   "errorsKept": 74,
   "totalErrors": 509
  }
 ]
};

export const CONFUSION_LABELS = ["Apple \u00b7 Apple scab", "Apple \u00b7 Black rot", "Apple \u00b7 Cedar apple rust", "Apple \u00b7 Healthy", "Blueberry \u00b7 Healthy", "Cherry \u00b7 Powdery mildew", "Cherry \u00b7 Healthy", "Corn \u00b7 Cercospora leaf spot Gray l", "Corn \u00b7 Common rust", "Corn \u00b7 Northern Leaf Blight", "Corn \u00b7 Healthy", "Grape \u00b7 Black rot", "Grape \u00b7 Esca (Black Measles)", "Grape \u00b7 Leaf blight (Isariopsis Le", "Grape \u00b7 Healthy", "Orange \u00b7 Haunglongbing (Citrus gre", "Peach \u00b7 Bacterial spot", "Peach \u00b7 Healthy", "Pepper \u00b7 Bacterial spot", "Pepper \u00b7 Healthy", "Potato \u00b7 Early blight", "Potato \u00b7 Late blight", "Potato \u00b7 Healthy", "Raspberry \u00b7 Healthy", "Soybean \u00b7 Healthy", "Squash \u00b7 Powdery mildew", "Strawberry \u00b7 Leaf scorch", "Strawberry \u00b7 Healthy", "Tomato \u00b7 Bacterial spot", "Tomato \u00b7 Early blight", "Tomato \u00b7 Late blight", "Tomato \u00b7 Leaf Mold", "Tomato \u00b7 Septoria leaf spot", "Tomato \u00b7 Spider mites Two-spotted ", "Tomato \u00b7 Target Spot", "Tomato \u00b7 Tomato Yellow Leaf Curl V", "Tomato \u00b7 Tomato mosaic virus", "Tomato \u00b7 Healthy"];

export const CONFUSION_MATRIX = [[121, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 124, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 54, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 0, 316, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 277, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 248, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 0, 0, 179, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 88, 1, 14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 1, 236, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 20, 0, 177, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 232, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 210, 26, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 271, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 216, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 1, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1145, 1, 1, 0, 4, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 445, 6, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 184, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 2, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 291, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 196, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 176, 2, 0, 0, 0, 0, 0, 0, 8, 12, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 27, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 70, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 11, 8, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 11, 1, 948, 0, 0, 1, 1, 0, 0, 2, 3, 0, 1, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 366, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 253, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 92, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 375, 29, 4, 2, 5, 0, 3, 5, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 170, 6, 2, 6, 4, 6, 4, 0, 1], [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0, 21, 345, 2, 0, 0, 2, 2, 0, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 186, 1, 1, 1, 0, 0, 1], [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 5, 7, 2, 3, 329, 0, 5, 2, 4, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 3, 3, 0, 6, 0, 301, 11, 3, 4, 4], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 6, 1, 2, 2, 19, 239, 0, 1, 8], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 4, 0, 5, 1, 14, 5, 1014, 4, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 75, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 4, 11, 0, 0, 310]];

export const OOD_RESULTS = {
 "date": "2026-12-16",
 "gates": "green<15% blocked; accept iff conf>=0.7 and entropy<=1.8 and margin>=0.10 (app code)",
 "categories": {
  "cifar10_objects": {
   "description": "CIFAR-10 test images, 50/class x 10 classes (airplane, automobile, bird, cat, deer, dog, frog, horse, ship, truck), upscaled 32->224. Non-plant objects/animals.",
   "n": 500,
   "blockedByGreenGate": 443,
   "rejectedLowConfidence": 32,
   "rejectedOodGuardrail": 0,
   "acceptedAsDiagnosis": 25,
   "rejectionRate": 0.95
  },
  "synthetic": {
   "description": "20 solid colours, 15 gradients, 15 random-noise images (seeded, generated in-script).",
   "n": 50,
   "blockedByGreenGate": 20,
   "rejectedLowConfidence": 28,
   "rejectedOodGuardrail": 0,
   "acceptedAsDiagnosis": 2,
   "rejectionRate": 0.96
  },
  "blurred_leaves": {
   "description": "200 PlantVillage held-out test leaves (<=6/class) degraded: downscale to 28x28, upscale to 224, Gaussian blur radius 6. Simulates an unusable blurry photo; a correct outcome is rejection/retake, not a diagnosis.",
   "n": 200,
   "blockedByGreenGate": 30,
   "rejectedLowConfidence": 125,
   "rejectedOodGuardrail": 0,
   "acceptedAsDiagnosis": 45,
   "rejectionRate": 0.775
  }
 }
};


export const FIELD_VALIDATION = {
  status: "pending",
  note: "PlantDoc field-photo evaluation was attempted on 2026-12-16 but could not be completed in this environment (dataset download blocked by a security check on the source repository). No field-accuracy number is claimed until independently collected field photos are evaluated.",
};
