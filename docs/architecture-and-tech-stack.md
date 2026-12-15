# Intelligent Crop Health and Robotic Scouting Platform
## High-Level Architecture and Tech Stack

**Live preview:** https://crop-health-preview-rehmanchaudhary.vercel.app/

---

## 1. Project Overview

Farmers often discover crop disease only after visible damage has already spread, agricultural experts are not available in every village, and internet connectivity in the field is unreliable. This platform addresses that problem as a complete AI product, not only a model:

1. The farmer photographs a leaf.
2. A trained vision model identifies the crop–disease class, on the device and offline if needed.
3. A verified treatment knowledge base explains symptoms, causes, prevention and cultural controls in English and Roman Urdu.
4. Live weather and recent scan history produce a transparent outbreak-risk score.
5. Reports and alerts are shared through automation channels (n8n, email, WhatsApp).
6. A simulated 3D greenhouse robotic scout (ground rover + drone) demonstrates the autonomous scouting layer by patrolling plant rows and mapping infected plants.

The system is designed for field use: the core diagnosis works without internet, low-confidence photos are rejected instead of guessed, and every accuracy figure shown is measured, with its caveats stated.

---

## 2. High-Level Architecture

```mermaid
flowchart TB
    subgraph USER["USER & INPUT"]
        Farmer["Farmer<br/>phone or laptop browser"]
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
        Auth["Authentication — sign in / sign up<br/>Supabase Auth — CODE COMPLETE,<br/>activates when keys connected"]
        DB["PostgreSQL database<br/>profiles, fields, scans, treatments, alerts<br/>Supabase Postgres + RLS — CODE COMPLETE"]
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
    class Auth,DB planned;
```

**Legend:** solid arrows = primary data flow; dashed arrows = internal / API calls. Dashed-border boxes (authentication, PostgreSQL database) are **code complete but not yet connected**: the sign-in/sign-up UI, Supabase clients, PostgreSQL schema with Row Level Security and offline-queue sync are built and verified in demo mode; they activate when Supabase project keys are added to Vercel (see `docs/supabase-setup-guide.md`). Until then the live site honestly shows demo mode and scans stay on-device.

### Layer summary

| Layer | Responsibility |
|---|---|
| User & Input | Leaf photo, chatbot text, and voice input from the farmer's browser |
| AI Core | Photo quality gate, the trained disease model, confidence decision, treatment knowledge base, outbreak-risk scoring |
| Backend Infrastructure | Node.js API routes on Vercel: server-side diagnosis, chat, automation dispatch, weather integration |
| Data Layer | On-device offline queue and model cache; Supabase Auth + PostgreSQL (profiles, fields, scans, treatments, alerts, RLS) code complete — activates when Supabase keys are connected, demo mode until then |
| Automation & Outputs | Reports, dashboard, n8n/email/WhatsApp alerts, and the 3D robotic scout simulation |

---

## 3. Tech Stack

