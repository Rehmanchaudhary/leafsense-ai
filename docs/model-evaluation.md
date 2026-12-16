# Vision Model Evaluation — PlantVillage Disease Classifier (v1)

Measured results only. Every number below comes from running the shipped model / training pipeline on the held-out test subset; nothing is copied from published papers.

## Dataset

- Source: Hugging Face `geraldmc/plantvillage-full` (PlantVillage), licence **CC0-1.0**.
- Downloaded shards: `train-00000-of-00002.parquet` (402.1 MB, 27152 rows), `train-00001-of-00002.parquet` (453.0 MB, 27152 rows); total 855.1 MB.
- Total images: 54304; classes: 38; hosts/species: 14 (Apple, Blueberry, Cherry (including sour), Corn (maize), Grape, Orange, Peach, Pepper, bell, Potato, Raspberry, Soybean, Squash, Strawberry, Tomato).
- Dataset's own leaf-grouped split column: test=10948, train=43356.
- Subset used (stratified, seed 42, caps 250/class train, 60/class test): **9340 train images** (+ horizontal-flip copy of each = 18680 training rows), **2247 held-out test images**. Test images were never used for training or calibration (quantization calibration used train-subset images only).

### Per-class counts (available in dataset split → taken)

| # | Raw class name | Display label | Train avail. | Train taken | Test avail. | Test taken |
|---|---|---|---|---|---|---|
| 0 | `Apple___Apple_scab` | Apple — Apple scab | 507 | 250 | 123 | 60 |
| 1 | `Apple___Black_rot` | Apple — Black rot | 497 | 250 | 124 | 60 |
| 2 | `Apple___Cedar_apple_rust` | Apple — Cedar apple rust | 220 | 220 | 55 | 55 |
| 3 | `Apple___healthy` | Apple — Healthy | 1321 | 250 | 324 | 60 |
| 4 | `Blueberry___healthy` | Blueberry — Healthy | 1224 | 250 | 278 | 60 |
| 5 | `Cherry_(including_sour)___Powdery_mildew` | Cherry (including sour) — Powdery mildew | 800 | 250 | 252 | 60 |
| 6 | `Cherry_(including_sour)___healthy` | Cherry (including sour) — Healthy | 675 | 250 | 179 | 60 |
| 7 | `Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot` | Corn (maize) — Cercospora leaf spot Gray leaf spot | 410 | 250 | 103 | 60 |
| 8 | `Corn_(maize)___Common_rust_` | Corn (maize) — Common rust | 954 | 250 | 238 | 60 |
| 9 | `Corn_(maize)___Northern_Leaf_Blight` | Corn (maize) — Northern Leaf Blight | 788 | 250 | 197 | 60 |
| 10 | `Corn_(maize)___healthy` | Corn (maize) — Healthy | 930 | 250 | 232 | 60 |
| 11 | `Grape___Black_rot` | Grape — Black rot | 944 | 250 | 236 | 60 |
| 12 | `Grape___Esca_(Black_Measles)` | Grape — Esca (Black Measles) | 1108 | 250 | 275 | 60 |
| 13 | `Grape___Leaf_blight_(Isariopsis_Leaf_Spot)` | Grape — Leaf blight (Isariopsis Leaf Spot) | 860 | 250 | 216 | 60 |
| 14 | `Grape___healthy` | Grape — Healthy | 338 | 250 | 85 | 60 |
| 15 | `Orange___Haunglongbing_(Citrus_greening)` | Orange — Haunglongbing (Citrus greening) | 4351 | 250 | 1156 | 60 |
| 16 | `Peach___Bacterial_spot` | Peach — Bacterial spot | 1839 | 250 | 458 | 60 |
| 17 | `Peach___healthy` | Peach — Healthy | 292 | 250 | 68 | 60 |
| 18 | `Pepper,_bell___Bacterial_spot` | Pepper bell — Bacterial spot | 808 | 250 | 189 | 60 |
| 19 | `Pepper,_bell___healthy` | Pepper bell — Healthy | 1173 | 250 | 304 | 60 |
| 20 | `Potato___Early_blight` | Potato — Early blight | 800 | 250 | 200 | 60 |
| 21 | `Potato___Late_blight` | Potato — Late blight | 800 | 250 | 200 | 60 |
| 22 | `Potato___healthy` | Potato — Healthy | 120 | 120 | 32 | 32 |
| 23 | `Raspberry___healthy` | Raspberry — Healthy | 301 | 250 | 70 | 60 |
| 24 | `Soybean___healthy` | Soybean — Healthy | 4094 | 250 | 996 | 60 |
| 25 | `Squash___Powdery_mildew` | Squash — Powdery mildew | 1468 | 250 | 367 | 60 |
| 26 | `Strawberry___Leaf_scorch` | Strawberry — Leaf scorch | 855 | 250 | 254 | 60 |
| 27 | `Strawberry___healthy` | Strawberry — Healthy | 364 | 250 | 92 | 60 |
| 28 | `Tomato___Bacterial_spot` | Tomato — Bacterial spot | 1703 | 250 | 424 | 60 |
| 29 | `Tomato___Early_blight` | Tomato — Early blight | 800 | 250 | 200 | 60 |
| 30 | `Tomato___Late_blight` | Tomato — Late blight | 1527 | 250 | 382 | 60 |
| 31 | `Tomato___Leaf_Mold` | Tomato — Leaf Mold | 760 | 250 | 192 | 60 |
| 32 | `Tomato___Septoria_leaf_spot` | Tomato — Septoria leaf spot | 1411 | 250 | 360 | 60 |
| 33 | `Tomato___Spider_mites Two-spotted_spider_mite` | Tomato — Spider mites Two-spotted spider mite | 1340 | 250 | 336 | 60 |
| 34 | `Tomato___Target_Spot` | Tomato — Target Spot | 1123 | 250 | 281 | 60 |
| 35 | `Tomato___Tomato_Yellow_Leaf_Curl_Virus` | Tomato — Tomato Yellow Leaf Curl Virus | 4288 | 250 | 1069 | 60 |
| 36 | `Tomato___Tomato_mosaic_virus` | Tomato — Tomato mosaic virus | 298 | 250 | 75 | 60 |
| 37 | `Tomato___healthy` | Tomato — Healthy | 1265 | 250 | 326 | 60 |

