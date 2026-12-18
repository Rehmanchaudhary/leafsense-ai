# PROJECT_AUDIT.md — LeafSense AI / Intelligent Crop Health & Robotic Scouting Platform

**Repository:** https://github.com/Rehmanchaudhary/leafsense-ai.git
**Audited revision:** `ad7e2c7` (HEAD -> main, tag `v1.0.0-submission`, origin/main)
**Audit date:** 18 December 2026
**Phase:** Phase 1 only — complete repository audit. **No repository files were modified, and no redesign was started.**
**Method:** Static source audit. Every directory was inventoried and the actual source was read: all routes, components, UI primitives, libraries, API routes, configuration, schema, service worker, manifest, model metadata, scripts, and documentation. The ONNX binary was not inspected internally, and the application was not executed, installed, built, or tested during this phase; therefore runtime behaviour, bundle sizes, live-deployment state, and binary-level model claims (architecture inside the graph, quantization, checksum, exact byte size) are marked as *documented claims / needs runtime verification* wherever they appear. Hidden dotfiles (`.env.example`, `.gitignore`, `.github/`) do not appear in plain directory listings, so their presence is marked *unverified* rather than assumed absent.

---

## 1. Executive summary

This is **not a thin demo**. It is a surprisingly complete, honesty-led agritech product built as a university AI-course project (BS Robotics and AI, University of Lahore): on-device leaf-disease classification with a real shipped ONNX model, a 38-class treatment knowledge base in English with Roman Urdu summaries, a KB-grounded chatbot and voice assistant, Supabase authentication and PostgreSQL history with row-level security, live Open-Meteo weather with a transparent outbreak-risk score, an automation centre (n8n webhook, email, WhatsApp share), a 3D simulated drone + rover greenhouse scout, dashboard/reports with labelled Demo Mode, and an AI Lab page that exposes model metrics, per-class performance, confusion data, threshold trade-offs, and limitations.

Its single strongest quality is **epistemic honesty**: low-confidence photos are rejected instead of guessed, chemical dosage is never invented, demo/sample data is banner-labelled, simulated telemetry is called simulated, unconfigured integrations say so instead of pretending to send, and the headline accuracy is repeatedly caveated as a controlled-background benchmark. Any premium redesign must preserve this honesty architecture; it is the product's real differentiator.

Its weakest qualities, in order of severity:

1. **Two high-severity unauthenticated abuse surfaces** — the email dispatcher (`src/app/api/automation/email/route.js`) becomes an arbitrary-content spam/phishing relay from the project's verified domain the moment Resend is configured, and the webhook dispatcher (`src/app/api/automation/webhook/route.js`) is an unrate-limited open egress proxy to arbitrary public HTTPS endpoints.
2. **The scout "real model capture" feature is broken as committed** — `public/scout-leaves/` contains only `manifest.json`; the 12 `leaf-*.jpg` held-out test images it and `src/components/GreenhouseScene.js` reference are absent from the repository.
3. **No field validation** — 95.35% is an in-distribution PlantVillage result. There is no measured accuracy on real phone photos in field conditions, and the crops most relevant to Pakistani farmers (wheat, rice, cotton, sugarcane) are unsupported.
4. **The entropy/margin out-of-distribution gate is mathematically dead logic** at the 0.7 confidence threshold (proof in §10) — the effective non-leaf protection is only a crude green-pixel gate plus an uncalibrated softmax threshold.
5. **ML reproducibility is absent from the repo** — no training code, evaluation scripts, artifacts, split indices, or environment spec; the shipped model cannot be reproduced or re-evaluated from this repository.
6. **Design-system fragmentation** — `src/app/globals.css` (~1,100+ lines) is append-only archaeology of several redesign eras (neon glass, "Phase 3", shadcn-style primitives, "mature redesign", "hardcore visual pass", premium cursor v2) repeatedly redefining the same selectors, plus extensive inline styles and parallel component vocabularies. The interface reads as two products fighting: a restrained editorial agritech SaaS and a neon gaming/demo surface.
7. **No tests, no CI evidence, no lint/type tooling, no per-route SEO metadata, ageing framework versions, and significant documentation drift** (two different headline accuracy figures, contradictory scout/Supabase status, stale paths).

**Verdict:** Functionally rich and unusually truthful; not yet production-ready. The premium transformation is primarily about (a) closing the security/abuse holes, (b) restoring broken/missing assets and reproducibility, (c) field validation, and (d) rebuilding the presentation layer around one coherent design system with performance discipline — not about adding features.

---

## 2. Project overview — the product in plain English

**What it is:** A web application that helps a farmer photograph a crop leaf and get a trustworthy answer: *what disease is this (if the model is confident), what should I do about it, and how worried should I be about spread?* Around that core it wraps accounts and history, weather-driven outbreak-risk scoring, shareable reports and alerts, a bilingual assistant, a transparency page for the model, and a simulated robotic greenhouse scout (drone + rover) demonstrating how autonomous scouting would map infection.

**Problem it solves:** Farmers often discover disease only after visible damage has spread; agricultural experts are not available in every village; field connectivity is unreliable. The product answers with on-device (offline-capable) diagnosis, verified treatment guidance that never invents chemical dosage, and honest refusal when the photo or confidence is inadequate.

**Intended audience:** Primary — smallholder farmers in Pakistan (Punjab context, Roman Urdu support, Pakistani city weather presets). Secondary — evaluators/professors and demo visitors, served by Demo Mode sample data and the AI Lab. This dual audience explains both the product's strengths (transparency) and some UX confusion (developer automation console inside the farmer dashboard).

**Primary features (as implemented in source):**

- Leaf disease detection on-device in the browser (ONNX Runtime Web, WASM), with photo-quality gate, confidence rejection, top-5 candidates, experimental discolouration severity signal, and optional explicit server verification via `POST /api/diagnose`.
- Treatment guidance for all 38 classes (English structured guidance + Roman Urdu summary), no invented dosage, expert-escalation triggers.
- AI Lab: model card, per-class precision/recall/F1, 38×38 confusion matrix, threshold explorer, OOD rejection results, limitations, downloadable model card.
- Text chatbot + separate voice assistant (English / Roman Urdu), KB-grounded; optional Groq LLM only rephrases verified answers.
- Supabase Auth + PostgreSQL with RLS; offline scan queue in `localStorage` that syncs idempotently on sign-in/reconnect.
- Live Open-Meteo weather + transparent 0–100 outbreak-risk score (weather 60 pts + scan history 40 pts, formula displayed).
- Automation centre: manual n8n webhook dispatch (SSRF-guarded, HMAC, idempotency), Resend email when configured (honest 501 otherwise), email-report download/mailto, WhatsApp share link, deterministic triage/template "AI email pipeline".
- Robotic scout simulation: Three.js greenhouse, autonomous/manual rover, drone survey, shared infection map/minimap, telemetry HUD, battery/state machine (Survey → Inspect → Return → Charge → Resume), detection log, scout report. Clearly labelled simulation; no hardware.
- Dashboard + Reports: labelled Demo Mode, KPI cards, scan comparison, expert-review queue preview (local), downloadable/printable field report.

**What makes it useful:** The diagnosis works offline after first load, refuses to guess, explains treatment safely in the farmer's language, keeps history, and shows its own measured performance and limits. That combination is genuinely differentiated for a course product.

**Existing limitations (headline):** No field validation; closed-set 38 classes / 14 species with several single-output hosts; unsupported staple crops; severity is a discolouration signal, not a grade; no dosage by design; scout is simulation and its capture images are missing; automation sending needs external credentials and is manual; free-tier infrastructure can pause.

---

## 3. Complete feature inventory

| Area | Feature | Primary source |
|---|---|---|
| Marketing | Hero with live 3D scene, metric + caveat, core-flow strip, marquee, stats, 10 feature cards, honest-scope alert, roadmap card, 6-step flow, CTA | `src/app/page.js`, `src/components/GreenhouseScene.js` |
| Scan | Drag/drop + tap upload, canvas quality analysis (green coverage, discolouration, brightness), 15% green gate, 7 phases (idle/blocked/loading/done/rejected/unavailable/error), top-5, severity signal, feedback, treatment, optional server verification, queue/sync states, privacy notice | `src/app/scan/page.js`, `src/lib/inference.js`, `src/components/TreatmentPanel.js`, `src/components/DiagnosisFeedback.js` |
| Scout | 3D greenhouse, rover serpentine patrol, drone tour, infection map/minimap, telemetry, battery state machine, camera views 1/2/3 + orbit, manual WASD/drive-pad with collision, pause/speed/toggles/low-quality, model capture of bundled leaves (broken — assets missing), detection log, scout report | `src/app/scout/page.js`, `src/components/GreenhouseScene.js` |
| Dashboard | Demo/Live toggle, KPIs, account/fields panel, cloud-failure notice, Automation Centre, recent activity, 7-day bars, demo weather/risk, roadmap | `src/app/dashboard/page.js`, `src/components/AccountPanel.js`, `src/components/AutomationCentre.js`, `src/components/DemoMode.js` |
| Reports | Demo/Live toggle, print/PDF, downloadable HTML report, provenance, stats, detections chart, filter tabs, report cards, expert queue, two-scan comparison, register table | `src/app/reports/page.js` |
| Auth | Sign-in/sign-up tabs, show/hide password, demo-mode disabled form, email-confirmation notice, signed-in state, validated `next` redirect | `src/app/auth/page.js`, `src/components/AuthProvider.js` |
| AI Lab | Metrics, architecture diagram, model card/datasheet, quantization table, supported/unsupported crops, sortable per-class table, confusion pairs, threshold explorer, 38×38 confusion matrix, threshold curve, OOD results, limitations/security, downloadable model card | `src/app/ai-lab/page.js`, `src/lib/modelMetrics.js` |
| Assistants | Global Chat + Voice FABs/panels, EN/Roman Urdu, last-scan context, suggestion chips, sources/disclaimer, offline fallback, navigation actions; voice recognition + TTS + typed fallback | `src/components/Assistants.js`, `AssistantPanel.js`, `VoiceAssistant.js`, `src/app/api/chat/route.js` |
| Automation | Weather, risk formula/breakdown, triage + email draft, simulated alert rule, webhook/email/WhatsApp channels, dispatch log with confirmed outcomes only | `src/components/AutomationCentre.js`, `src/lib/weather.js`, `src/lib/risk.js`, `src/app/api/automation/*` |
| Platform | PWA manifest + service worker (shell + model/WASM precache), offline queue, mouse glow, premium cursor, scroll progress bar | `public/sw.js`, `public/manifest.webmanifest`, `src/components/ServiceWorker.js`, `MouseGlow.js`, `PremiumCursor.js`, `src/app/layout.js` |

