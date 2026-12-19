# LeafSense AI — Evaluation Summary

**Live:** https://getleafsense.vercel.app · **Repo:** https://github.com/Rehmanchaudhary/leafsense-ai
**Developed by Rehman Chaudhary**

## Why this project stands out
1. **Real trained model, measured honestly** — MobileNetV2 + MLP-256, static-int8 ONNX (2.95 MB), 38 classes / 14 species. **95.35% accuracy (10,439/10,948)** on the full held-out PlantVillage test split, macro F1 0.9441, top-5 99.85%, Wilson 95% CI reported. Earlier subset result (95.37%, 2,247) distinguished explicitly. Controlled-dataset limitation and unsupported crops (wheat/rice/cotton/sugarcane) stated prominently — no inflated claims.
2. **On-device inference by default** — diagnosis runs in-browser (ONNX Runtime Web, self-hosted WASM, offline-capable); optional server verification at `/api/diagnose`. Photos not uploaded by default.
3. **Safety gates, not guesses** — green-leaf coverage gate rejects non-leaf photos (car/door/person) with a clear "no leaf identified" message; 70% confidence gate rejects uncertain scans with retake guidance. Non-leaf rejection measured (95.0% of 500 CIFAR-10 objects).
4. **AI Lab transparency** — model card, per-class precision/recall/F1, confusion analysis, threshold trade-off, architecture, limitations. Evaluators can verify every number.
5. **Full product, not a demo page** — Supabase Auth + Postgres + Row Level Security, admin panel (`/admin`), live-only signed-in dashboard, Crop Health Timeline, reports, English/Roman-Urdu chat + voice grounded in a verified knowledge base (LLM rephrase-only, no invented dosage), Farmer Mode, Urdu RTL.
6. **Robotic Scout simulation** — Three.js drone + rover greenhouse simulation, clearly labelled simulation (no physical robot claimed), shared infection map, telemetry.
7. **Weather intelligence** — live Open-Meteo data, transparent rule-based outbreak-risk score (60 weather + 40 scan history, formula shown; not mislabelled as a trained model), weather-only warning when no scans exist.
8. **Production engineering** — Next.js 15 / React 19, Tailwind v4, 34 official shadcn/ui registry components, security headers/CSP, authenticated + rate-limited automation endpoints, responsive 320–1920px, accessibility (keyboard, ARIA, reduced motion, 44px targets).
9. **Media** — 60-second launch film (real screen recordings, narration, captions) on homepage; explainer videos on Scan / AI Lab / Scout tabs; 3:53 narrated demo video for submission.
10. **Documentation** — complete README (stack, architecture flow diagram), `LEAFSENSE_HANDOVER.md` (deploy in ~10 minutes), docs/ (architecture, model evaluation, limitations, Supabase setup, IEEE report).

## Test credentials
Admin and user accounts are provided in the submission form; login, dashboard, admin panel and sign-out verified working.

## Honest limitations (stated in-product)
PlantVillage lab-photo benchmark — field validation pending; scout is simulation; severity signal is experimental discolouration, not clinical grade; email/WhatsApp automation needs provider setup for hands-free sending.