## Method

- Backbone: MobileNetV2 pretrained on ImageNet (torchvision `IMAGENET1K_V1` weights), **frozen**; 1280-d average-pooled features.
- Input: 224×224 RGB, scaled to [0,1], normalized with ImageNet mean [0.485, 0.456, 0.406] / std [0.229, 0.224, 0.225].
- Head: MLP with one 256-unit ReLU hidden layer (scikit-learn `MLPClassifier`, alpha=0.1) on standardized features; the scaler is folded into the first exported linear layer, so the ONNX model takes normalized pixels directly. Head type was chosen on a stratified 20% validation holdout of the train split (n=1,868 images, flips of held-out images excluded): MLP-256 alpha=0.1 validation accuracy 97.16% vs best logistic regression (C=0.2) 96.15%. The test set was not used for that choice.
- Augmentation: one horizontal-flip copy of every train image (features extracted for both). No other augmentation in v1.
- Feature extraction: 20927 images on this VM (CPU, 2 threads; ~18 img/s benchmarked; the first run was interrupted by a service restart at ~84% and completed with `extract-resume`).
- MLP head fit: 67.9s.
- Export: single ONNX graph (backbone + head), opset 13, input `input` float32 [batch,3,224,224] (batch=1 in the app), output `logits` [batch,38].

## Results (held-out test subset)

- **Headline — shipped ONNX model (`app/public/models/plant-disease.onnx`, static_int8_qdq, 2.95 MB): accuracy 95.37% (2143/2247), macro F1 0.9531.**
- PyTorch/sklearn head before export: accuracy 95.86%, macro F1 0.9581 (n=2247).

### Quantization comparison (same held-out test subset, ONNX Runtime CPU)

| Variant | Size | Test accuracy | Macro F1 |
|---|---|---|---|
| fp32 | 10.22 MB | 95.86% | 0.9581 |
| dynamic_int8 | 2.75 MB | 93.95% | 0.9387 |
| static_int8_qdq | 2.95 MB | 95.37% | 0.9531 |

