# Field Validation Guide — Real Phone Photos

Purpose: measure how the shipped model (`app/public/models/plant-disease.onnx`)
actually does on real field photos, instead of only quoting the PlantVillage
lab-photo benchmark (95.35%, 10,439/10,948 held-out test images). **No field
number exists until this is run. Publish whatever number comes out** — a
lower honest field number with a rejection rate is worth more than a guessed
one, and it is exactly what an examiner wants to see handled honestly.

Script: `ml/field_validation.py` (no downloads; uses the same preprocessing
and app gates as `ml/evaluate_full.py`).

## 1. Collect about 50 photos

- **Target: ~50 phone photos, roughly 5–10 per crop** you can actually find,
  from the crops the model supports and that are realistic locally:
  - Tomato — Bacterial spot, Early blight, Late blight, Leaf Mold, Septoria
    leaf spot, Spider mites, Target Spot, Yellow Leaf Curl Virus, mosaic
    virus, Healthy
  - Potato — Early blight, Late blight, Healthy
  - Corn (maize) — Cercospora leaf spot / Gray leaf spot, Common rust,
    Northern Leaf Blight, Healthy
  - Pepper bell — Bacterial spot, Healthy
  - (The full 38 labels are in `app/public/models/labels.json`; only
    photograph classes you can label with confidence. A class you cannot
    verify does not belong in the set.)
- Include **healthy leaves** too — "healthy called diseased" is a real error
  a farmer would pay for.
- **Real field conditions, not staged:** leaf still on the plant where
  possible, natural light, normal phone camera, some background (soil, other
  leaves) in frame. Do not use a plain white background — that just recreates
  PlantVillage. Vary distance/angle a little, as a farmer would. Avoid only
  picking the clearest textbook symptoms; include early/mild cases.
- One main leaf per photo, filling a good part of the frame (that is how the
  app asks users to photograph). Keep the original files — do not screenshot
  or re-compress through WhatsApp if you can avoid it.

## 2. Label honestly

- Label each photo by **known disease / expert confirmation**: the farmer's
  or agriculture expert's diagnosis, a university/extension identification,
  or a plant you deliberately know (e.g. a healthy plant). Write down who
  labelled it and how.
- If you are **not sure** of a photo's true class, leave it out. A guessed
  label makes the whole measurement meaningless.
- Do not label using the app's own prediction — that would be circular.
- Note the date, crop, place (general area is enough) and labeller for each
  photo, e.g. in the CSV manifest or a small `notes.txt` beside the photos.

## 3. Consent and privacy

- If photos are from **someone else's field/farm, ask permission first** and
  explain it is for a university project measuring model accuracy.
- Avoid faces, number plates, house fronts and anything identifying. Leaf
  photos only. Do not publish exact farm locations.
- Keep the raw photos private unless the owner agrees to sharing; the report
  numbers can be published without the photos.

## 4. Folder structure

One subfolder per class, named **exactly** as in `labels.json`:

```text
field_photos/
  Tomato — Early blight/
    IMG_001.jpg
    IMG_002.jpg
  Tomato — Healthy/
    IMG_003.jpg
  Potato — Late blight/
    IMG_004.jpg
  Corn (maize) — Common rust/
    IMG_005.jpg
  Pepper bell — Healthy/
    IMG_006.jpg
```

Or a CSV manifest (`path,label`) if that is easier:

```csv
path,label
photos/IMG_001.jpg,Tomato — Early blight
photos/IMG_003.jpg,Tomato — Healthy
```

Unknown/misspelled labels make the script stop and list the valid labels —
fix the name, do not force-map a different disease into a class.

## 5. Run it

From the project folder (use the project venv if it exists, so `onnxruntime`,
`numpy` and `Pillow` are available; the script itself downloads nothing and
prints a clear message if a dependency is missing):

```bash
cd ~/workspace/goals/introduction-to-ai-product-development/ml
.venv/bin/python field_validation.py ../field_photos/ --out-dir field_report/
# or, with a manifest:
.venv/bin/python field_validation.py ../field_photos/manifest.csv --out-dir field_report/
```

Default preprocessing is the app's (EXIF orientation, center-crop square,
224×224, ImageNet normalisation), and the app gates are applied exactly:
green coverage < 15% blocked; accepted only if confidence ≥ 0.7, entropy
≤ 1.8 nats and top-1/top-2 margin ≥ 0.10.

Output: `field_report/field_validation_report.md` (readable summary) and
`field_report/field_validation_report.json` (full numbers + per-image rows).

## 6. How to read the report

Quote these three **together**, never accepted-only alone:

- **Overall top-1 accuracy** — correct / all photos. Rejected photos are
  counted by their top-1 prediction for analysis only; in the app they get
  no diagnosis.
- **Accepted-only accuracy** — correct / photos that passed all gates. This
  is the accuracy of diagnoses a user would actually be shown.
- **Rejection rate** — share that got no diagnosis (green-gate blocked,
  low confidence, or entropy/margin guardrail), with the breakdown. A high
  rejection rate on field photos is expected domain shift behaviour, not a
  bug: the system asks for a retake instead of guessing.

Also check: per-class support/accepted/rejected and recall (which crops or
diseases fail), and the top confusion pairs — especially **accepted-only**
confusions, because those are wrong diagnoses a user would see. With ~50
photos the Wilson 95% interval will be wide; say so. One photo is about
2 percentage points, so do not over-interpret small differences.

## 7. Publish honestly

- Report the number **whatever it is**, with n, classes covered, who
  labelled the photos, date, and the three figures above. Example wording
  (fill in only after a real run): "Field pilot: N phone photos across K
  classes, labelled by [expert/farmer], overall accuracy X%, accepted-only
  Y%, rejection rate Z%."
- Do **not** tune the 0.7 threshold or gates on this same set and then
  re-report the improved number as validation — after tuning it is no
  longer an independent check. If tuning is ever done, collect a fresh set
  to measure it.
- Do not delete embarrassing photos after seeing predictions. Exclusions
  (unlabelled, duplicate, not a leaf) must be decided before scoring and
  noted.
- Keep the report files with the project so the claim is reproducible.
