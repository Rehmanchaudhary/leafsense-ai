# Intelligent Crop Health & Robotic Scouting Platform

🌐 **Live demo: https://getleafsense.vercel.app/**

A full-stack web platform that helps farmers detect crop disease from a leaf
photo, understand severity, receive verified treatment guidance,
and see infection mapped by a simulated greenhouse drone + rover scout pair.
Designed to
keep working offline in the field, with Urdu/English voice assistance and
email, WhatsApp and workflow-automation alert channels.

> **Current status (Phase 3):** the complete product experience is built —
> animated landing page, 3D drone + rover scout simulation, scan reports,
> leaf-scan flow with on-device photo-quality checks and real in-browser
> disease inference, an English/Roman Urdu chatbot + voice assistant
> grounded in a verified 38-class treatment knowledge base, live
> Open-Meteo weather with a transparent outbreak-risk score, and an
> automation centre (n8n webhook dispatch, email reports, WhatsApp share).
> The chatbot and weather work with no API keys; email sending and
> hands-free WhatsApp need the owner's provider accounts (see below). The scan
> page runs the trained model locally (see "On-device model" below), gates
> photos with too little leaf in frame, and rejects low-confidence results
> instead of guessing. If the model files are not present, it says so
> plainly — no diagnosis or accuracy figure is ever invented. Measured on
> 2,247 held-out PlantVillage test images, the shipped model scores
> **95.37% accuracy (macro F1 0.9531)**; that is a controlled-background
> lab-photo benchmark and field accuracy will be lower.

## Run locally

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000

## Production build

```bash
npm run build
```

```bash
npm start
```

## On-device model

Leaf scans run entirely in the browser with ONNX Runtime Web
(`onnxruntime-web`, pinned in `package.json`; WASM-only entry point,
single-threaded so no COOP/COEP headers are required). The app expects:

- `public/models/plant-disease.onnx` — input `input`, float32
  `[1,3,224,224]`, ImageNet-normalized RGB; output `logits` `[1,38]`
- `public/models/labels.json` — `modelVersion`, `dataset`, `inputSize`,
  `mean`, `std`, `threshold`, `testAccuracy` (0–1), `testImages` and the 38
  `labels` in model output order

The runtime WASM is self-hosted, never loaded from a CDN:
`npm run copy-ort` copies `ort-wasm-simd-threaded.mjs` and
`ort-wasm-simd-threaded.wasm` from `node_modules/onnxruntime-web/dist`
into `public/ort/`, and `src/lib/inference.js` points
`ort.env.wasm.wasmPaths` at `/ort/`. The copy runs automatically before
`npm run dev` and `npm run build` (`predev`/`prebuild`), so fresh clones
and Vercel builds regenerate it; `public/ort/` is gitignored. The service
worker precaches the model, labels and runtime (cache-first) so scans work
offline after the first visit — bump the cache version in `public/sw.js`
whenever the model or runtime changes.

## Backend model (server verification)

`POST /api/diagnose` runs the same model files server-side
(`public/models/plant-disease.onnx` + `labels.json`, read from disk) so
an on-device result can be verified against the server. The scan page
offers this as an explicit, non-blocking "Verify with server model"
button after an on-device result; offline or unavailable, the
on-device result stands and is labelled as such.

Contract:

- Request: `multipart/form-data` with an `image` file field
  (JPEG/PNG/WebP, max 10 MB). The server EXIF-rotates, center-crops,
  resizes to `inputSize` (224) with sharp and ImageNet-normalizes with
  the mean/std from `labels.json` — the same preprocessing as
  `src/lib/inference.js`.
- `200` → `{ source: "backend", modelVersion, dataset, threshold,
  top5: [{ label, confidence }], accepted }`, where
  `accepted = top confidence >= threshold`. A low-confidence result is
  returned with `accepted: false` and must not be presented as a
  diagnosis.
- Errors are honest JSON, never a fabricated diagnosis:
  `400 { error: "bad_image" | "bad_request", message }`,
  `413 { error: "image_too_large", message }`,
  `503 { error: "model_unavailable", message }` (model files absent or
  failed to load),
  `500 { error: "inference_failed", message }`.
- `GET /api/diagnose` → `{ ready: boolean, modelVersion?, dataset?,
  threshold? }` status without running inference.

Inference uses onnxruntime-web's WASM backend in Node (it ships a Node
entry point; the self-hosted binaries in `public/ort/` serve both
browser and server), so there is no native `onnxruntime-node` binary to
bundle on Vercel. The session is cached across requests on a warm
instance. `next.config.mjs` marks `onnxruntime-web`/`sharp` as
server-external packages and traces `public/models/**` +
`public/ort/**` into the function bundle, since Vercel serves `public/`
from the CDN rather than inside the function. Remaining caveats:
first-request cold start (WASM + model load) and single-threaded WASM
speed — acceptable for a verification path; on-device stays primary.