Shipped variant: **static_int8_qdq** (smallest variant verified to run in ONNX Runtime with <1 percentage-point accuracy drop vs fp32 on the test subset; dynamic int8 was smaller but its accuracy drop exceeded 1 percentage point, so it was rejected). The shipped file is ONNX IR version 7 / opset 13 and was verified to load and run under onnxruntime-web 1.31.1 (WASM execution provider, in Node) as well as Python ONNX Runtime.

### Per-class precision / recall / F1 (sklearn head, test subset)

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| Apple — Apple scab | 0.951 | 0.967 | 0.959 | 60 |
| Apple — Black rot | 1.000 | 1.000 | 1.000 | 60 |
| Apple — Cedar apple rust | 1.000 | 1.000 | 1.000 | 55 |
| Apple — Healthy | 0.968 | 1.000 | 0.984 | 60 |
| Blueberry — Healthy | 0.968 | 1.000 | 0.984 | 60 |
| Cherry (including sour) — Powdery mildew | 1.000 | 0.983 | 0.992 | 60 |
| Cherry (including sour) — Healthy | 0.968 | 1.000 | 0.984 | 60 |
| Corn (maize) — Cercospora leaf spot Gray leaf spot | 0.893 | 0.833 | 0.862 | 60 |
| Corn (maize) — Common rust | 1.000 | 0.983 | 0.992 | 60 |
| Corn (maize) — Northern Leaf Blight | 0.831 | 0.900 | 0.864 | 60 |
| Corn (maize) — Healthy | 1.000 | 1.000 | 1.000 | 60 |
| Grape — Black rot | 1.000 | 0.967 | 0.983 | 60 |
| Grape — Esca (Black Measles) | 0.968 | 1.000 | 0.984 | 60 |
| Grape — Leaf blight (Isariopsis Leaf Spot) | 1.000 | 1.000 | 1.000 | 60 |
| Grape — Healthy | 0.984 | 1.000 | 0.992 | 60 |
| Orange — Haunglongbing (Citrus greening) | 1.000 | 0.983 | 0.992 | 60 |
| Peach — Bacterial spot | 1.000 | 0.967 | 0.983 | 60 |
| Peach — Healthy | 0.984 | 1.000 | 0.992 | 60 |
| Pepper bell — Bacterial spot | 1.000 | 0.983 | 0.992 | 60 |
| Pepper bell — Healthy | 0.952 | 0.983 | 0.967 | 60 |
| Potato — Early blight | 1.000 | 1.000 | 1.000 | 60 |
| Potato — Late blight | 0.983 | 0.950 | 0.966 | 60 |
| Potato — Healthy | 1.000 | 0.844 | 0.915 | 32 |
| Raspberry — Healthy | 1.000 | 1.000 | 1.000 | 60 |
| Soybean — Healthy | 0.967 | 0.967 | 0.967 | 60 |
| Squash — Powdery mildew | 1.000 | 1.000 | 1.000 | 60 |
| Strawberry — Leaf scorch | 1.000 | 1.000 | 1.000 | 60 |
| Strawberry — Healthy | 1.000 | 1.000 | 1.000 | 60 |
| Tomato — Bacterial spot | 0.897 | 0.867 | 0.881 | 60 |
| Tomato — Early blight | 0.906 | 0.800 | 0.850 | 60 |
| Tomato — Late blight | 0.879 | 0.967 | 0.921 | 60 |
| Tomato — Leaf Mold | 0.982 | 0.933 | 0.957 | 60 |
| Tomato — Septoria leaf spot | 0.848 | 0.933 | 0.889 | 60 |
| Tomato — Spider mites Two-spotted spider mite | 0.859 | 0.917 | 0.887 | 60 |
| Tomato — Target Spot | 0.817 | 0.817 | 0.817 | 60 |
| Tomato — Tomato Yellow Leaf Curl Virus | 0.948 | 0.917 | 0.932 | 60 |
| Tomato — Tomato mosaic virus | 0.952 | 1.000 | 0.976 | 60 |
| Tomato — Healthy | 0.982 | 0.917 | 0.948 | 60 |

### Top confusion pairs (true → predicted)