---

## 4. Existing user journeys

1. **First visit (`/`):** Hero claim + 95.35% metric with caveat + live 3D greenhouse → core-flow strip → marquee → measured stats → feature cards + honest-scope alert + roadmap → 6-step flow → CTA. Exits: `/scan`, `/scout` primary; `/ai-lab`, `/reports`, `/dashboard` secondary; Chat/Voice FABs on every page. Weakness: hierarchy is "everything is important"; the accuracy claim repeats in hero, stats, feature copy, and AI Lab; feature cards look clickable (hover/tilt) but are not links.
2. **Scan (`/scan`):** Upload → photo checks → blocked / loading / accepted diagnosis + top-5 + feedback + treatment / rejected-uncertain / unavailable-error with retry → optional explicit server verification → queue on device / sync to account. Best state design in the app; rejection is a first-class outcome. Weaknesses: no camera-first mobile UX or framing overlay, no model-download progress, silent failure on non-image/corrupt files.
3. **Scout (`/scout`):** Long explanatory preamble → 3D scene (autonomous/manual, views, pause/speed/toggles) → capture card on flagged plant → detection log → save/generate report → dashboard/reports. Weaknesses: control overload inside a fixed-height card; capture assets missing so the "real model capture" step fails as committed.
4. **Reports (`/reports`):** Demo/Live toggle → stats → chart → filters → cards → expert queue → comparison → register → print/download. Weakness: same data shown three times; no search/pagination/date filter; demo toggle placement inconsistent with dashboard.
5. **Dashboard (`/dashboard`):** Demo/Live → KPIs → account/fields → Automation Centre → recent activity → demo weather/risk → roadmap. Weakness: three products on one page (farmer dashboard + account admin + developer automation console exposing webhook secrets, Resend, n8n, idempotency vocabulary to farmers).
6. **Auth (`/auth`):** Sign-in/sign-up, demo-mode honesty, confirmation notice, safe redirect. Weakness: **no forgot-password or resend-confirmation journey** — a dead end for real users.
7. **AI Lab (`/ai-lab`):** Metrics → architecture → model card → quantization → crops → per-class table → confusion pairs/matrix → threshold explorer/curve → OOD → limitations → CTA. Differentiated transparency, but an academic paper rendered as stacked cards; extremely long and dense.
8. **Assistants (global):** Chat (text, bilingual, sources, offline fallback, navigation) and Voice (recognition, spoken answer, typed fallback). Only one open at a time; Esc closes. Weaknesses: dialog accessibility, silent voice errors, Roman Urdu/`ur-PK` mismatch.

**Behind the scenes (core flow):** Photo → browser green-coverage gate → center-crop 224×224 → ImageNet normalization → ONNX WASM inference (`src/lib/inference.js`) → softmax top-5 + entropy/margin → accept only if confidence ≥0.7 (and gates pass) → KB lookup by exact label string (`src/lib/kb.js`) → treatment panel → scan queued in `localStorage` (`src/lib/scans.js`) → if signed in, idempotent upsert to Supabase `public.scans` on `(user_id, client_id)` → dashboard/reports merge device + cloud history (`src/lib/useScanHistory.js`) → weather + history feed risk score (`src/lib/risk.js`) → manual automation dispatch. Optional paths: photo sent to `POST /api/diagnose` only on explicit tap; chat text sent to `POST /api/chat`, and onward to Groq only if a key is configured and a KB match exists.


---

## 5. Repository structure

```
leafsense-ai/
├── README.md
├── package.json                  # 10 runtime deps, 0 devDeps, scripts: dev/build/start/copy-ort/predev/prebuild
├── package-lock.json             # lockfileVersion 3
├── next.config.mjs               # serverExternalPackages + outputFileTracingIncludes for /api/diagnose
├── jsconfig.json                 # @/* path alias only
├── docs/                         # 7 markdown files (architecture, model evaluation, limitations,
│                                 #   supabase setup, field validation, demo script, IEEE report)
├── public/
│   ├── icon.svg
│   ├── manifest.webmanifest      # single SVG icon only
│   ├── sw.js                     # service worker, CACHE = "crop-scout-shell-v5"
│   ├── models/
│   │   ├── plant-disease.onnx    # shipped model (documented 2,951,680 bytes, static int8)
│   │   └── labels.json           # 38 labels, threshold 0.7, metrics, normalization
│   └── scout-leaves/
│       └── manifest.json         # references 12 leaf-*.jpg — FILES ABSENT (confirmed)
├── scripts/
│   └── copy-ort.mjs              # copies ONNX Runtime WASM into public/ort/ at predev/prebuild
├── src/
│   ├── app/
│   │   ├── layout.js             # root layout, only metadata in app, global chrome + assistants
│   │   ├── globals.css           # ~1,100+ lines, layered redesign eras
│   │   ├── page.js               # /  (client component)
│   │   ├── scan/page.js          # /scan
│   │   ├── scout/page.js         # /scout
│   │   ├── dashboard/page.js     # /dashboard
│   │   ├── reports/page.js       # /reports
│   │   ├── auth/page.js          # /auth
│   │   ├── ai-lab/page.js        # /ai-lab
│   │   └── api/
│   │       ├── diagnose/route.js         # GET, POST — server ONNX inference
│   │       ├── chat/route.js             # GET, POST — KB chat + optional Groq rephrase
│   │       ├── account/status/route.js   # GET — config booleans
│   │       └── automation/
│   │           ├── email/route.js        # GET, POST — Resend dispatch
│   │           └── webhook/route.js      # GET, POST — SSRF-guarded webhook dispatch
│   ├── components/               # 14 feature components
│   │   ├── Nav.js, AuthProvider.js, Assistants.js, AssistantPanel.js, VoiceAssistant.js
│   │   ├── AutomationCentre.js, GreenhouseScene.js (~1,100+ lines), DemoMode.js
│   │   ├── TreatmentPanel.js, DiagnosisFeedback.js, AccountPanel.js
│   │   ├── ServiceWorker.js, MouseGlow.js, PremiumCursor.js
│   │   └── ui/                   # 16 hand-rolled shadcn-style primitives (no Tailwind/Radix)
│   └── lib/
│       ├── inference.js          # browser ONNX inference, OOD stats
│       ├── kb.js                 # 38-class treatment knowledge base + retrieval
│       ├── modelMetrics.js       # metrics/confusion/threshold/OOD data for AI Lab
│       ├── demoData.js           # labelled sample records
│       ├── risk.js, weather.js   # outbreak-risk formula, Open-Meteo client + cache
│       ├── scans.js, useScanHistory.js  # offline queue, sync, merge
│       ├── rateLimit.js          # in-memory per-IP fixed-window limiter
│       ├── utils.js
│       └── supabase/{client,config,server}.js
└── supabase/
    └── schema.sql                # 5 tables, RLS owner-only policies, triggers, grants
```

**Confirmed absences:** tests (no test files, no `test` script), `vercel.json`, `LICENSE` (no licence for code or shipped model weights), lint/Prettier config, `tsconfig.json` (plain JS, no type checking), Tailwind/PostCSS/`components.json` (despite "shadcn/ui" claims — primitives are hand-rolled), `robots.txt`/`sitemap.xml`/OG image/`favicon.ico`, `public/ort/` (generated at build, ~15 MB WASM), scout leaf JPGs, and the entire ML training pipeline (`ml/`). **Unverified (hidden files):** `.env.example` and `.gitignore` (both referenced by README/docs/scripts — if truly missing, the documented setup path is broken and nothing stops committing `.env` or the generated WASM), `.github/` CI (no CI evidence anywhere in docs).

**Branding note:** The name "LeafSense" appears nowhere in the frontend, package name (`crop-health-robotic-scouting-platform`), or docs; the product calls itself "Intelligent Crop Health & Robotic Scouting Platform" (title/footer), "Crop Health & Robotic Scouting" (nav), with a glowing dot as logo mark. The IEEE note admits the final brand is unchosen. There is no wordmark.

---

## 6. Technology stack

| Layer | Choice (evidence) | Audit note |
|---|---|---|
| Frontend | Next.js ^15.1.0 + React ^19.0.0, App Router (`package.json`) | All 7 route pages are client components; no SSR/metadata per route. Next 15.1 is a Dec-2024-era release — ageing, missing later 15.x fixes; caret range but lockfile freezes resolution. |
| UI components | 16 hand-rolled shadcn-style primitives in `src/components/ui/*.jsx`, styled by `globals.css` | Not real shadcn/ui (no Tailwind, Radix, or `components.json`). 6 primitives unused (dialog, accordion, select, switch, textarea, tooltip) but their CSS ships. |
| Styling | Single global stylesheet + extensive inline styles | No design-token discipline in practice; `--space-*` tokens barely used. Inter is named but **never loaded** (no `next/font`, `@font-face`, or link) — system sans actually renders. |
| Animation | GSAP ^3.12.5 (home only), Lenis ^1.1.14 | Lenis has **no import in any frontend file read** — dead dependency. Mouse glow + premium cursor run globally. |
| 3D | Three.js ^0.170.0 | Nov-2024-era; dynamically imported `ssr:false` on home/scout (good); hero loads immediately, competing with LCP on low-end field devices. |
| Icons | lucide-react ^1.92.0 | Used consistently, mostly `aria-hidden`. |
| Backend | Node.js API routes on Vercel (5 routes) | No middleware: no global auth/CORS/CSRF/header layer. **No endpoint requires authentication.** |
| Database/Auth | Supabase PostgreSQL + Auth via `@supabase/supabase-js` ^2.120.1 | RLS design is genuinely good (§9). Session in `localStorage`. |
| AI model | MobileNetV2 (frozen, ImageNet) + MLP-256 head → static-int8 ONNX (documented) | Binary not verified; provenance asserted, not reproducible (§10). |
| Inference | onnxruntime-web 1.31.1 exactly pinned, WASM-only, `numThreads=1`, self-hosted `/ort/` | Correct pinning (version-coupled to copied WASM + SW cache). Single-thread avoids COOP/COEP requirement. |
| Server imaging | sharp ^0.35.6 | Native binary; requires Node ≥20.9 — **Node version unpinned in repo** (no `engines`). |
| Weather | Open-Meteo (browser-direct, no key) | Coordinates + browser IP sent to Open-Meteo. |
| LLM (optional) | Groq `openai/gpt-oss-20b` via `src/app/api/chat/route.js` | Rephrase-only, temperature 0, 8 s timeout, KB fallback. |
| Email (optional) | Resend via `src/app/api/automation/email/route.js` | Honest 501 when unconfigured; unauthenticated relay when configured (High). |
| Offline/PWA | Service worker + `localStorage` queue | Model/WASM cache-first; but SW caches authenticated/API GETs (Medium–High privacy). |
| Hosting | Vercel (live demo linked in README) | No `vercel.json` needed; function size/cold-start must be verified (§14). |
| Tooling | None | Zero devDependencies; no lint, typecheck, test, format, or update automation. |