| Layer | Technology | Reason for choice |
|---|---|---|
| Frontend framework | React 19 with Next.js 15 (App Router) | One codebase for frontend and backend; server rendering, routing and API routes together; deploys natively on Vercel |
| UI components | shadcn/ui-style component library (button, card, dialog, tabs, accordion, etc.) | Professional, accessible, consistent components that can be themed to the product design |
| Animation | GSAP + Lenis smooth scrolling, mouse-glow and premium cursor effects | High-end interactive presentation for the live demonstration |
| 3D simulation | Three.js | Browser-based 3D greenhouse with rover, drone, camera switching and infection minimap; no hardware required |
| Backend | Node.js API routes (`/api/diagnose`, `/api/chat`, `/api/automation/*`) | the same language across frontend and backend; serverless on Vercel |
| AI model | MobileNetV2 (ImageNet-pretrained, frozen) + MLP-256 classification head | Small, fast, proven lightweight backbone; trains on CPU and runs on a small laptop or phone browser |
| Model format / runtime | ONNX, static-int8 quantized, 2,951,680 bytes; ONNX Runtime Web 1.31.1 (WASM) | The identical model file runs in the browser (offline) and on the server (verification); int8 keeps it small enough to cache on-device |
| Dataset | PlantVillage (CC0-1.0), 54,304 labelled images, 38 crop–disease classes, 14 species | Standard public benchmark for leaf-disease classification; open licence |
| Measured performance | 95.37% accuracy = 2,143 of 2,247 held-out test images correctly identified; macro F1 0.9531 | Test images were never used in training; the figure is measured, not claimed. PlantVillage uses controlled lab photos, so field accuracy will be lower — stated on the site |
| Treatment intelligence | Verified knowledge base for all 38 classes (extension/university sources); optional Groq LLM (`openai/gpt-oss-20b`) only rephrases knowledge-base answers | A generic LLM must never invent a diagnosis or chemical dosage; the knowledge base is the single source of truth |
| Weather data | Open-Meteo API | Free, no API key, live current conditions and 7-day forecast for outbreak-risk scoring |
| Automation | n8n webhook dispatch (signed, SSRF-guarded), email report (download/mailto today, Resend sending when configured), WhatsApp share link | Alerts reach the farmer on channels already in use; each channel degrades honestly when not yet connected |
| Voice | Web Speech API (en-US / ur-PK recognition and speech synthesis) | No key or cost; spoken questions and answers for low-literacy users, with typed fallback |
| Offline | Service worker caching the app shell, model, labels and WASM runtime; localStorage scan queue | Diagnosis continues without internet, which is the field reality |
| Hosting | Vercel (production) | global CDN, serverless Node.js, one live link for demonstration |
| Authentication — **code complete, keys pending** | Supabase Auth (email/password) via `@supabase/supabase-js` | Managed sign-in/sign-up that pairs directly with the database and row-level security; built with honest demo mode when keys are absent (no fake session), activates by adding two env vars in Vercel and redeploying |
| Database — **code complete, keys pending** | PostgreSQL via Supabase (`supabase/schema.sql`) | Relational data (profiles, fields, scans, scan_treatments, alerts) needs joins and integrity; PostgreSQL is the appropriate choice. Schema is idempotent, every table has RLS with per-user policies, and the offline scan queue syncs idempotently on sign-in/reconnect |

---

## 4. Data Flow Walkthrough

1. **Input:** The farmer uploads or photographs a leaf on the Scan page.
2. **Quality gate:** The browser checks leaf coverage in the photo. A photo with too little leaf is rejected with retake guidance before any inference.
3. **On-device inference:** The ONNX model runs in the browser (WASM), producing probabilities for the 38 classes, a top-5 candidate list, and a discolouration-based severity signal. This works fully offline after first load.
4. **Confidence decision:** If the top probability is below 0.7, the system refuses to diagnose and asks for a better photo. At this threshold, 95.2% of test scans are kept, accuracy on kept scans is 97.34%, and 47 of the model's 104 test errors are rejected instead of shown.
5. **Treatment:** An accepted diagnosis is matched to the verified knowledge base: symptoms, causes, prevention and cultural controls in English and Roman Urdu. No chemical dosage is ever generated; the user is directed to the registered product label and a local agriculture expert.
6. **Online verification (optional):** When internet is available, the same photo can be sent to `POST /api/diagnose`, where the identical model runs server-side; agreement or disagreement is shown honestly.
7. **Record and report:** The scan is stored in the on-device queue, appears in Reports and the Dashboard, and feeds the outbreak-risk score. When Supabase is connected and the farmer is signed in, the queue syncs to their PostgreSQL history (on save, on sign-in and on reconnect) and dashboard/reports merge account + device history deduped; failures stay honestly labelled queued/failed on the device. In demo mode this step is device-only, as labelled on the site.
8. **Outbreak risk:** Live Open-Meteo weather contributes up to 60 points (humidity, rain, leaf-wetness proxy, temperature band) and recent scan history up to 40 points. The formula and breakdown are displayed; the score is labelled indicative, not a forecast guarantee.
9. **Automation:** A scan report can be dispatched to an n8n webhook (signed request, real upstream status reported), downloaded or emailed, or shared on WhatsApp. The system never claims a message was sent when it was not.
10. **Chatbot and voice:** Text questions go to `/api/chat`, which retrieves knowledge-base answers in English or Roman Urdu and knows the latest scan. The separate voice assistant speaks questions and answers using the Web Speech API. Neither diagnoses from text or voice.

### Honesty rules applied throughout

- No invented chemical dosage, anywhere.
- Low-confidence photos are rejected, never guessed.
- The 95.37% figure is a controlled lab-photo benchmark; field accuracy will be lower. This caveat is shown wherever the number appears.
- Severity is a discolouration signal, not a measured disease severity.
- The robotic scout is labelled a simulation; no hardware is implied.
- Auth/database are code complete but not connected: marked "activates when Supabase keys connected" everywhere, with demo-mode notices on the live site — never presented as live, and no login/session/user is ever faked.

---