- `Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot` → `Corn_(maize)___Northern_Leaf_Blight`: 10
- `Corn_(maize)___Northern_Leaf_Blight` → `Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot`: 6
- `Tomato___Target_Spot` → `Tomato___Spider_mites Two-spotted_spider_mite`: 5
- `Tomato___healthy` → `Tomato___Target_Spot`: 4
- `Tomato___Bacterial_spot` → `Tomato___Early_blight`: 3
- `Tomato___Bacterial_spot` → `Tomato___Septoria_leaf_spot`: 3
- `Tomato___Early_blight` → `Tomato___Late_blight`: 3
- `Tomato___Early_blight` → `Tomato___Septoria_leaf_spot`: 3
- `Tomato___Septoria_leaf_spot` → `Tomato___Target_Spot`: 3
- `Apple___Apple_scab` → `Apple___healthy`: 2
- `Grape___Black_rot` → `Grape___Esca_(Black_Measles)`: 2
- `Potato___Late_blight` → `Tomato___Late_blight`: 2
- `Potato___healthy` → `Soybean___healthy`: 2
- `Tomato___Early_blight` → `Tomato___Bacterial_spot`: 2
- `Tomato___Early_blight` → `Tomato___Spider_mites Two-spotted_spider_mite`: 2

## Low-confidence rejection threshold

Softmax confidence of the shipped ONNX model on the held-out test subset; a scan below the threshold should be rejected as "not confident — retake photo / expert review" instead of shown as a diagnosis.

| Threshold | Coverage (kept) | Accuracy on kept | Rejected | Errors rejected | Errors kept |
|---|---|---|---|---|---|
| 0.5 | 98.7% (2217) | 96.21% | 30 | 20 | 84 |
| 0.6 | 97.2% (2185) | 96.70% | 62 | 32 | 72 |
| 0.7 | 95.2% (2140) | 97.34% | 107 | 47 | 57 |
| 0.8 | 93.4% (2098) | 97.71% | 149 | 56 | 48 |
| 0.9 | 90.2% (2026) | 98.27% | 221 | 69 | 35 |

**Chosen threshold: 0.7** (written to `labels.json`). At this threshold the shipped model keeps 95.2% of test scans, accuracy on kept scans rises to 97.34%, and 47 of its 104 test errors are rejected instead of shown as diagnoses. Lower thresholds keep more errors; 0.8–0.9 reject substantially more correct scans for a smaller accuracy gain. Field photos are out-of-distribution relative to PlantVillage, so the rejection rate in real use will be higher — that is the intended, honest behaviour.

## Caveats (read before quoting the accuracy)

- PlantVillage leaves are photographed on plain backgrounds under controlled light. **Real field photos will score lower** — cluttered backgrounds, multiple leaves, shadows, and early-stage symptoms are not represented. The headline number is an in-distribution benchmark, not a field-accuracy claim.
- Closed set: the model always picks one of the 38 classes. A crop or disease outside the 38 will be forced into the nearest class; the confidence threshold only partly guards against this.
- Only a stratified subset was trained on (9340 of 43356 train-split images) with a frozen backbone and flip-only augmentation, to fit this VM's CPU/RAM. Fine-tuning on the full dataset with heavier augmentation (background replacement, colour jitter, rotation/crop) is the planned improvement path.
- The test subset is capped at 60 images/class, so per-class metrics have wide confidence intervals (one image ≈ 3.1–1.7 percentage points of per-class recall).
- Severity / affected-area estimates are separate heuristics, not outputs of this classifier.

## Reproducibility

Scripts and exact commands: `ml/train.py`, `ml/README.md`. Selection seed, subset indices, features, head weights and metrics are kept under `ml/artifacts/`; the dataset shards under `ml/data/` (kept out of `app/`).

## Design decisions from friend feedback (2026-12-14)

- Diagnosis comes only from this small, task-specific classifier; a generic
  chatbot/LLM is never the diagnostician and will only explain verified
  treatment knowledge-base entries.
- No NVIDIA-dependent or region-blocked service is used anywhere: dataset
  from Hugging Face (CC0-1.0), CPU training, ONNX inference in-browser and
  server-side on a small laptop with no big GPU. NVIDIA options are
  deferred, to be added later only if needed for improvement.
- The same ONNX model also runs server-side at `POST /api/diagnose` when
  online (verified 2026-12-14: held-out Tomato Late blight test image
  returned "Tomato — Late blight", confidence 0.999, accepted); the
  in-browser model is the offline fallback, cached by the service worker.