---

## 7. System architecture

```
Farmer browser (phone/laptop)
│
├── Next.js client app (all routes client components)
│   ├── Scan: quality gate → ONNX WASM inference (public/models + public/ort)
│   │         → accept/reject → KB treatment → localStorage queue
│   ├── Scout: Three.js simulation + same inference on bundled leaves (assets missing)
│   ├── Dashboard/Reports: device queue + Supabase history merge, Demo Mode
│   ├── Assistants: chat/voice → POST /api/chat
│   └── Weather: browser → Open-Meteo directly (coords sent)
│
├── Vercel serverless API routes (Node runtime, no auth on any route)
│   ├── POST /api/diagnose        same ONNX model server-side (sharp + WASM)
│   ├── POST /api/chat            KB retrieval → optional Groq rephrase
│   ├── POST /api/automation/email    → Resend (if configured)
│   ├── POST /api/automation/webhook  → arbitrary user HTTPS URL (SSRF-guarded)
│   └── GET  /api/account/status  config booleans
│
├── Supabase (browser-direct with anon key + user JWT; RLS owner-only)
│   └── Auth + PostgreSQL: profiles, fields, scans, scan_treatments, alerts
│
└── External: Groq (chat text + KB answer), Resend (email), n8n/user webhook,
    Open-Meteo (coordinates), WhatsApp wa.me share link (manual)
```

**Data sent externally:** chat message verbatim + KB answer (may embed latest scan label/confidence) to Groq when configured — history is *not* sent; caller-supplied recipient/subject/HTML to Resend; arbitrary caller payload + optional secret header/HMAC to the user's webhook; auth credentials/session and scan rows (filename, timestamp, coverage %, brightness, status, outcome, diagnosis label/confidence, model version, client/user IDs — **no photo**) to Supabase; latitude/longitude to Open-Meteo. Scan photos stay on-device except when explicitly sent to `/api/diagnose`, which does not persist them. These are good privacy defaults; the gaps are disclosure (Groq processing not clearly disclosed at point of use) and the abuse surfaces, not the data model.

**Main files per feature:** scan → `src/app/scan/page.js` + `src/lib/inference.js`; treatment → `src/lib/kb.js` + `src/components/TreatmentPanel.js`; chat/voice → `src/app/api/chat/route.js` + `AssistantPanel.js`/`VoiceAssistant.js`; auth/data → `src/components/AuthProvider.js`, `src/lib/supabase/*`, `src/lib/scans.js`, `supabase/schema.sql`; risk/weather → `src/lib/risk.js`, `src/lib/weather.js`; automation → `src/components/AutomationCentre.js` + `src/app/api/automation/*`; scout → `src/components/GreenhouseScene.js`; AI Lab → `src/app/ai-lab/page.js` + `src/lib/modelMetrics.js`; PWA → `public/sw.js`, `src/components/ServiceWorker.js`.

---

## 8. Frontend audit

**Strengths to preserve:** honesty-led copy and states (demo/live labelling, rejection as first-class outcome, provenance cards, formula transparency, sync states never overstated); scan page state design; print stylesheet for reports; reduced-motion paths; dynamic import of Three.js; instancing/disposal in the scene; WebGL and hero-scene fallbacks; mobile nav with `aria-expanded/controls`; global `:focus-visible` outline.

**Structural weaknesses (confirmed from source):**

- **Every route page is a client component** (`"use client"` in all seven `page.js` files). Consequences: no per-route title/description/OG metadata, identical generic title everywhere, weaker first paint and SEO, no `loading.js`/`error.js`/`not-found.js` surfaces in `src/app`.
- **Design-system fragmentation:** parallel vocabularies — `.btn` vs `.ui-btn`, `.card` vs `.ui-card` vs `.panel`/`.panel-glass`/`.glass`, `.badge` vs `.ui-badge` vs `.chip`/`.tag`, `.meter` vs `.ui-progress`, `.bars` vs `.chart-bars`, and segmented controls reimplemented as auth-tabs, lang-toggle, demo-toggle, view-switcher, mode-switcher, scout-controls, ui-tabs. Each looks slightly different. Extensive inline `style={{...}}` (notably `reports/page.js`, `ai-lab/page.js`, `AutomationCentre.js`, `TreatmentPanel.js` fully inline, assistants inline + embedded `<style>`) blocks theming and consistent redesign.
- **Dead/legacy code shipping:** unused UI primitives (dialog, accordion, select, switch, textarea, tooltip, `AvatarImage`, `CardFooter`) and their CSS; `.voice-fab`, `.flow/.step/.pin-wrap`, `.ecosystem/.eco-*` styles with no matching markup; multiple overridden `.hero/.card/.nav/.progressbar` definitions; Lenis dependency with no import; global progress bar animated only on home and permanently invisible elsewhere (dead chrome).
- **Duplicated logic:** `prettyLabel` in dashboard/reports/AutomationCentre; `readLastScan` + bilingual strings in both assistants; report HTML builders in reports and AutomationCentre (only the latter escapes HTML); accuracy/caveat and "honest scope" copy repeated across pages.
- **Confirmed defects:** feature-card `data-tilt` promised but tilt only wired for hero scene; marquee mutates React-owned DOM (`track.innerHTML += track.innerHTML`); `.reveal{opacity:0}` can leave below-fold content invisible if GSAP fails (only no-JS/reduced-motion protected); scan silently ignores non-image files, no `img.onerror`, object URL never revoked, drop zone is Enter-only div-button without `aria-label`; scout `dynamic(...,{ssr:false})` has **no loading fallback** (blank/CLS, unlike home) and paused scene still renders every animation frame; reports downloadable HTML interpolates filename/diagnosis **without escaping** (markup injection into shared `field-report.html` — Medium); demo needs-review reports can persist into the expert queue; dashboard/reports `ready` state unused (no history loading state) and Demo Mode default can flash sample data before flipping to live; auth tabs incomplete ARIA pattern, errors set `aria-invalid` on both fields unlinked to the alert; chat `busy` clears before typewriter reveal finishes so a second send can truncate the previous answer; assistant panels are `role="dialog"` without modal semantics/focus trap/return; field deletion has no confirm/undo; comparison selects don't reflect defaults and same-scan comparison is allowed silently.
- **Performance burden on target devices:** hero Three.js scene (antialias, shadows, physical glass, two point lights, per-frame matrix updates for ~240 plant blobs, HUD `setState` ~4×/s re-rendering the scene component) + GSAP + custom cursor + mouse glow on the landing page, with no low-quality/reduced scene option in hero. Magnitude needs runtime/bundle measurement, but the direction is wrong for low-end field phones — precisely the target hardware. AI Lab (1,444-cell confusion matrix, dense tables) will also dominate client render cost.
- **Motion saturation:** GSAP reveals/parallax/counters/marquee/tilt, Three.js, mouse-glow lerp + card spotlight, premium cursor (dot/ring/magnetic snap/trail/ripple), CSS mesh drift, gradient slide, scroll cue, nav pulse, 3D card hover, skeleton shimmer, typing dots, listening pulse. Individually often well-engineered (rAF stops when settled/hidden; reduced motion respected); collectively excessive for a farmer utility, with two global pointer systems running even on auth/dashboard forms. The premium cursor hides the native cursor, magnetically offsets the visible ring from the actual click point, and treats non-clickable cards as interactive — false affordance.


---

## 9. Backend, database, and API audit

### 9.1 Endpoint inventory (no endpoint requires authentication; no middleware exists)

| Endpoint | Methods | Auth | Rate limit | Validation | External call |
|---|---|---|---|---|---|
| `src/app/api/chat/route.js` | GET, POST | None | POST 60/min/IP; GET none | Message 1–500 chars; `lang` whitelist; context label ≤120, confidence 0–1; history ≤24 (items unvalidated, unused) | Groq (optional) |
| `src/app/api/diagnose/route.js` | GET, POST | None | POST 30/min/IP; GET none | Multipart `image` required, non-empty, ≤10 MB checked *after* full parse; decode-validated by sharp | None (local WASM) |
| `src/app/api/account/status/route.js` | GET | None | **None** | n/a | None |
| `src/app/api/automation/email/route.js` | GET, POST | None (explicit, per comment) | POST 5/min/IP; GET none | Body ≤160 KB, html ≤100 KB, subject ≤200, email regex, `to` ≤254 | Resend |
| `src/app/api/automation/webhook/route.js` | GET, POST | None | **None — confirmed omission** | Body ≤32 KB, payload ≤16 KB, event allowlist (4), secret ≤200, extensive SSRF checks | Arbitrary user HTTPS URL |

All POST routes declare `runtime = "nodejs"`; diagnose/email/webhook/account also `force-dynamic`.

**Per-endpoint findings:**

