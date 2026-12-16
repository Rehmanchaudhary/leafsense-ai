# Known Limitations & Future Work

*Intelligent Crop Health & Robotic Scouting Platform — one-page note for
submission and viva. Live demo:
https://crop-health-preview-rehmanchaudhary.vercel.app/*

## Known limitations (stated honestly, by design)

1. **Controlled-background benchmark.** The headline accuracy — 95.35%
   (10,439 of 10,948) — is measured on the PlantVillage held-out test set,
   whose photos use plain backgrounds and even light. Real field accuracy
   will be lower. A field-validation pilot (labelled phone photos, script
   and guide prepared) is the next measurement step; no field accuracy is
   claimed until it is run.
2. **Closed-set classifier.** The model always chooses one of its 38
   crop–disease classes (14 species). Wheat, rice, cotton and sugarcane
   are not supported yet. Confidence (0.7), green-coverage, entropy and
   margin gates reject many out-of-distribution photos (measured: 95.0%
   of 500 CIFAR-10 objects rejected), but they are a guardrail, not a
   guarantee.
3. **Severity is a signal, not a grade.** The severity figure is an
   experimental discolouration ratio from the photo, not a clinically
   calibrated severity grade, and treatment guidance does not depend on it.
4. **No chemical dosage.** The treatment knowledge base (all 38 classes,
   verified extension sources) gives symptoms, causes, prevention and
   cultural controls, and deliberately contains no dosage. Users are
   directed to the registered product label and a local agriculture expert.
   The optional LLM only rephrases knowledge-base answers; it never
   diagnoses and never generates dosage.
5. **Simulation, not hardware.** The drone + rover greenhouse scout and its
   ROS 2-style telemetry are a labelled simulation for demonstration. No
   physical robot is connected, and the model runs on leaf photos in Scan,
   not on simulated plants.
6. **Automation needs credentials to send.** Weather, risk scoring, the
   n8n webhook dispatch (SSRF-guarded, idempotent), email-report download
   and WhatsApp share work today. Fully automatic email sending needs a
   Resend key + verified domain; hands-free WhatsApp needs a Meta/Twilio
   business account. Unconfigured channels say so instead of pretending.
7. **Demo data is labelled.** Dashboard/Reports show banner-labelled sample
   records to signed-out visitors so the product can be evaluated without
   an account; real scans replace them and never mix into counts.
8. **Free-tier infrastructure.** Supabase (auth + PostgreSQL, row-level
   security) and Vercel run on free tiers; the database can pause after
   inactivity and must be woken before demonstration day.

## Future work (Version 2 roadmap)

- **Field validation + retraining:** 50–100 labelled Pakistani field
  photos, publish the measured field accuracy, then fine-tune on field
  data and add wheat, rice, cotton and sugarcane classes.
- **Explainability:** Grad-CAM/affected-area heatmap so the farmer sees
  *where* the model is looking, plus calibrated confidence.
- **Real expert loop:** agronomist verification queue backed by the
  database (today it is a local preview), outbreak map from consented,
  aggregated scan locations, and yield-loss estimation from validated data.
- **Verified dosage by land size**, only from authoritative registered
  labels, with the same never-invent rule.
- **Hardware path:** connect the scout simulation to a real ROS 2 rover
  (waypoints, telemetry bridge) as a separate robotics phase.
- **Hands-free alerts:** Resend email and WhatsApp Business API sending
  once accounts are provisioned; the dispatch layer already exists.

*Design principle throughout: measured numbers only, labelled simulation
and demo data, and honest refusal instead of a guessed answer.*
