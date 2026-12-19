# LeafSense AI — Complete Handover / Rebuild Guide

Anyone with this document + the GitHub repo can deploy and understand the whole system in ~10 minutes.

## 1. What it is
Premium AgriTech SaaS: on-device plant disease diagnosis (38 classes / 14 species, MobileNetV2+MLP-256, static-int8 ONNX, 95.35% on 10,948 held-out PlantVillage images, macro F1 0.9441), AI Lab transparency, Robotic Scout 3D simulation (Three.js, labelled simulation, no physical robot), farmer dashboard, reports, English/Roman-Urdu chat + voice, Farmer Mode, Urdu RTL, admin panel, 60s launch film + 3 tab explainer videos.

## 2. Live URLs
- Production: https://getleafsense.vercel.app (also leafsense-pk, try-leafsense, leafsense-ai-pk .vercel.app)
- Repo: https://github.com/Rehmanchaudhary/leafsense-ai (branch `main` = production)
- Supabase: project `crop-health-ai-platform` ref `tariuzgasiziyfyurhkl`, https://tariuzgasiziyfyurhkl.supabase.co

## 3. Stack
Next.js 15.1 / React 19 App Router, Tailwind CSS v4 (no preflight; utilities in `src/app/tailwind.css`), official shadcn/ui registry components (34 in `src/components/ui/`, installed via `npx shadcn@latest add <name>`, config `components.json`), lucide-react, Three.js (`src/components/GreenhouseScene.js` — DO NOT modify internals), onnxruntime-web 1.31.1 (self-hosted WASM `public/ort/`), sharp, Supabase (Postgres + Auth + RLS). No Neon.

## 4. Deploy in 10 minutes
```bash
git clone https://github.com/Rehmanchaudhary/leafsense-ai.git
cd leafsense-ai
npm install
cp .env.example .env.local   # fill values below
npm run build                # prebuild decodes .b64 imagery/video + copies ORT WASM
npm run start                # local prod on :3000
```
Vercel: import repo (framework auto-detected Next.js, root = repo root), set env vars, deploy. Current project `leafsense-ai` is NOT git-connected; deployments are created explicitly per merge commit with target production. Git-connecting it enables auto-deploy.

### Env vars (Vercel + .env.local)
```
NEXT_PUBLIC_SUPABASE_URL=https://tariuzgasiziyfyurhkl.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable/anon key from Supabase dashboard>
GROQ_API_KEY=            # optional, chat rephrase only
RESEND_API_KEY=          # optional, email reports
EMAIL_FROM=              # optional, verified sender
NEXT_PUBLIC_LEAFSENSE_VIDEO_URL=   # optional override, default /video/leafsense-film.mp4
NEXT_PUBLIC_LEAFSENSE_VIDEO_POSTER=# optional, default /video/poster.jpg
```
App runs key-free in device/demo mode without Supabase.

## 5. Database (Supabase)
Run in SQL Editor: `supabase/schema.sql` then `supabase/admin.sql` (both idempotent).
Tables: `profiles` (id, email, role farmer/admin), `scans`, `fields`, `alerts`, `scan_treatments`; RLS owner-only + admin-read-all policies via `is_admin()` security-definer function.
Auth URL config: Site URL `https://getleafsense.vercel.app`, redirects `https://getleafsense.vercel.app/**`, `https://leafsense-pk.vercel.app/**`.
Admin: invite user in Authentication → Users, then:
```sql
update public.profiles set role='admin' where email='<admin email>';
```
Admin panel: `/admin` (stats, farmers table, recent scans). Never hardcode/commit passwords or service-role key.

## 6. Code map
- `src/app/page.js` + `src/components/home/HomeExperience.js` — botanical landing, film embed (`ProductShowcaseVideo.js`)
- `src/app/scan/page.js` — scanner: green-coverage leaf gate → on-device ONNX → 70% confidence gate; non-leaf photos rejected with clear message; top candidates shown
- `src/app/ai-lab/page.js` — model card, metrics, confusion, limitations (95.35% full split vs 95.37% earlier 2,247 subset)
- `src/app/scout/page.js` + `GreenhouseScene.js` — 3D simulation (untouched internals)
- `src/app/dashboard/page.js` + `src/components/dashboard/DashboardShell.js` — official shadcn Sidebar/Breadcrumb; live-only for signed-in accounts, demo only as signed-out Preview Demo (`src/components/DemoMode.js`); Crop Health Timeline from real scans; weather-only risk warning when no scans
- `src/app/reports`, `src/app/auth` (sign in/up/forgot/reset, validation), `src/app/admin`
- `src/components/AutomationCentre.js` — Open-Meteo weather, transparent rule-based outbreak risk (60 weather + 40 scan history; NOT a trained model), email/webhook/WhatsApp pipeline
- APIs: `api/diagnose` (server verification), `api/chat` (KB-grounded, LLM rephrase-only), `api/account/status`, `api/automation/email|webhook` (require Supabase Bearer token via `src/lib/requireAuth.js`, rate-limited)
- `src/lib/` inference, kb, modelMetrics, demoData, risk, weather, scans, useScanHistory, rateLimit, supabase/{client,config,server}
- Security headers/CSP in `next.config.mjs` (`headers()`)
- Design system: `src/app/experience.css` (`lx-` classes), palette botanical white #F7F9F4, forest #123B27, primary #168447, fresh #75C442, lime #B8EB50; Plus Jakarta Sans + Inter + Noto Nastaliq Urdu; footer pill exactly "Developed by Rehman Chaudhary" (animated rainbow gradient, reduced-motion respected); no marketing footer inside dashboard.

## 7. Media pipeline (important)
Binary assets are tracked as base64 text (GitHub API push limitation): `public/images/*.webp.b64`, `public/video/film.part00-04.b64` (60s film), `scan-howto/ailab-overview/scout-overview.mp4.b64` + posters. `scripts/decode-images.mjs` runs at prebuild/predev and decodes/joins them; decoded files are gitignored. To replace a video: base64-encode, split film into 5 chunks <1MB, commit .b64 files.
Film source: real Playwright screen recordings, TTS narration per scene fitted inside scene durations (no overlap), burned captions, loudnorm −16 LUFS. Verify audio with ffmpeg volumedetect per 10s before shipping.

## 8. Workflow used
Feature branch → PR → merge to main → explicit Vercel production deployment from merge SHA → curl verify routes/videos/headers → screenshot QA (Playwright headless, 320–1920px). Never force-push; 3D component internals never touched.

## 9. Honesty rules (do not break)
No fabricated accuracy/testimonials/users; simulations labelled; demo data never in signed-in accounts; no roadmap/placeholder sections; low-confidence and non-leaf photos rejected, never guessed; PlantVillage controlled-dataset limitation stated; wheat/rice/cotton/sugarcane unsupported.

## 10. Known remaining
Scout leaf capture images missing from repo; Greenhouse HUD contrast (needs owner exception); tests/CI none; optional Vercel git-connect; Grad-CAM / trained outbreak model not built (not faked).