- **Chat:** KB-first design is sound; Groq only rephrases (temperature 0, `max_tokens: 700`, 8 s timeout, silent KB fallback; dosage refusals never rephrased). Output regex guardrails reject some dosage rates/schedules/diagnosis claims — good defence-in-depth, but regexes are bypassable in principle (spelled-out numbers, product names — forbidden in prompt, unchecked in output; Urdu phrasing; percentages/ratios). *Potential, Medium (safety domain).* No body-size cap before `request.json()` — huge JSON is fully parsed before length checks. *Confirmed, Low–Medium.* GET discloses `groqConfigured`. *Low.*
- **Diagnose:** Honest contract (503 `model_unavailable`, `accepted:false` below threshold). Size check happens **after** `request.formData()` buffers the upload, with no `Content-Length` pre-check — limits storage, not bandwidth/memory DoS. *Confirmed, Medium.* No MIME check (sharp decode is stronger), but sharp is called **without `limitInputPixels`**, so a small compressed image can expand toward sharp's ~268 MP default ceiling (decompression bomb). *Confirmed absence; impact Potential, Medium.* No inference timeout/concurrency control; concurrent POSTs share one module-level session and single-threaded WASM; no `maxDuration` export for cold start + inference. *Potential, Medium.* Server `accepted` is only confidence ≥0.7 — **no green-coverage or OOD gate**, so a non-leaf image scoring ≥0.7 is `accepted:true` server-side while the scan UI would reject it. *Confirmed, High (consistency/safety).* Partial metadata validation (any positive `inputSize`, unchecked mean/std/label types) — robustness only, trusted file. *Low.* Error messages name missing files. *Low.*
- **Account status:** Returns only booleans, but publicly disclosing whether a **service-role key exists** is unnecessary reconnaissance. *Confirmed, Low.* No rate limit.
- **Email — highest-risk route:** **Unauthenticated arbitrary email sending** once `RESEND_API_KEY` + `EMAIL_FROM` are configured: any anonymous caller supplies `to`, `subject`, and full `html`, sent from the project's verified Resend domain — a ready-made phishing/spam relay burning quota and domain reputation (SPF/DKIM-aligned attacker content). The 5/min/IP limit is the only control and is per-instance with a spoofable IP key. The code comment acknowledges sign-in is not required "so the demo flow keeps working." *Confirmed, **High**.* Size caps use UTF-16 length, not bytes. *Low.* Subject CR/LF not stripped (depends on Resend sanitising). *Potential, Low.* Good: honest 501 unconfigured, 10 s timeout, key never echoed.
- **Webhook — well-defended SSRF surface, but unbounded:** **No rate limiting at all** (doesn't import `rateLimit`), no auth: anyone can make the server POST arbitrary JSON (≤16 KB) to arbitrary public HTTPS endpoints, with one automatic retry (2× amplification) and a 500-char response preview — an open request-forgery/egress proxy usable against third-party webhooks/APIs from the deployment's IP. *Confirmed, **High**.* SSRF controls present and mostly good: HTTPS-only in production (HTTP localhost only in development), embedded credentials rejected, `.local`/`.internal` blocked, literal private/reserved IPs blocked (10/8, 127/8, 172.16/12, 192.168/16, 169.254/16 incl. cloud metadata, 100.64/10, ≥224, `::1`, `::`, fe80::/10, fc00::/7, v4-mapped recursion), DNS answers checked, `redirect:"manual"`, 8 s timeout, secret never logged/echoed, HMAC-SHA256 + idempotency key. Gaps: **DNS check is fail-open** (lookup throw/timeout → fetch proceeds anyway) *Confirmed, Medium*; DNS rebinding/TOCTOU (acknowledged in comments) *Confirmed residual, Medium*; incomplete private-range list (192.0.0.0/24, 198.18.0.0/15, 192.88.99.0/24, NAT64 `64:ff9b::/96`, hex-form v4-mapped `::ffff:7f00:1`, non-canonical IPv4 encodings) *Potential, Medium*; **any port** on a public host allowed (probing public-but-sensitive services; preview is an oracle) *Confirmed, Medium*; user secret sent both as plaintext `X-Webhook-Secret` header and HMAC key — header makes HMAC redundant and exposes the secret to target/intermediaries *Confirmed design weakness, Low–Medium*.

### 9.2 Rate limiting (`src/lib/rateLimit.js`)

Fixed-window in-memory `Map` keyed `route:clientIp`, honestly documented as per-instance: counters reset on cold start and are not shared across serverless instances, so effective limits scale with instance count. *Confirmed limitation, Medium* — critical because it is the *only* abuse control on email/chat/diagnose. `clientIp` trusts the first `x-forwarded-for` value unconditionally (Vercel sets XFF, mitigating in the intended deployment, but the code doesn't enforce that assumption); header-less clients share one `"unknown"` bucket. *Potential, Medium.* Cleanup only evicts expired buckets at size ≥5000; a flood of distinct IPs within one window grows the map unboundedly. *Confirmed, Low.* No per-user/global quotas or CAPTCHA. 429s correctly include `Retry-After`.

### 9.3 CORS / CSRF / headers

No CORS headers anywhere and no `headers()` in `next.config.mjs`: cross-origin browser calls are blocked by default (good), but there is no explicit policy; non-browser clients are unaffected — precisely the email/webhook abuse vector. No CSRF tokens/Origin checks; impact is limited because API routes don't use cookie auth (Supabase session is a bearer token from `localStorage`), so the real issue is unauthenticated direct abuse, not CSRF. *Low.* **No security headers** — no CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, frame protection, `Permissions-Policy`; `poweredByHeader` not disabled. *Confirmed, Medium*, especially CSP given `localStorage` session tokens (any XSS = full session theft).

### 9.4 Database and data layer (`supabase/schema.sql`, `src/lib/supabase/*`, `src/lib/scans.js`)

**Strengths:** RLS enabled on all five tables (`profiles`, `fields`, `scans`, `scan_treatments`, `alerts`); owner-only select/insert/update/delete `to authenticated`; `revoke all … from anon`; cross-table FK ownership checks in policies (scan's `field_id`, treatment's `scan_id`, alert's `scan_id`/`field_id` must belong to the same user) correctly preventing attachment to another user's records; sensible constraints (lat/long, coverage 0–100, brightness 0–255, confidence 0–1, diagnosis label/confidence both-null-or-both-set, enums, unique `(user_id, client_id)` for idempotent sync, cascade from `auth.users`, useful indexes); `handle_new_user()` is `security definer` with `set search_path = public` (common pattern, low-risk). Correct secret separation: only `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` reach the browser; service-role key is server-only, throws if imported in browser, and is not called by any route. **No hardcoded secrets found** in inspected files.

**Gaps:**

- No `FORCE ROW LEVEL SECURITY` (owner/service-role bypass expected). *Low.* Dead-but-dangerous service-role admin client retained for "future cron" without `server-only` guard. *Low.*
- **Client-supplied truth:** an authenticated user can insert arbitrary `diagnosis_label`/`confidence`, future `scanned_at`, free-text `status`/`outcome`, and alerts already marked `status='sent'`. The DB cannot distinguish a real model result from a fabricated one — integrity of any future aggregate/outbreak analytics rests on client honesty. *Confirmed, Medium.*
- No length limits on text columns (authenticated storage-bloat); `green + discoloured` coverage can exceed 100. *Confirmed, Low.* PII stored (email/phone/name, precise field lat/long) with no retention/deletion policy beyond account cascade and no audit log. *Low–Medium.* No Storage bucket/policies (consistent — photos not stored); no auth configuration in repo (password policy, email confirmation, redirect URLs are dashboard-side and unauditable here).
- Re-runnable script, but `create table if not exists` is **not a migration system**: column changes on an existing deployment silently won't apply; no versioned migrations. *Confirmed, Medium (ops).* Fresh-environment provisioning is manual (paste SQL into dashboard) and drift-prone.
- `validSupabaseUrl` accepts `http:` (misconfiguration could send credentials/JWTs over plaintext); anon-key validation is length ≥10 only. *Confirmed, Low.* `fetchWithTimeout` silently doesn't apply if caller passes its own `signal`. *Low.*
- **Client queue (`src/lib/scans.js`):** offline queue in plaintext `localStorage` (capped 50); signed-out, the full queue is visible to whoever holds the device; **legacy/unowned items sync into whichever account signs in first** on a shared device (documented, but a privacy/integrity surprise). *Confirmed, Medium.* `queueScan` spreads caller item after defaults, letting callers override sync invariants. *Low.* `scanToRow` does no clamping/rounding: float coverage into an integer column or label-without-confidence violates DB checks, and because sync is one batch upsert, **one bad row fails the entire pending queue** with no per-row isolation/retry. *Confirmed, Medium (reliability).* `loadCloudScans` is `select("*")` limit 200 with no pagination (silent truncation); no delete/tombstone sync (local deletions resurrect from cloud); last-writer-wins upsert; single global `syncInFlight` promise racy across account switch; quota errors swallowed silently. *Low–Medium.* `useScanHistory` correctly surfaces `cloudError` and falls back to device queue; merge/dedupe logic is careful.

### 9.5 Environment variables referenced

| Variable | Where | Exposure |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `src/lib/supabase/config.js` | Public, build-time inlined (change requires redeploy) |
| `SUPABASE_SERVICE_ROLE_KEY` | `src/lib/supabase/server.js` | Server-only, bypasses RLS; presence disclosed by `/api/account/status`; **leave unset** |
| `GROQ_API_KEY` | `src/app/api/chat/route.js` | Server-only; presence disclosed by GET `/api/chat` |
| `RESEND_API_KEY`, `EMAIL_FROM` | `src/app/api/automation/email/route.js` | Server-only; missing names disclosed by GET/501 |
| `NODE_ENV` | webhook dev-localhost gate | — |

The app runs key-free (chatbot, weather, on-device diagnosis) with honest degradation — a genuine strength. But `.env.example` presence is unverified while README/docs instruct copying it.

---

## 10. AI/ML audit

### 10.1 Model: claimed vs shipped evidence

**Claimed** (`README.md`, `docs/model-evaluation.md`, `docs/ieee-report.md`, `src/lib/modelMetrics.js`): MobileNetV2 ImageNet-pretrained and frozen, 1280-d pooled features, standardization folded into first exported linear layer, MLP head (256-unit ReLU, scikit-learn `MLPClassifier`, `alpha=0.1`), single ONNX graph opset 13, static-int8 QDQ quantization, 2,951,680 bytes, input `input` float32 `[1,3,224,224]` ImageNet-normalized RGB, output `logits` `[1,38]`, version `mobilenetv2-plantvillage-v1`.

**Shipped evidence:** `public/models/plant-disease.onnx` and `labels.json` exist; labels match the claimed version, input size, normalization, 0.7 threshold, and 38-label contract. `src/lib/inference.js` dynamically imports `onnxruntime-web/wasm`, WASM-only, `numThreads=1`, `wasmPaths="/ort/"`, validates logits length equals label count, lazy singleton with retry-after-failure. `/api/diagnose` loads the same files server-side. **Assessment: runtime contract is coherent; architecture/quantization provenance is asserted, not reproducible from the repo.** No training code, graph inspection, checksum file, provenance manifest, ML dependency lock, or raw evaluation outputs exist to verify the binary is what the docs claim (SHA1 appears only in `docs/model-evaluation.md`).

### 10.2 Labels and coverage (`public/models/labels.json`, `src/lib/kb.js`)

Exactly 38 classes across 14 species/hosts: 12 healthy, 26 disease/pest. Tomato dominates (10 classes). Several hosts have **only one possible output** — Blueberry/Raspberry/Soybean healthy-only; Orange Huanglongbing-only; Squash powdery-mildew-only — guaranteeing forced-choice errors (a diseased blueberry can only be "healthy" or another species; a healthy orange cannot be "healthy"). No wheat, rice, cotton, or sugarcane despite Pakistani-farmer positioning (disclosed). Dataset spelling "Haunglongbing" is preserved in labels/KB keys. Labels are display strings, not stable class IDs; KB lookup relies on exact strings plus alphanumeric normalization — brittle for renaming/localization/versioning. `labels.json` contains `macroF1` that `fetchLabels()` doesn't expose.

### 10.3 Preprocessing, thresholds, and the dead OOD gate

Browser (`src/lib/inference.js:preprocess`): center-crop to square, canvas resize to 224×224 (interpolation browser-dependent, unspecified), RGB→CHW float32, ImageNet normalization, softmax top-5. No test-time augmentation, calibration, temperature scaling, segmentation, or lesion localization. Server (`/api/diagnose`): sharp EXIF-rotate, `fit:"cover"` center resize, alpha removal, same normalization — conceptually similar, not pixel-identical, and **acceptance is confidence-only** (no green/OOD gates).

Green gate (`src/app/scan/page.js:analyseImage`, `MIN_GREEN_COVERAGE=15`): squashes the *whole* photo to 160×160 (inference uses center crop — regions can disagree: green background outside the crop can pass a non-leaf center; a valid yellow/brown diseased leaf can be blocked), counts pixels `g>r+12, g>b+12, g>60`. Brightness is advisory; no blur/focus/exposure/multiple-leaf gate. "Severity" is whole-frame yellow/brown coverage including soil/background — disclosed as experimental, scientifically weak.

Acceptance requires green ≥15%, top-1 softmax ≥0.7, entropy ≤1.8 nats, margin ≥0.10. Softmax confidence is **uncalibrated** ("97.41% kept accuracy" does not make an individual 70% score a calibrated probability).

**Confirmed defect — entropy/margin gate cannot add rejections at threshold 0.7:** if top-1 ≥0.7, top-2 ≤0.3 so margin ≥0.4 (always >0.10); maximum entropy (remaining 0.3 spread evenly over 37 classes) is ≈1.69 nats (<1.8). The OOD guardrail is therefore **dead logic** under the actual acceptance conjunction — consistent with `docs/model-evaluation.md`/`modelMetrics.js` reporting zero added rejections. Effective OOD protection is only the green gate + uncalibrated threshold. Measured OOD (honestly reported, small unrepresentative samples): CIFAR-10 objects 95.0% rejected but **25/500 accepted as diagnoses**; synthetic 96.0% rejected (2/50 accepted); heavily blurred leaves 77.5% rejected (**45/200 accepted**). No samples of field photos, other crops, hands, soil, weeds, nutrient deficiencies, or out-of-set diseases.

### 10.4 Metrics, provenance, reproducibility

Headline (README, IEEE, `modelMetrics.js`, `labels.json` — consistent): full held-out PlantVillage test **10,439/10,948 = 95.35%**, Wilson 95% CI 94.94–95.73%, macro P/R/F1 0.9365/0.9539/0.9441, top-5 99.85%; at 0.7 threshold, 94.94% coverage, 97.41% kept accuracy, 240/509 errors rejected. Earlier capped subset: 2,143/2,247 = 95.37%, macro F1 0.9531 (still headlined throughout `docs/architecture-and-tech-stack.md` — stale). Weak classes: Potato Healthy F1 0.7397 (support 32), Tomato Early blight 0.7456, Corn Cercospora/Gray leaf spot 0.8302, Tomato Target Spot 0.8430, Tomato Spider mites 0.8866. Support is highly imbalanced (Orange HLB 1,156; Tomato Yellow Leaf Curl Virus 1,069; Potato Healthy 32), so headline accuracy flatters rare/hard classes vs macro performance.

Training as documented: Hugging Face `geraldmc/plantvillage-full`, 54,304 images, CC0-1.0; leaf-grouped split 43,356 train / 10,948 test; only **9,340** train images used (cap 250/class); one horizontal-flip copy per image, no colour/background/rotation/crop/blur/occlusion/field-domain augmentation; frozen backbone, no fine-tuning; head selected on 20% validation holdout; quantization calibration on train subset only.

**Reproducibility gaps (High):** referenced `ml/train.py`, `ml/README.md`, `ml/evaluate_full.py`, `ml/field_validation.py`, `ml/artifacts/full_eval.json`, `ood_eval.json`, probability caches, subset indices, features, and head weights are **not in this repository**. No dataset revision/hash, split IDs, leaf-group IDs, seeds beyond subset seed 42, package versions, or raw predictions. Leaf-grouped leakage prevention is trusted from the dataset split column and cannot be checked. **Threshold 0.7 and the static-int8 variant were selected using test-subset performance** — test-set model selection, so full-test reporting is not a completely untouched estimate. `modelMetrics.js` mixes full-test shipped-int8 metrics, capped-subset metrics, per-class subset values identified in docs as sklearn-head (not necessarily shipped-int8) results, and a quantization table marked only with `*`; its header cites stale path `files/model-evaluation.md`. Field validation is only a guide (`docs/field-validation-guide.md`); a PlantDoc attempt was blocked; **no field metric exists** (disclosed well, but product risk remains High).

### 10.5 Knowledge base (`src/lib/kb.js`, `src/components/TreatmentPanel.js`)

**Strengths:** all 38 labels covered with crop, condition, healthy flag, type, pathogen, symptoms, causes, prevention, controls, expert trigger, Roman Urdu summary, keywords, sources. No dosage/rate/interval/land-size calculation anywhere; generic chemical references only, with repeated direction to registered label/local expert. Viral/HLB/esca entries state no cure; HLB requires lab confirmation; late blight emphasizes same-day expert contact. Unknown labels produce honest "guidance unavailable."

**Weaknesses:** only 12 source records in `KB_SOURCES`; many entries cite only the PlantVillage dataset paper (including some diseases), so "verified knowledge base" is stronger than visible citation granularity. No claim-level citations, publication/review dates per entry, agronomist sign-off, or Pakistan-specific registration/season guidance; sources are mostly US extension material. KB is static code, not versioned content; header claims URLs verified 2026-12-15 with no verification log. Advice (plant removal, copper/sulfur, disinfection, predatory mites, fungicide programmes) can still harm if the label is wrong. Guidance ignores confidence, top-2 differential, crop stage, weather, severity, and location — an accepted-but-wrong label receives full treatment guidance. **Language:** full structured guidance is English; Roman Urdu is summary-only; `TreatmentPanel` always renders English body/dosage note then appends the Urdu summary, with no language toggle. No Urdu script or regional languages. Retrieval is substring scoring with sparse manual keywords: aliases can mislead (`lemon`/`nimbu` → Orange whose only disease is HLB; `mirch` → Pepper bell), generic terms rank without context, no negation handling ("not late blight" matches late blight), no spelling correction beyond aliases.

### 10.6 Chatbot, voice, and the optional LLM

Chat architecture (`AssistantPanel.js`, `VoiceAssistant.js`, `api/chat/route.js`): both call `POST /api/chat`; deterministic KB keyword retrieval by default, works key-free; refuses text-only diagnosis and dosage; redirects symptom descriptions to photo scan; explains latest queued scan; handles navigation/risk/offline intents; honest don't-know fallback; ambiguous late-blight queries can answer for both crops. **Weaknesses:** ordered substring intent detection runs navigation/offline/risk before dosage/diagnosis, so a message containing "report"/"offline"/"risk" can navigate instead of answering; strong-match logic (`score>=8`) can override a tie and pick the wrong crop/disease; client-supplied scan context is trusted without verification; "latest scan" means latest *queued* scan (possibly stale or another user's on a shared device); client sends 6 history messages the server explicitly ignores, so follow-up context doesn't work despite the contract; offline fallback doesn't search the bundled KB generally (missed opportunity — `kb.js` is already client-side); voice UI shows/speaks answer text without sources/disclaimer.

Groq rephrase strengths: optional, temperature 0, 8 s timeout, silent KB fallback, only for matched KB labels, dosage refusals never rephrased, regex output checks. Risks: user question reaches the LLM (prompt-injection surface); regex misses product names, spelled-out quantities, percentages, ratios, "twice weekly", Urdu dosage phrasing, and subtly altered facts; no semantic entailment check — the LLM can omit expert warnings or change urgency while the UI retains KB sources; output allowed to 4,000 chars despite a <220-word prompt; external processing not clearly disclosed at point of use; **no evaluation set** for retrieval accuracy, refusal accuracy, Roman Urdu quality, LLM faithfulness, or adversarial prompts.

Voice: browser `SpeechRecognition`/`webkitSpeechRecognition` + `speechSynthesis`, typed fallback. Recognition errors are silent (`onerror` only stops listening — no permission/no-mic/network guidance); no confidence/alternatives/interim transcript/confirmation before sending; **`ur-PK` recognition likely produces Urdu-script transcript while KB keywords expect Roman Urdu Latin text, and `ur-PK` TTS reads Roman Urdu Latin text** — a major grounding/pronunciation mismatch; spoken answer silently truncated to 900 chars, potentially cutting expert/dosage warnings; chat and voice language states load once and don't sync; duplicated last-scan/fetch/fallback logic across panels.

### 10.7 Scout capture, automation, risk, feedback

**Scout:** By code design, flagging loads a bundled leaf image and runs the same `runInference()`; detection log records label/confidence/accepted/row/scout/true label; manifest lists 12 held-out test images and hardcoded `LEAF_TRUE` aligns with `leaf-01.jpg`…`leaf-12.jpg`. But flagging is by predetermined infected-cell proximity, not vision — the model runs *after* flagging and doesn't determine infection; disagreement/uncertainty leaves the plant flagged and counted infected; spread is a predetermined pool with risk-based interval; no camera frame, localization, obstacle avoidance, ROS 2, or hardware. **Confirmed defects:** (1) **all 12 JPGs absent** — capture decode/model run fails as committed, contradicting README/IEEE claims (*High*); (2) code never reads `manifest.json` — labels/paths duplicated hardcoded, drift-prone; (3) capture skips the green gate; (4) repeated "Save to Reports" queues duplicates; (5) accepted scout test detections enter real scan history, outbreak-risk points, and automation reports — **simulation data polluting farmer data**; (6) `sendAutomation()` writes `scoutAlertPrefill` to `localStorage` that `AutomationCentre.js` never reads — the handoff does nothing; (7) detection report action ignores KB treatment for detected labels.

**Automation/risk:** What exists — live/cached Open-Meteo weather with stale labelling; transparent risk formula (weather 60: humidity 25, rain/wetness 20, temperature 15; history 40: diseased ratio 25, recent detections 15) with `partial` flagging; manual webhook dispatch with SSRF checks/HMAC/idempotency/retry; Resend email if configured else honest 501, plus download/mailto; WhatsApp `wa.me` share honestly labelled not auto-send; report from latest queued scan + weather + risk. Limitations: **no automatic trigger** on scan completion, schedule, background job, subscription, retry queue, delivery persistence, or multi-user routing — dispatch is manual; "AI email automation pipeline" is deterministic templating/rule triage, not AI; triage marks diseased scan URGENT when risk is *unknown* as well as ≥50, unexplained; **simulated-alert rule bug** — UI says fungal disease + humidity >75%, code sets `fired = humidity > 75` only, firing with no/healthy/bacterial/viral scan or demo weather; risk score is an unvalidated heuristic, not epidemiologically calibrated by disease/crop/region/season; partial scores aren't renormalized (missing weather caps at 40, missing history at 60, bands can understate); diseased ratio is unstable at small n (one diseased scan = full 25 ratio points); history is device-local and can include scout captures, not field prevalence; webhook URL/secret/email/phone persist in plaintext `localStorage`; automation report uses latest queued scan only (no KB treatment, top-5, OOD status, image, field identity, or expert-review state).

**Feedback (`DiagnosisFeedback.js`):** Yes/No verdict in `localStorage` only; no correct-label capture, photo linkage, upload, expert queue, aggregation, monitoring, or retraining pipeline; feedback ID (filename+label) can collide across photos/users. Honestly labelled device-only preview, but it currently improves nothing.


---

## 11. UI/UX audit (brutally honest)

**Visual identity:** The intended direction is credible premium agritech: dark green (`--bg:#0b100d` after the mature layer), off-white text, sage/lime accent, serif display headlines (Palatino/Georgia system stack), mono technical labels, hairline borders, 14px radii. **It is not consistently applied.** Later layers reintroduce neon `#a3e635`, cyan `#22d3ee`, sky, amber, glow shadows, animated gradient headline text, 3D card hover, mouse glow, spinning dashed cursor ring, leaf-sparkle trail, and an amber drive pad. Hardcoded neon values bypass mature tokens in `globals.css`, scene HUD classes, `PremiumCursor.js`, `TreatmentPanel.js`, and assistant inline styles. The 3D scene (bright lime/cyan on near-black) belongs to the neon system; page chrome belongs to the editorial system. **That tension is the main thing making the product feel unfinished rather than premium.**

**Typography:** Inter is named but never loaded, so the intended typeface is not shipped; serif/mono are system stacks, so headline character varies by OS. Type scale is otherwise reasonable (H1 `clamp(42px,5.2vw,68px)`, section H2 to 54px, body 15–17px), but the 12–13.5px label layer (eyebrows, chips, badges, tags, telemetry, table headers, meta) is overused, creating a busy "technical" texture. `font-weight:850/900` synthesizes/clamps inconsistently without a variable font. Uppercase letter-spaced labels reduce readability for low-literacy users — a real concern for the stated audience; primary navigation and most dashboard/automation UI remain English-only despite Roman Urdu elsewhere.

**Colour/contrast:** Main text on background is strong. Risk areas needing measurement: `--muted-2:#77847a` small text, muted text on translucent panels over gradients, amber/red status on dark, chip/telemetry text over the 3D scene. Status is often colour + text (good), but minimap, severity dots, charts, and the confusion matrix lean heavily on colour; matrix exact values are hover-title-only (not keyboard accessible), 9px type, horizontal scroll on mobile, no sticky headers.

**Layout/spacing/hierarchy:** Consistent 1180px wrap and generous section padding, grids collapse 3→2→1, but spacing is frequently inline rather than tokenised; `.page` top padding plus fixed nav creates a large dead band on utility pages; dashboard/reports/AI Lab are monotonous single-column stacks of full-width cards with no sidebar, sticky summary, or density variation; footer is two lines with no links/contact/privacy/navigation, stranding users. **Everything is a bordered translucent rounded rectangle** — stats, features, panels, report cards, telemetry, chips, banners — so hierarchy comes from size/text rather than surface variety, and hover lift + spotlight glow on non-clickable cards implies interactivity that doesn't exist. Almost no photography/illustration outside the 3D scene and uploaded leaf; the product feels abstract. No `next/image`; preview/capture use raw `<img>` without dimensions (layout-shift risk).

**Navigation/flows:** Nav is a glass pill with active states and mobile menu (good), but crowded at 921–1180px (brand + 5 links + auth + CTA), brand truncates on mobile, mobile menu lacks Esc/focus handling. Scan is not dominant enough for a farmer-first product; automation console vocabulary leaks into the farmer dashboard; AI Lab is an academic paper as stacked cards with a light-pastel architecture diagram (`#eef4ee`, white boxes) clashing with the dark theme like a pasted slide.

**Forms/inputs:** Auth form is honest and bilingual but has no recovery journeys and incomplete tab ARIA. AccountPanel crop is free text (unused `ui/select.jsx` would fit), field location isn't connected to weather location, deletion has no confirm/undo, one shared error state serves form and list. Automation inputs duplicate `ui/input.jsx` styling inline. Webhook secret/email/phone persist in `localStorage` (disclosed for secret; still a shared-device risk).

**Loading/error/empty states:** Error honesty is a strength; loading design is inconsistent; empty states are deliberately hidden behind Demo Mode (helps demos, risks confusing real farmers about whether data is theirs).

| Area | Loading | Error | Empty |
|---|---|---|---|
| Home | SVG scene fallback (good) | GSAP failure → invisible-reveal risk | N/A |
| Scan | Text badge only; no model progress/cancel | Excellent blocked/rejected/unavailable/error + retry; silent invalid file (defect) | Explanatory idle card (good) |
| Scout | No dynamic-import fallback (defect); in-scene chip | WebGL fallback card (good); capture error in card | Detection-log empty text (good) |
| Reports | None (`ready` unused) | Cloud failure inline | Masked by Demo Mode; filter empty exists |
| Dashboard | Weather skeleton (good); history/account text only | Cloud/sync/fields errors shown | Masked by Demo Mode; live empty copy exists |
| Auth | "Checking account…" text; Suspense fallback | Bilingual alerts (good); no recovery | Signed-out form |
| AI Lab | None needed (static, client-rendered) | N/A | N/A |
| Assistants | Typing dots / "Thinking…" | Offline KB fallback (good); voice errors silent | Greeting + chips (good) |
| Automation | Weather skeleton | Dispatch log, honest not-delivered states (excellent) | No-scan guidance per channel (good) |

**Responsive:** Breakpoints at 1080/920/760/560px; grids collapse; FABs shrink; tables scroll; print stylesheet unusually thorough. Weaknesses: tablet gap (`.grid3` jumps 3→1 at 920px; dashboard KPIs become a long stack); mobile hero is copy + CTAs + links + metric + scroll cue + 500px scene + flow — very long before proof/product; fixed scene heights (500/560px) with absolutely positioned HUD/telemetry/capture/drive-pad overlap risk at small widths (capture and drive pad both anchor near `bottom:150px` on mobile); AI Lab/report tables scroll without sticky headers or affordance; FABs/panels can cover primary actions and footer has no compensation padding.

**Accessibility:** Strengths — global `:focus-visible`, many `aria-label/pressed/current/live`, progress values exposed, tabs primitive wired, reduced-motion CSS/JS, decorative icons hidden, mostly explicit form labels, chart `role="img"` summaries. Defects/risks — heading order H1→H3 with `CardTitle` as `div`, `AlertTitle` as `h5`, TreatmentPanel `h4` (poor screen-reader outline); scan drop-zone, auth tabs, assistant dialogs, nav menu issues (§8); touch targets below comfortable size (nav links, hero links, chips, lang toggles, suggestion chips, scout controls `min-height:36px`, view-switcher); colour-only encoding (minimap, severity mitigated by text, charts, matrix); canvas scene has no text alternative or keyboard-operable orbit equivalent, minimap is a `div` with `aria-label` but no role and 60 colour-only cells, telemetry changes unannounced; drive-pad buttons are pointer-hold only; small muted/mono contrast risk; no skip-to-content link; `lang="en"` despite substantial Roman Urdu; service-worker registration failures silent with no offline/update UI.

**What makes it look outdated/generic/unfinished:** split editorial-vs-neon identity; glowing dot instead of a brand/wordmark; generic descriptive name; abstract CSS/SVG/3D-only visuals with no real crop photography; everything-is-a-glass-card monotony; marquee + mouse glow + sparkle cursor demo effects; dense small-label texture; repeated accuracy claims and caveats; developer vocabulary in farmer surfaces; two-line footer; pasted-slide diagram in AI Lab; inconsistent segmented controls, badges, buttons, and page anatomy (demo toggle placement). None of these require new features to fix — they require restraint, one token system, loaded typography, and hierarchy.

---

## 12. Performance audit

*Static findings; magnitudes need runtime/bundle measurement in a later phase.*

- **Landing-page burden:** Three.js hero scene loads immediately (antialias, 1024 shadow map, physical glass, two point lights, ~240 per-frame plant matrix updates, HUD `setState` ~4×/s) plus GSAP (statically imported by home), premium cursor, and mouse glow — competing with LCP on low-end field devices. No hero low-quality option. Pixel-ratio cap is 1.25 in code (comment claims 1.75 — stale). Scene rendering pauses off-screen/hidden and disposes geometry/materials (good), but **paused state still renders every frame**.
- **Inference payload:** model documented 2.95 MB + generated ORT WASM ~15 MB must download and cache before offline diagnosis works ("offline-capable" is true only after first load caches ~18 MB). No download progress UI on first scan. Single-threaded WASM avoids COOP/COEP but limits inference speed; server cold start pays WASM + model load with no `maxDuration`.
- **Client rendering:** all pages client components; AI Lab confusion matrix (1,444 cells) and dense tables; dashboard recent activity renders entire history uncapped; reports render cards + comparison + register simultaneously.
- **Assets:** no image assets besides `icon.svg` (and missing scout JPGs) — helps performance, explains generic look. No `next/image`, no image optimization pipeline; raw `<img>` previews without dimensions.
- **CSS/JS dead weight:** unused UI primitives + CSS, legacy selectors, Lenis dependency, duplicated helpers/copy. `globals.css` append-only layering means deleting safely requires a full selector-usage pass.
- **Service worker:** model/WASM cache-first (good); network-first handler caches every successful GET with no size bound or exclusion (see §13); shell precache is atomic (`cache.addAll` — one failed route fails install; `/ai-lab` missing from shell); manual `CACHE` version bump required or returning users keep a stale model.
- **No cache headers** for model/WASM/`sw.js` in `next.config.mjs`; no COOP/COEP decision documented for threaded WASM (silently single-thread fallback).

---

## 13. Security audit

**Confirmed High:**
1. Unauthenticated arbitrary email relay once Resend is configured (`src/app/api/automation/email/route.js`) — phishing/spam from the verified domain, quota/reputation burn; only per-instance IP rate limiting.
2. Unauthenticated, unrate-limited open webhook/egress proxy (`src/app/api/automation/webhook/route.js`) — 2× retry amplification, response-preview oracle, any public port.

**Confirmed Medium (unless noted):**
3. Service worker caches authenticated/API/cross-origin GET responses (`public/sw.js`) — Cache Storage keys on URL, not auth headers; on a shared device one user's Supabase/API response can be served to the next user/offline session. *Medium–High privacy.*
4. Rate limiting per-instance, cold-start-reset, XFF-trusting (`src/lib/rateLimit.js`) — sole abuse control on chat/diagnose/email.
5. Diagnose upload buffered before 10 MB check; no sharp pixel limit; no inference timeout/concurrency cap (potential DoS/timeout).
6. Webhook SSRF residuals: fail-open DNS, rebinding TOCTOU, incomplete private-range list, any-port targets, plaintext secret header.
7. No security headers/CSP (`next.config.mjs`) combined with `localStorage` Supabase sessions.
8. Client-fabricated scan/diagnosis data accepted by DB; batch sync poisoned by one invalid row (`src/lib/scans.js` + schema).
9. Legacy device scans adopt into first signed-in account; signed-out queue visible on shared device; webhook secret plaintext in `localStorage`.
10. Unescaped filename/diagnosis HTML in downloadable field report (`src/app/reports/page.js`) — self-XSS via own filename, worse if reports are shared.
11. Server diagnose acceptance weaker than browser (no green/OOD gates).
12. Manual, non-migrated Supabase provisioning; `.env.example`/`.gitignore` unverified; diagnose function size/cold-start risk (potential).
13. Manifest lacks installable PNG/maskable icons (PWA quality).

**Confirmed Low:** config-presence disclosure on GET endpoints (including service-role existence); missing-file names in diagnose errors; chat body parsed without size cap; Groq output guardrails regex-only (potential bypass, safety domain); `http:` Supabase URL accepted; timeout-signal override bug; text-column length limits absent; `select("*")` + 200-row truncation; no delete sync; dead service-role admin client; subject CR/LF dependence on provider; UTF-16 size caps.

**Strengths to preserve:** RLS policy design with cross-table ownership checks; honest degradation everywhere (501/503/demo/stale/partial instead of fake success); KB-grounded chat with dosage refusal and LLM output filtering; webhook SSRF defences (HTTPS-only, redirect-manual, DNS checks, HMAC + idempotency); no hardcoded secrets; pinned `onnxruntime-web`; self-hosted WASM (no CDN); photos not uploaded to cloud storage by default; validated `next` redirect in auth (no open redirect).

*Note from docs:* the demo script mentions credentials being in a submission form — sharing credentials that way is itself a security smell the owner should remediate (rotate anything shared). No credential values were found in the repository files read.

---

## 14. SEO, accessibility, and deployment audit

**SEO/metadata:** Only metadata in the app is in `src/app/layout.js`: title, description, manifest, SVG icon, `viewport.themeColor` — present and sensible. Confirmed gaps: every page is a client component so **no per-route title/description** is possible as structured; no `metadataBase`, OpenGraph, Twitter card, canonical, keywords, `robots`, sitemap, JSON-LD, or OG share image; `<html lang="en">` only despite Roman Urdu content. Social sharing and indexing will be weak/generic — a premium-product blocker, trivial to fix with server-component page wrappers exporting `metadata`. Accessibility findings are detailed in §11.

**PWA:** Manifest has name/short_name "Crop Health", description, `start_url`, standalone display, theme `#0c1710`, but **only one SVG icon** (`sizes:any`, purpose any) — no PNG 192/512, maskable icon, `id`, `scope`, `lang`, categories, screenshots, or shortcuts: installability risk on Chromium/Android. Service worker issues in §12/§13.

**Deployment (Vercel):**
- No `vercel.json` needed — Next.js auto-detected; root directory must be repo root (docs' `app/` paths are stale). Build runs `prebuild → node scripts/copy-ort.mjs`, requiring `onnxruntime-web` installed and writing `public/ort/`; failed copy fails the build (good fail-fast). Any `onnxruntime-web` bump that renames dist files breaks the build; a build skipping lifecycle scripts ships without WASM and inference fails honestly via unavailable states. No checksum verification of copied binaries.
- **Pin Node ≥20.9** (sharp engine) in Vercel settings/`engines` — currently unspecified; an older/default Node could fail the build.
- **Function size/cold start:** `next.config.mjs` traces `./public/models/**/*` + `./public/ort/**/*` into `/api/diagnose`, with `onnxruntime-web`/`sharp` as `serverExternalPackages`: model (2.95 MB documented) + WASM (~15 MB) + sharp native payload in one function. Likely within Vercel limits but **must be verified on a real deploy**; on-device inference remains the primary path. No function region/duration/memory config.
- **Env vars:** `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` are build-time inlined (change requires redeploy; set Supabase Auth Site URL + redirect URLs to the new domain `/auth` plus localhost; apply `supabase/schema.sql` first). `GROQ_API_KEY` optional. `RESEND_API_KEY` + `EMAIL_FROM` optional, need verified sending domain. `SUPABASE_SERVICE_ROLE_KEY` leave unset. n8n/WhatsApp need no server env. App deploys and runs with zero env vars in demo/device mode.
- **Operational caveats:** Supabase free tier pauses after ~1 week inactivity (docs warn to wake before demos); SW `CACHE` must be bumped on model/runtime change; new domain invalidates old SW/manifest installs; add security/cache headers and a COOP/COEP decision in `next.config.mjs` during redesign.
- **Blockers before public relaunch:** verify scout-capture assets and `.env.example`; authenticate/constrain email + webhook dispatch before configuring Resend or promoting automation; reconcile doc drift before copying any numbers forward. None of the other findings block a Vercel deploy itself if Node ≥20.9 and env/redirects are set.

**Testing/CI:** Confirmed absent — no test files, no test script, no lint/typecheck/format tooling, zero devDependencies, no update automation evidence. The IEEE report claims the deployed app "passes live checks on all routes and APIs" with no test/CI artifacts in repo to support it. This is the largest quality-engineering gap for a production claim.

---

## 15. Documentation audit

Strength first: docs are unusually honest about limitations (field accuracy unclaimed, simulation labelled, no invented dosage, demo data labelled). But there is significant **drift between documents** — different phases were never reconciled:

- **Accuracy figures:** README/IEEE/known-limitations/demo script/`labels.json` use full-set **95.35% (10,439/10,948), macro F1 0.9441**; `docs/architecture-and-tech-stack.md` still headlines the older subset **95.37% (2,143/2,247), macro F1 0.9531** throughout, including exam mapping and old threshold statistics.
- **Scout capture contradiction:** README/IEEE/demo script claim the on-device model classifies captured scout leaves live; architecture doc's 2026-12-15 update and known-limitations #5 state the model does **not** run on simulated plants. Both cannot be current; combined with missing JPGs, the claim is unsubstantiated in this repo.
- **Supabase status contradiction:** architecture doc says auth/DB live-connected, verified 2026-12-15 (project `crop-health-ai-platform`, Mumbai `ap-south-1`); `docs/supabase-setup-guide.md` still says code-complete but not connected, demo mode until connected.
- **Stale paths:** `app/supabase/schema.sql`, `app/public/models/plant-disease.onnx`, `files/model-evaluation.md`, and a local `~/workspace/goals/.../ml` path — none match this repo layout.
- **Repo status:** architecture doc says private repo with a batch commit still to push before 19-12-2026; demo script says public repository with credentials in the submission form.
- **Overclaim risks:** "verified treatment guidance" (sources only inside `kb.js`, no citation doc or agronomist sign-off), "offline-capable" (only after ~18 MB first-load cache), "automation centre"/"ROS 2-style telemetry"/"expert review queue" are simulations/previews — mostly labelled in-app, but README's feature list reads more production-ready than the limitations doc supports; "shadcn/ui" (hand-rolled primitives); "AI email automation pipeline" (deterministic templating); KB "in English and Roman Urdu" (full guidance English, Urdu summary only).

---

## 16. Existing problems — consolidated register

### Critical / High (confirmed unless noted)
1. Unauthenticated arbitrary email relay when Resend configured — `src/app/api/automation/email/route.js`.
2. Unauthenticated, unrate-limited webhook/egress proxy — `src/app/api/automation/webhook/route.js`.
3. Scout capture assets missing (12 JPGs) — `public/scout-leaves/`, `src/components/GreenhouseScene.js`.
4. No field validation for a field-diagnosis product; staple crops unsupported — `docs/field-validation-guide.md`, `public/models/labels.json`.
5. OOD entropy/margin gate mathematically redundant at 0.7 — `src/lib/inference.js`, `src/app/scan/page.js`.
6. ML reproducibility absent (no training/eval code, artifacts, split IDs, checksum verification).
7. Server diagnose acceptance weaker than browser (no green/OOD gates) — `src/app/api/diagnose/route.js`.

### Medium
8. SW caches authenticated/API GETs — `public/sw.js` (Medium–High privacy).
9. Per-instance XFF-trusting rate limiting as sole abuse control — `src/lib/rateLimit.js`.
10. Diagnose buffering/pixel-limit/timeout gaps; webhook SSRF residuals (fail-open DNS, TOCTOU, ranges, ports, secret header).
11. No security headers/CSP + `localStorage` sessions — `next.config.mjs`, `src/lib/supabase/client.js`.
12. Client-fabricated DB truth; batch-sync poisoning; shared-device queue adoption — `supabase/schema.sql`, `src/lib/scans.js`.
13. Unescaped downloadable-report HTML — `src/app/reports/page.js`.
14. Test-set selection bias (threshold/quantization); closed-set single-output hosts; uncalibrated confidence.
15. KB "verified" overstatement, US-centric advice, Roman Urdu summary-only, substring retrieval risks — `src/lib/kb.js`.
16. LLM rephrase faithfulness/prompt-injection, no evaluation set — `src/app/api/chat/route.js`.
17. Voice `ur-PK` vs Roman Urdu mismatch, silent errors, warning truncation — `src/components/VoiceAssistant.js`.
18. Automation overclaim + humidity-only alert rule bug; unvalidated/partial risk score; scout data pollution, broken automation prefill, duplicate saves.
19. Design-system fragmentation, all-client pages/no metadata, hero performance burden — `src/app/globals.css`, `src/app/*/page.js`, `src/app/page.js`.
20. No tests/CI/lint/types; ageing Next/Three/GSAP; unpinned Node; manual non-migrated Supabase provisioning; doc drift; missing LICENSE; PWA installability.

### Low
21. Config-presence disclosure; chat body-size cap; `http:` Supabase URL; dead service-role client; dead Lenis/unused primitives/CSS; progress bar home-only; stale comments; footer without navigation; brand inconsistency; Inter named but not loaded; touch-target/contrast risks (need device verification); feedback loop local-only and collision-prone; duplicated assistant logic and unsynced language state; label-as-ID brittleness.

**Confirmed vs potential:** Items above are confirmed from source unless marked potential/risk/needs-verification in their sections. Runtime magnitudes (bundle size, LCP, cold start, function size, contrast ratios, live Supabase/Vercel state, ONNX binary internals) were not measured in this static phase and must be verified before being claimed either way.


---

## 17. Recommended improvements (prioritised)

**P0 — before any public/premium relaunch or configuring Resend:**
1. Authenticate and constrain automation dispatch: require sign-in (or signed server-side job) for email/webhook routes; server-templated email content (no arbitrary HTML/recipient from anonymous callers); per-user quotas; durable rate limiting (e.g. Upstash/Vercel KV) keyed on verified identity + IP; add rate limiting to webhook and account/status; fail-closed DNS, port allowlist (443), complete private-range checks, drop plaintext secret header (HMAC only).
2. Fix service worker: never cache `/api/*`, authenticated, or cross-origin responses; bound cache size; per-asset shell precache (not atomic `addAll`); include `/ai-lab`; version model/WASM by content hash, not manual constant.
3. Restore or remove scout capture: commit the 12 leaf images (with licence/provenance) and read `manifest.json` as the single source of truth, or remove the live-capture claim everywhere. Separate simulation/demo records from real farmer history/risk/automation; consume or delete the automation prefill; dedupe saves.
4. Align acceptance logic browser/server (same green/OOD/confidence gates); replace or recalibrate the dead entropy/margin gate with a measured OOD method; calibrate confidence; add sharp `limitInputPixels`, `Content-Length` pre-check, inference timeout/concurrency cap, `maxDuration`.
5. Add security headers/CSP, cache headers, explicit CORS policy; stop disclosing config presence (especially service-role existence).

**P1 — production readiness:**
6. Restore ML reproducibility: commit training/evaluation code (or a linked, versioned `ml/` package), dataset revision/hash, split IDs, seeds, environment lock, raw predictions, model checksum manifest; re-select threshold/quantization on validation, report untouched test once.
7. Field validation pilot (50–100 labelled Pakistani field photos per existing guide), publish measured field accuracy, then fine-tune/add wheat, rice, cotton, sugarcane; address single-output hosts explicitly in UX copy.
8. Knowledge base: claim-level citations with review dates, agronomist sign-off, Pakistan-specific guidance, full Roman Urdu structured guidance with language toggle, stable class IDs, retrieval evaluation (including negation/aliases) and chat/voice/LLM faithfulness + adversarial evaluation; fix voice language pipeline (Roman Urdu recognition/TTS strategy) and surface recognition errors; never truncate warnings.
9. Data integrity: server-verified scan records or provenance flags distinguishing client-claimed vs server-verified diagnoses; per-row sync isolation with clamping/validation; delete/tombstone sync; pagination; text length limits; versioned Supabase migrations + auth config as code; account recovery (forgot password, resend confirmation).
10. Quality engineering: test suite (unit for kb/risk/rateLimit/inference gating, API contract tests, Playwright journeys), CI, lint/format/type checking (or JSDoc types), dependency updates (Next/Three/GSAP), remove Lenis or use it, pin Node `engines`, add LICENSE, verify `.env.example`/`.gitignore`, rotate any credentials shared via submission form.

**P2 — premium experience (Phase 2 redesign inputs, §18):** one design-token system, loaded typography, farmer-first hierarchy, performance budgets, SEO/metadata, PWA installability, accessibility remediation, real photography, brand identity.

---

## 18. Proposed redesign direction

**Preserve (do not redesign away):** rejection-instead-of-guessing, no invented dosage, KB-first chat with LLM rephrase-only, demo/live labelling, provenance and formula transparency, AI Lab model transparency, offline-first diagnosis, photos-on-device by default, honest integration states, RLS data model.

**Rebuild the presentation layer around it:**

- **Brand:** Decide the product name (LeafSense vs descriptive title), wordmark/logo, favicon/app icons (PNG 192/512 + maskable), OG image. One name everywhere: repo, package, nav, title, manifest, docs.
- **Design system:** One token set (colour, type, spacing, radius, shadow, motion), one button/card/badge/input/segmented-control vocabulary; delete legacy CSS eras and unused primitives; eliminate inline-style sprawl; choose *either* editorial agritech (serif display, sage, hairlines, restraint) *or* neon HUD — recommendation: editorial agritech for farmer surfaces, with the scout scene restyled to match rather than glowing cyan/lime gaming HUD.
- **Typography:** Actually load fonts (`next/font`): a characterful display face + highly legible sans with Roman Urdu-friendly rendering; reduce small-label texture; larger touch targets and body text for low-literacy field use; full bilingual navigation/dashboard, not just summaries.
- **Hierarchy:** Scan as the dominant farmer action (camera-first capture with framing overlay, crop guidance, model-download progress); separate farmer dashboard from developer automation console (settings/advanced); shorten home (claim → proof → scan CTA; scene as progressive enhancement with poster/static fallback and quality scaling, not immediate Three.js on low-end devices); give AI Lab proper data-viz treatment (sticky headers, keyboard-accessible matrix, dark-theme diagram).
- **Motion:** Remove or strictly opt-in custom cursor, mouse glow, marquee, sparkle trail; keep purposeful micro-interactions; respect reduced motion everywhere; fix reveal-failure invisibility.
- **Architecture for premium feel:** Server-component page shells with per-route metadata/OG/canonical, `loading.js`/`error.js`/`not-found.js`, skeletons, skip link, correct heading hierarchy, dialog focus management, complete auth recovery, footer with navigation/trust/privacy links, real crop photography/illustration.
- **Performance budgets:** LCP/INP budgets on low-end Android, bundle budgets per route, lazy scene/GSAP, image optimization (`next/image`), cache headers, SW correctness (§17) before claiming offline/PWA.
- **Trust surfaces:** Field-accuracy results when measured, KB citations/review dates visible, privacy disclosure for Groq/Open-Meteo at point of use, expert-review loop backed by the database instead of local preview.

---

## 19. Deployment requirements (checklist for Vercel relaunch)

- [ ] Vercel project root = repository root; framework Next.js auto-detected; no `vercel.json` required (add one only for function region/duration/memory if needed).
- [ ] Node.js ≥20.9 pinned (Vercel settings and/or `engines` in `package.json`) for sharp.
- [ ] Build must run lifecycle scripts so `prebuild` copies ORT WASM to `public/ort/`; verify `/ort/ort-wasm-simd-threaded.{mjs,wasm}` and `/models/plant-disease.onnx` + `labels.json` are served, and `/api/diagnose` function bundle size/cold start are within limits on a real deploy.
- [ ] Supabase: apply `supabase/schema.sql` (or migrations once adopted); set Auth Site URL + redirect URLs for the production domain (`/auth`) and localhost; confirm RLS enabled on all five tables; wake free-tier project before demos.
- [ ] Env vars in Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (redeploy after changes — build-time inlined); optional `GROQ_API_KEY`; optional `RESEND_API_KEY` + `EMAIL_FROM` with verified sending domain **only after P0 email-route hardening**; do **not** set `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] Security/cache headers + CSP in `next.config.mjs`; COOP/COEP decision documented; SW cache version bumped (or content-hashed) so returning users get the new model/runtime; manifest icons completed for installability.
- [ ] Scout leaf assets restored or capture claim removed; `.env.example`/`.gitignore` verified; doc numbers reconciled (95.35% full-set as the single headline, with caveats).
- [ ] Smoke verification on the deployed URL: all routes, scan accept/reject/blocked/unavailable, server verification, chat KB + Groq fallback, auth sign-up/confirmation/sign-in/recovery, offline queue sync, weather/risk, webhook/email honest states, scout scene + capture, reports print/download, PWA install/offline. (Not performed in this static Phase 1 audit.)

---

## 20. Phase 1 completion statement

The repository has been inventoried directory by directory and audited from source across product, frontend, backend, AI/ML, database/API, UI/UX, performance, security, SEO/accessibility, documentation, and deployment. The existing product, its architecture, its workflows, its strengths (honesty architecture, RLS design, offline inference, KB safety), and its weaknesses (unauthenticated automation abuse surfaces, missing scout assets, no field validation, dead OOD gate, absent ML reproducibility and tests, fragmented design system, doc drift) are documented above with file-path evidence and confirmed-vs-potential distinctions.

**No files in the repository were modified and no redesign was started, per the Phase 1 requirement.** Runtime verification (build, bundle/LCP measurement, live Vercel/Supabase checks, ONNX binary inspection) remains for the next phase, together with the P0 fixes in §17, before premium redesign and redeployment.