**Verified with the shipped model in place** (`plant-disease.onnx` +
`labels.json`): `GET /api/diagnose` returns `ready: true`, and a POSTed
held-out leaf photo returns the correct top label server-side, matching
the on-device model. Note the runtime supports ONNX IR version ≤ 13 —
the shipped model is IR 7 / opset 13.

## Drone + rover scout simulation

The greenhouse scene (`src/components/GreenhouseScene.js`, used on `/` and
`/scout`) is a screen-only simulation — no physical drone or robot is
connected, and all telemetry is labelled simulated. A detailed Three.js
drone (spinning rotors with motion-blur discs, camera gimbal, status LEDs,
landing skids) flies a closed lawnmower tour over the rows with banking,
hover bob and yaw facing travel, sweeping a visible scanning cone with a
ground footprint ring and grid-cell highlight. A ground rover patrols a
serpentine route between rows at the same time. Both scouts write to one
shared scanned/flagged state, so the minimap, flagged count and "last found
by" chip always agree whichever scout finds a sick plant first; flagged
plants turn amber with a pulsing ring + marker.

Camera views switch with on-screen buttons or keys `1` / `2` / `3`
(rover chase / drone aerial / top-down map) and always ease between views —
no jump cuts. Dragging the canvas orbits in the drone/top views
(`touch-action: pan-y` keeps vertical page scroll working on touch;
double-click resets the orbit). The HUD shows simulated altitude, speed,
battery, plants scanned, infected found and status. Battery drains during
the tour; at 22% the drone returns to its charging pad, lands, recharges
and rejoins the tour. Plants are `InstancedMesh`es, pixel ratio is capped
at 1.75, rendering pauses when the tab is hidden or the scene is
off-screen, and `prefers-reduced-motion` slows the tour and starts on the
static top-down view.

## Scan reports

`/reports` turns leaf scans into a report register: summary stat cards,
per-scan report cards (diagnosis, confidence progress, severity signal,
verified treatment guidance), a detections-by-diagnosis outbreak chart, a compact
table, and print-friendly styling (`@media print` hides app chrome).
Real reports come from this device's queued scans (`localStorage`
`scanQueue`, written by `/scan`); scans without an accepted diagnosis are
marked "needs review" and never given invented values. When no real scans
exist yet, clearly-labelled sample reports demonstrate the layout — sample
data is badged everywhere and never presented as farmer data. Treatment guidance comes from the verified knowledge base in
`src/lib/kb.js` (symptoms, prevention, cultural controls, cited sources
for all 38 classes). Chemical dosage is deliberately not included and
never guessed — the app directs farmers to the registered product label
and a local agriculture expert.

## Stack

- Next.js (App Router) + React — full-stack Node.js, deployable on Vercel
- ONNX Runtime Web — in-browser disease inference, self-hosted WASM
  (the same WASM backend also powers the server route below)
- sharp — server-side image decode/resize for the backend route
- shadcn/ui-style components (`src/components/ui/`: Button, Card, Badge,
  Progress, Tabs, Dialog, Accordion, Avatar, Separator, Skeleton, Tooltip,
  Input, Textarea, Select, Switch, Alert) styled with the app's CSS variables in `globals.css`
  instead of Tailwind + preflight, so the animated design, GSAP/Lenis
  scroll effects and mouse-glow are untouched
- Three.js — 3D greenhouse with drone + rover scout simulation
- GSAP ScrollTrigger + Lenis — scroll-driven animation and smooth scrolling
- Web Speech API — Urdu/English voice assistant with typed fallback
- Chatbot (`/api/chat`) — knowledge-base retrieval answers with no API key;
  optional Groq (`GROQ_API_KEY`) only rephrases KB content, never diagnoses
- Open-Meteo — live weather (no key) feeding a transparent outbreak-risk
  score (`src/lib/risk.js`, formula shown in the dashboard)
- Automation — SSRF-guarded n8n webhook dispatch
  (`/api/automation/webhook`), email reports via Resend when
  `RESEND_API_KEY` + `EMAIL_FROM` are configured (otherwise download/mailto,
  honestly labelled), WhatsApp `wa.me` share link
- Service worker — offline app shell plus precached model and runtime
- Supabase Auth + PostgreSQL (`@supabase/supabase-js`,
  `supabase/schema.sql`): email/password sign-in/sign-up, profiles /
  fields / scans / scan_treatments / alerts with Row Level Security,
  and offline scan-queue sync to per-user cloud history.
  **Code complete, keys pending:** without
  `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` the site
  runs in honest demo mode (on-device queue only, no fake login);
  adding the keys in Vercel and redeploying activates accounts
- Planned: Supabase Storage for scan photos, regional outbreak map,
  expert verification, hands-free WhatsApp Business API alerts

## Pages

