# Intelligent Crop Health & Robotic Scouting Platform

🌐 **Live demo: https://crop-health-preview-rehmanchaudhary.vercel.app/**

A full-stack web platform that helps farmers detect crop disease from a leaf
photo, understand severity, receive treatment guidance scaled to their land,
and see infection mapped by a simulated greenhouse drone + rover scout pair.
Designed to
keep working offline in the field, with Urdu/English voice assistance and
email, WhatsApp and workflow-automation alert channels.

> **Current status (Phase 2):** the complete product experience is built —
> animated landing page, 3D drone + rover scout simulation, scan reports,
> leaf-scan flow with
> on-device photo-quality checks and real in-browser disease inference,
> farmer dashboard shell, voice assistant and offline app shell. The scan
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
treatment placeholder), a detections-by-diagnosis outbreak chart, a compact
table, and print-friendly styling (`@media print` hides app chrome).
Real reports come from this device's queued scans (`localStorage`
`scanQueue`, written by `/scan`); scans without an accepted diagnosis are
marked "needs review" and never given invented values. When no real scans
exist yet, clearly-labelled sample reports demonstrate the layout — sample
data is badged everywhere and never presented as farmer data. Treatment
guidance and dosage are placeholders until the treatment knowledge base is
connected; dosage is never guessed.

## Stack

- Next.js (App Router) + React — full-stack Node.js, deployable on Vercel
- ONNX Runtime Web — in-browser disease inference, self-hosted WASM
  (the same WASM backend also powers the server route below)
- sharp — server-side image decode/resize for the backend route
- shadcn/ui-style components (`src/components/ui/`: Button, Card, Badge,
  Progress, Tabs) styled with the app's CSS variables in `globals.css`
  instead of Tailwind + preflight, so the animated design, GSAP/Lenis
  scroll effects and mouse-glow are untouched
- Three.js — 3D greenhouse with drone + rover scout simulation
- GSAP ScrollTrigger + Lenis — scroll-driven animation and smooth scrolling
- Web Speech API — Urdu/English voice assistant with typed fallback
- Service worker — offline app shell plus precached model and runtime
- Planned: Supabase (auth, Postgres, storage), treatment knowledge base
  with LLM explanation, Open-Meteo weather, n8n automation, WhatsApp and
  email alerts

## Pages

- `/` — animated product landing experience with the live scout simulation
- `/scan` — leaf photo upload, on-device quality checks and disease inference
- `/scout` — drone + rover scout simulation: 3 camera views, telemetry, live infection map
- `/reports` — scan report register: diagnosis/confidence/severity cards, outbreak chart, print view
- `/dashboard` — farmer dashboard: queued scans, outbreak risk and weather panels

Environment variables for the planned integrations are listed in
`.env.example`. No keys are required to run this build.