## Extended evaluation — 2026-12-16 (full test set, OOD, field attempt)

Script: `ml/evaluate_full.py` (stages `full|ood|plantdoc`), shipped static-int8
ONNX unchanged (SHA1 7977e84b2edd3615dd8f5ece8d998335620841f5), no retraining.

### Full held-out test set (all 10,948 split=test rows, no cap)

Same leaf-grouped split column and train.py preprocessing (resize 224 bilinear,
ImageNet norm). This is the exact same held-out split as the capped subset, so
the headline is updated to the full-set number; the subset result (95.37%,
2,143/2,247) is retained above as the earlier capped evaluation.

- **Accuracy 95.35% (10,439/10,948), Wilson 95% CI 94.94%–95.73%**
- Top-5 accuracy 99.85%; macro precision 0.9365, macro recall 0.9539, macro F1 0.9441
  (macro is lower than the subset's 0.9531 because the full set weights small/
  hard classes at their true support and per-class numbers here are the shipped
  int8 model, not the sklearn head).
- Errors: 509. Top pairs: Tomato — Bacterial spot → Tomato — Early blight (29); Grape — Black rot → Grape — Esca (Black Measles) (26); Tomato — Late blight → Tomato — Early blight (21); Tomato — Tomato Yellow Leaf Curl Virus → Tomato — Bacterial spot (20); Corn (maize) — Northern Leaf Blight → Corn (maize) — Cercospora leaf spot Gray leaf spot (20).
- Weakest classes (F1): Potato — Healthy 0.740 (n=32), Tomato — Early blight 0.746 (n=200), Corn (maize) — Cercospora leaf spot Gray leaf spot 0.830 (n=103), Tomato — Target Spot 0.843 (n=281), Tomato — Spider mites Two-spotted spider mite 0.887 (n=336), Tomato — Bacterial spot 0.901 (n=424).
- Full 38×38 confusion matrix: `ml/artifacts/full_eval.json`, visualised on /ai-lab.

Threshold curve (coverage / kept accuracy / errors rejected of 509):
- 0.50: 98.7% / 96.03% / 80
- 0.60: 96.9% / 96.74% / 163
- 0.70: 94.9% / 97.41% / 240
- 0.80: 92.5% / 98.11% / 318
- 0.90: 88.6% / 98.74% / 387
- 0.95: 84.7% / 99.20% / 435

At the chosen 0.7: keeps 94.9%, kept accuracy 97.41%, rejects 240/509 errors.

### Out-of-distribution rejection (app gates, 2026-12-16)

Gates exactly as app code: green coverage <15% blocked (160×160, g>r+12, g>b+12,
g>60); accept iff confidence ≥0.7, entropy ≤1.8 nats, top1–top2 margin ≥0.10.
App preprocessing (center-crop square). Small samples, indicative only.

- CIFAR-10 objects (50/class × 10, upscaled 32→224): n=500, rejected 95.0%
  (443 green gate, 32 low confidence), **25 wrongly accepted** — mostly
  green-background animals. The gates are a guardrail, not a guarantee.
- Synthetic solids/gradients/noise: n=50, rejected 96.0%, 2 accepted.
- Heavily blurred test leaves (28×28 downscale + Gaussian blur r=6): n=200,
  rejected 77.5% (30 green gate, 125 low confidence), 45 still accepted.
- Entropy/margin guardrail added 0 rejections beyond confidence in these
  samples (recorded honestly; it may still catch other inputs).

### Field validation (PlantDoc) — attempted, blocked

PlantDoc (pratikkayal/PlantDoc-Dataset) download was attempted 2026-12-16 but
the source repository failed this environment's execution-risk security check,
so its contents were not checked out or processed. **No field-accuracy number
is claimed.** Next step: evaluate on independently collected field photos
(tomato/potato/maize/pepper, 60–100 phone photos) or a PlantDoc copy obtained
through a trusted channel, mapping only exact crop+disease class matches.

Reproduce: `cd ml && .venv/bin/python evaluate_full.py full` / `ood`
(artefacts: `ml/artifacts/full_eval.json`, `ood_eval.json`, proba cache
`full_test_proba.npy`).
