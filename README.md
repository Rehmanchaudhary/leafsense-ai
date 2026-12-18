 
<div align="center">

# 🌿 LeafSense AI

### Intelligent Crop Health & Robotic Scouting Platform

**Grow Smarter. Diagnose Better.**

An intelligent agricultural platform combining on-device computer vision, confidence-verified crop disease detection, explainable treatment guidance, real-time weather intelligence, and autonomous robotic scouting simulation.

[![Live Application](https://img.shields.io/badge/LIVE%20APPLICATION-Visit%20LeafSense-16834A?style=for-the-badge&logo=vercel&logoColor=white)](https://getleafsense.vercel.app/)
[![GitHub Repository](https://img.shields.io/badge/GITHUB-Source%20Code-111827?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Rehmanchaudhary/leafsense-ai)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react)](https://react.dev/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=for-the-badge&logo=vercel)](https://vercel.com/)

<br/>

**[Explore the Application](https://getleafsense.vercel.app/) · [Try Leaf Scanner](https://getleafsense.vercel.app/scan) · [Explore AI Lab](https://getleafsense.vercel.app/ai-lab) · [Explore Robotic Scout](https://getleafsense.vercel.app/scout)**

<br/>

*Bringing intelligent crop-health monitoring closer to the field.*

</div>

---

## Overview

LeafSense AI is a full-stack intelligent agricultural technology platform designed to help farmers identify crop diseases, understand plant health, and make more informed field-management decisions.

At its core is a custom-trained computer vision model that analyses leaf photographs directly in the browser. Unlike systems that always return a prediction, LeafSense incorporates confidence-based rejection, preventing uncertain predictions from being presented as confirmed diagnoses.

The platform extends beyond disease classification through a verified treatment knowledge base, bilingual AI assistance, weather-driven outbreak-risk analysis, agricultural reporting, and a simulated autonomous drone-and-rover scouting environment.

**The objective is simple: make agricultural intelligence accessible, transparent, and usable even when internet connectivity is unreliable.**

## Platform at a glance

| Capability | Implementation |
|---|---|
| Disease recognition | Custom MobileNetV2 + MLP |
| Supported classes | 38 crop-disease classes |
| Supported species | 14 plant species |
| Model execution | Browser-based ONNX inference |
| Offline diagnosis | Yes, after model and application assets are cached |
| Confidence threshold | 0.70 |
| Treatment intelligence | Verified knowledge base |
| Languages | English and Roman Urdu |
| AI assistance | Knowledge-grounded chatbot and voice assistant |
| Weather intelligence | Open-Meteo |
| Robotic scouting | Three.js drone and rover simulation |
| Account management | Supabase Authentication |
| Database | PostgreSQL with Row Level Security |
| Deployment | Vercel |

---

## Measured AI performance

<div align="center">

# 95.35%

**Reported held-out PlantVillage test accuracy**

</div>

| Metric | Reported result |
|---|---:|
| Test images | 10,948 |
| Correctly classified images | 10,439 |
| Accuracy | 95.35% |
| Macro F1-score | 0.9441 |
| Top-5 accuracy | 99.85% |
| Wilson 95% confidence interval | 94.94–95.73% |
| Confidence acceptance threshold | 0.70 |
| Non-leaf rejection | 95.0% on 500 CIFAR-10 object images |

**Important research note:** These results are based on controlled PlantVillage imagery. They should not be interpreted as guaranteed real-world field accuracy. Validation using diverse field photographs and different environmental conditions remains necessary.

The system is designed to reject uncertain predictions rather than force a classification.

## Core capabilities

### 01. Intelligent Leaf Disease Detection

A custom-trained computer vision pipeline analyses leaf photographs using a lightweight quantized ONNX model.

- Upload or capture a leaf photograph.
- Perform image-quality and leaf-coverage checks.
- Execute inference directly in the browser.
- Generate the most likely disease classification.
- Display confidence and alternative predictions.
- Reject low-confidence results with retake guidance.
- Optionally verify a photograph through the backend model endpoint.

The browser-based inference pipeline is designed to continue working offline after the required assets have been cached.

### 02. Confidence-Gated AI

LeafSense uses a confidence threshold of 0.70.

Predictions below the configured threshold are rejected rather than displayed as confirmed diagnoses.

This provides a more responsible approach to agricultural AI by acknowledging uncertainty instead of presenting every model output as reliable.

### 03. Verified Treatment Intelligence

A structured agricultural knowledge base provides information for supported disease classes.

Treatment guidance includes:

- Disease identification.
- Symptoms and visible characteristics.
- Possible causes.
- Preventive measures.
- Cultural and agricultural controls.
- English and Roman Urdu explanations.

Chemical dosages are never invented by an LLM. Farmers are directed to registered product labels and qualified local agricultural experts.

### 04. AI Lab & Model Transparency

A dedicated AI research environment provides access to model evaluation and performance information.

Features include:

- Model documentation and model card.
- Per-class precision, recall, and F1-score.
- Full 38 × 38 confusion matrix.
- Interactive confidence-threshold exploration.
- Coverage versus accuracy trade-off.
- Non-leaf image rejection evaluation.
- Model architecture visualization.
- Downloadable model documentation.
- Research limitations and evaluation methodology.

### 05. Agricultural AI Assistant

LeafSense includes a knowledge-grounded chatbot and a separate voice assistant.

- English and Roman Urdu interaction.
- Agricultural questions and answers.
- Speech recognition and speech synthesis.
- Verified knowledge-base retrieval.
- Optional LLM-based answer rephrasing.
- Text-based fallback when voice functionality is unavailable.

The language model is not responsible for generating disease diagnoses or independently inventing treatment recommendations.

### 06. Weather & Outbreak-Risk Intelligence

Live weather information is integrated through Open-Meteo.

The platform calculates a transparent outbreak-risk score using:

| Input | Contribution |
|---|---:|
| Weather conditions | 60 points |
| Recent scan history | 40 points |
| Total | 100 points |

The scoring methodology is exposed to users rather than presenting an unexplained AI-generated risk number.

### 07. Robotic Greenhouse Scout

A browser-based 3D greenhouse environment demonstrates coordinated agricultural scouting using a drone and ground rover.

Built with Three.js, the simulation includes:

- 3D greenhouse visualization.
- Drone-based aerial surveying.
- Ground rover inspection.
- Autonomous and manual rover controls.
- WASD and button-based movement.
- Shared infection mapping.
- Detection logs.
- Live simulation telemetry.
- Plant inspection and disease classification.
- Survey, Inspect, Return, Charge and Resume state machine.
- ROS 2-style simulated telemetry.

**Simulation disclosure:** The robotic environment is a software simulation. No physical drone, rover, or ROS-connected hardware is currently represented as operational.

### 08. Farmer Dashboard & Reporting

A dedicated farmer environment brings crop-health information together.

- Scan history and diagnosis summaries.
- Field management.
- Account-specific scan synchronization.
- Offline scan queue.
- Weather and outbreak-risk information.
- Diagnosis reports.
- Scan comparisons.
- Expert-review queue preview.
- Downloadable field reports.
- Clearly labelled demonstration data.

### 09. Automation & Notifications

The automation centre provides an extensible agricultural notification workflow.

**Workflow:**

`Scan → Triage → Alert Draft → Routing → Notification`

Integrations include:

- n8n webhook dispatch.
- Email reporting.
- WhatsApp sharing.
- Idempotent webhook handling.
- SSRF protection.

Automated email and notification delivery depends on the relevant external provider credentials being configured.

### 10. Secure Authentication & Database

The platform uses Supabase Authentication and PostgreSQL.

Database capabilities include:

- Email and password authentication.
- User profiles.
- Field records.
- Scan history.
- Treatment records.
- Alerts.
- Row Level Security.
- Offline-to-online scan synchronization.

Each authenticated user is restricted to their own protected records through database security policies.

---

## System Architecture

```mermaid
flowchart TD
    A["Farmer / User"] --> B["LeafSense Web Application"]

    B --> C["Leaf Image Capture"]
    B --> D["AI Chat & Voice"]
    B --> E["Farmer Dashboard"]

    C --> F["Image Quality Gate"]
    F --> G["MobileNetV2 + MLP"]
    G --> H["ONNX Runtime Web"]

    H --> I{"Confidence >= 0.70?"}

    I -->|Yes| J["Verified Treatment Knowledge Base"]
    I -->|No| K["Reject & Request Retake"]

    J --> L["Diagnosis & Treatment Report"]

    D --> M["Knowledge Retrieval API"]
    M --> N["Optional LLM Explainer"]

    E --> O["Supabase Auth"]
    O --> P["PostgreSQL + RLS"]

    P --> Q["Scan History & Reports"]

    R["Open-Meteo"] --> S["Outbreak Risk Engine"]
    Q --> S

    L --> T["Automation Centre"]
    T --> U["n8n / Email / WhatsApp"]

    B --> V["Three.js Greenhouse"]
    V --> W["Drone + Rover Simulation"]
    W --> X["Infection Map & Telemetry"]
```

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 |
| Framework | Next.js 15 |
| Styling | Tailwind CSS |
| UI foundations | Radix UI / component-based interface |
| Animation | GSAP |
| Smooth scrolling | Lenis |
| Icons | Lucide React |
| AI architecture | MobileNetV2 + MLP |
| Model format | ONNX, static INT8 quantization |
| Inference | ONNX Runtime Web |
| 3D environment | Three.js |
| Backend | Node.js / Next.js API routes |
| Authentication | Supabase Auth |
| Database | Supabase PostgreSQL |
| Security | PostgreSQL Row Level Security |
| Weather | Open-Meteo |
| Automation | n8n |
| Hosting | Vercel |

---

## Repository Structure

```text
leafsense-ai/
│
├── docs/
│   ├── architecture-and-tech-stack.md
│   └── supabase-setup-guide.md
│
├── public/
│   └── model-and-static-assets
│
├── scripts/
│   ├── decode-images.mjs
│   └── copy-ort.mjs
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── scan/
│   │   ├── ai-lab/
│   │   ├── scout/
│   │   └── ...
│   │
│   ├── components/
│   └── lib/
│
├── supabase/
│   └── schema.sql
│
├── .env.example
├── components.json
├── next.config.mjs
├── package.json
└── README.md
```

*The directory listing above is a conceptual overview; consult the repository for the complete current structure.*

---

## Getting Started

### Prerequisites

- Node.js (compatible with your installed Next.js version).
- npm.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/Rehmanchaudhary/leafsense-ai.git

cd leafsense-ai
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env.local
```

Configure the required integrations in `.env.local`.

At minimum, the Supabase integration uses:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Optional integrations may require additional provider credentials. Consult `.env.example` and the documentation.

Never commit private API keys, database passwords, or service-role credentials.

### 4. Start the development server

```bash
npm run dev
```

### 5. Open the application

```text
http://localhost:3000
```

---

## Database Setup

LeafSense uses Supabase for authentication and persistent data storage.

The database schema is available at:

```text
supabase/schema.sql
```

For complete instructions covering project creation, database configuration, authentication, environment variables, redirect URLs, and deployment, see:

**[Supabase Setup Guide](docs/supabase-setup-guide.md)**

---

## Model & Research Notes

**Dataset:** PlantVillage  
**Licence:** CC0-1.0  
**Dataset size:** 54,304 images  
**Classification classes:** 38  
**Plant species:** 14  
**Model architecture:** MobileNetV2 feature extractor + MLP classification head  
**Deployment format:** Static INT8 ONNX  
**Model size:** Approximately 2.95 MB

### Research limitations

- PlantVillage images use controlled backgrounds.
- Field validation using diverse real-world photographs is pending.
- Predictions depend on image quality and model confidence.
- The severity indicator is an experimental discolouration signal, not a clinically validated disease grade.
- Wheat, rice, cotton and sugarcane are not yet supported.
- Robotic telemetry is simulated.
- Third-party notification services require their own configuration.

---

## Security & Privacy

Privacy is a core design consideration.

- Leaf inference runs locally in the browser.
- Leaf photographs are not uploaded during normal on-device diagnosis.
- Server verification requires an explicit user action.
- Scan records can be synchronized to authenticated accounts.
- Database access is protected by Row Level Security.
- Private credentials must remain server-side.
- Offline scan records are retained locally until synchronization is possible.

---

## Documentation

| Resource | Description |
|---|---|
| [Architecture & Tech Stack](docs/architecture-and-tech-stack.md) | System architecture and engineering decisions |
| [Supabase Setup](docs/supabase-setup-guide.md) | Authentication and database setup |
| [Live Application](https://getleafsense.vercel.app/) | Explore the platform |
| [Leaf Scanner](https://getleafsense.vercel.app/scan) | Try on-device diagnosis |
| [GitHub Repository](https://github.com/Rehmanchaudhary/leafsense-ai) | Source code |

---

## Project Information

**Project:** LeafSense AI  
**Developer:** Rehman Chaudhary  
**Academic Programme:** BS Robotics and AI  
**Institution:** University of Lahore  
**Project Context:** Introduction to Artificial Intelligence

LeafSense AI was developed as an applied AI engineering project, bringing together machine learning, browser-based inference, full-stack development, database engineering, agricultural intelligence, and robotic simulation.

---

<div align="center">

## The Future of Smarter Agriculture Starts with Better Information.

**One leaf. One intelligent analysis. Better-informed decisions.**

[![Launch LeafSense AI](https://img.shields.io/badge/EXPLORE%20LEAFSENSE-AI%20PLATFORM-16834A?style=for-the-badge)](https://getleafsense.vercel.app/)

[Website](https://getleafsense.vercel.app/) · [GitHub](https://github.com/Rehmanchaudhary/leafsense-ai)

**Developed by Rehman Chaudhary**

</div>
