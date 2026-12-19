# LeafSense AI — Intelligent Crop Health & Robotic Scouting Platform

**Live:** https://getleafsense.vercel.app · **Handover/rebuild guide:** [LEAFSENSE_HANDOVER.md](LEAFSENSE_HANDOVER.md)

A full-stack AI product that helps farmers detect crop disease from a leaf
photo, receive verified treatment guidance, and see infection mapped by a
simulated greenhouse drone + rover scout pair. Built for the Introduction
to Artificial Intelligence course, BS Robotics and AI, University of Lahore.

## What it does

- **Leaf disease detection** — upload a leaf photo; a custom-trained model
  (MobileNetV2 features + MLP head, PlantVillage, 38 classes, 14 species)
  diagnoses it on-device in the browser, offline-capable, with a backend
  `/api/diagnose` endpoint for server verification. Low-confidence and
  non-leaf photos are rejected with retake guidance instead of a guess.
- **Measured performance** — 95.35% accuracy on the full held-out
  PlantVillage test set (10,439 of 10,948 images), macro F1 0.9441, top-5
  99.85%, Wilson 95% CI 94.94–95.73%. Controlled-background benchmark;
  field validation is pending and field accuracy will be lower.
- **AI Lab** — model card (Mitchell/Gebru format), per-class
  precision/recall/F1, full 38×38 confusion matrix, confidence-threshold
  trade-off with interactive slider, non-leaf rejection results, honest
  limitations, downloadable model card, architecture diagram.
- **Treatment guidance** — verified knowledge base for all 38 classes in
  English and Roman Urdu. Chemical dosage is never invented; users are
  directed to the registered product label and a local agriculture expert.
- **Chatbot + voice assistant** — text chatbot and separate voice
  assistant (English / Roman Urdu), grounded in the knowledge base; the
  optional LLM layer only rephrases verified answers and never diagnoses.
- **Authentication + database** — Supabase Auth and PostgreSQL with
  row-level security; scan history syncs to the account, offline scans
  queue and sync on reconnect.
- **Weather + outbreak risk** — live Open-Meteo weather for Pakistani
  cities and a transparent 0–100 outbreak-risk score (weather 60 points,
  scan history 40 points) with the formula shown.
- **Automation centre** — AI email-automation pipeline (scan → triage →
  alert draft → routing), n8n webhook dispatch with SSRF protection and
  idempotency, email report, WhatsApp share. Fully automatic sending
  needs the owner's provider credentials.
- **Robotic scout simulation** — 3D greenhouse with autonomous drone
  aerial survey and rover scout (autonomous or manual WASD/button drive),
  shared infection map, detection log, and real model capture: flagged
  plants carry held-out test leaf images that the same on-device model
  classifies live. Clearly labelled simulation; no physical robot is
  connected. Simulated ROS 2-style telemetry feed and live state machine
  (Survey → Inspect → Return → Charge → Resume) included.
- **Dashboard + Reports** — labelled Demo Mode sample data for first-time
  visitors, scan comparison, expert review queue preview, downloadable
  field report.

## Tech stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | Next.js / React, shadcn/ui | Component UI, SSR, one deployable app |
| Backend | Node.js API routes on Vercel | Course requirement, serverless scaling |
| Database | Supabase PostgreSQL + RLS | Auth + relational history, per-user security |
| AI model | MobileNetV2 + MLP → static int8 ONNX (2.95 MB) | Small enough for on-device browser inference |
| Inference | ONNX Runtime Web (self-hosted WASM) | Offline diagnosis, no CDN dependency |
| 3D | Three.js | Greenhouse drone/rover simulation |
| Weather | Open-Meteo | Free, no API key |
| Hosting | Vercel | Live demo, preview deployments |

## Architecture

Authentication → leaf image input → own model API (on-device ONNX +
`/api/diagnose`) → verified knowledge base / optional LLM explainer →
diagnosis, treatment guidance, reports and alerts. Full diagram and
rationale: `docs/architecture-and-tech-stack.md`.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. The app runs without environment variables
(chatbot, weather and on-device diagnosis work key-free); copy
`.env.example` to `.env.local` to enable Supabase auth/database and the
optional Groq/Resend integrations. Database schema: `supabase/schema.sql`
(setup guide in `docs/supabase-setup-guide.md`).

## Model details

- Dataset: PlantVillage (CC0-1.0), 54,304 images, 38 classes; leaf-grouped
  train/test split to prevent leakage.
- Shipped model: static int8 ONNX, 2,951,680 bytes, confidence threshold
  0.7 plus entropy/margin out-of-distribution guardrail.
- Non-leaf rejection: 95.0% of 500 CIFAR-10 object images rejected.
- Severity is an experimental discolouration signal, not a clinical grade.
- Wheat, rice, cotton and sugarcane are not supported yet (Phase 2).

## Known limitations

Field validation with real phone photos is pending; PlantVillage accuracy
does not transfer directly to field conditions. Scout telemetry is
simulated. Email/WhatsApp automation needs external provider setup for
hands-free sending. See the AI Lab page for the full model card.


## Premium rebuild (Dec 2026)

Botanical editorial redesign with official shadcn/ui registry components
(Sidebar, Sheet, Table, Form, InputOTP, …), Supabase auth + admin panel
(`/admin`), live-only signed-in accounts (demo only as signed-out preview),
Crop Health Timeline, security headers/CSP, authenticated automation
endpoints, clear non-leaf photo rejection, a 60-second launch film on the
homepage and short explainer videos on the Scan / AI Lab / Scout tabs.
Full details, deploy steps and code map: [LEAFSENSE_HANDOVER.md](LEAFSENSE_HANDOVER.md).
Developed by Rehman Chaudhary.