- `/` — animated product landing experience with the live scout simulation
- `/scan` — leaf photo upload, on-device quality checks and disease inference
- `/scout` — drone + rover scout simulation: 3 camera views, telemetry, live infection map
- `/reports` — scan report register: diagnosis/confidence/severity cards, outbreak chart, print view
- `/dashboard` — farmer dashboard: scan history (account + device when
  signed in), live weather, outbreak risk score and automation centre
  (webhook / email / WhatsApp)
- `/auth` — sign in / sign up (Supabase Auth; honest demo-mode notice
  until Supabase keys are connected)

Environment variables for the optional integrations are listed in
`.env.example`. No keys are required to run this build;
`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` enable
accounts and PostgreSQL cloud history (run `supabase/schema.sql` in the
Supabase SQL editor first; `SUPABASE_SERVICE_ROLE_KEY` is a server-only
secret the app does not need for sign-in/sync), `GROQ_API_KEY`
(chat rephrasing), `RESEND_API_KEY` + `EMAIL_FROM` (email sending) and a
public n8n webhook URL (pasted in the dashboard) enable the rest.


## Architecture flow

```mermaid
flowchart TB
    subgraph USER["USER & INPUT"]
        Farmer["Farmer / Student<br/>phone or laptop browser"]
        Photo["Leaf photo upload"]
        ChatIn["Chatbot text input<br/>English / Roman Urdu"]
        VoiceIn["Voice assistant<br/>Web Speech API"]
    end

    subgraph AI["AI CORE"]
        Quality["Photo quality gate<br/>leaf coverage check"]
        Model["Own trained model<br/>MobileNetV2 + MLP head<br/>static-int8 ONNX, 2.95 MB"]
        Conf{"Confidence<br/>&ge; 0.7?"}
        Reject["Low-confidence rejection<br/>retake guidance"]
        KB["Treatment knowledge base<br/>38 verified classes<br/>no invented dosage"]
        Risk["Outbreak-risk engine<br/>weather 60 pts + scans 40 pts"]
    end

    subgraph BACKEND["BACKEND INFRASTRUCTURE — Node.js on Vercel"]
        Diagnose["POST /api/diagnose<br/>same ONNX model server-side"]
        ChatAPI["POST /api/chat<br/>KB retrieval + optional<br/>Groq LLM explainer"]
        AutoAPI["/api/automation/*<br/>webhook dispatch, email"]
        Weather["Open-Meteo weather API<br/>live, no key required"]
    end

    subgraph DATA["DATA LAYER"]
        Local["On-device scan queue<br/>localStorage + service worker<br/>offline cache of model"]
        Auth["Authentication — sign in / sign up<br/>Supabase Auth — LIVE"]
        DB["PostgreSQL database<br/>profiles, fields, scans, treatments, alerts<br/>Supabase Postgres + RLS — LIVE"]
    end

    subgraph OUT["AUTOMATION & OUTPUTS"]
        Report["Diagnosis + treatment report<br/>dashboard, print layout"]
        N8N["n8n webhook alerts"]
        Email["Email report"]
        WhatsApp["WhatsApp share"]
        Scout["3D robotic scout simulation<br/>rover + drone, infection map"]
    end

    Farmer --> Photo
    Farmer --> ChatIn
    Farmer --> VoiceIn
    Photo --> Quality
    Quality --> Model
    Model --> Conf
    Conf -->|Yes| KB
    Conf -->|No| Reject
    KB --> Report
    ChatIn -.->|API call| ChatAPI
    VoiceIn -.->|API call| ChatAPI
    ChatAPI -.-> KB
    Photo -.->|online verification| Diagnose
    Diagnose -.-> Model
    Weather -.->|API call| Risk
    Local --> Risk
    Risk --> Report
    Report --> N8N
    Report --> Email
    Report --> WhatsApp
    Model --> Local
    Farmer -.->|sign in / sign up| Auth
    Auth -.->|per-user rows, RLS| DB
    Local -.->|sync on sign-in / reconnect| DB
    Farmer --> Scout

    classDef planned stroke-dasharray:6 4,fill:#fff7e6;
```

## Premium rebuild (Dec 2026)

Live: https://getleafsense.vercel.app · Handover/rebuild guide: [LEAFSENSE_HANDOVER.md](LEAFSENSE_HANDOVER.md)

Botanical editorial redesign with official shadcn/ui registry components,
Supabase auth + admin panel (`/admin`), live-only signed-in accounts,
Crop Health Timeline, security headers/CSP, authenticated automation
endpoints, clear non-leaf photo rejection, a 60-second launch film and
short explainer videos on the Scan / AI Lab / Scout tabs.
Updated metrics note: the 95.37% / 2,247-image figures above are the earlier
capped-subset evaluation; the shipped model was later re-measured on the full
10,948-image held-out split at 95.35% (10,439 correct, macro F1 0.9441).
Both are reported in AI Lab with the distinction explained.
Developed by Rehman Chaudhary.
