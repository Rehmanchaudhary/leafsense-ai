# DESIGN_DIRECTION.md — LeafSense AI Premium Digital Experience

**Date:** 18 December 2026 · **Branch:** `feature/leafsense-premium-experience`
**Stage:** Landing page only. Authentication and dashboard redesigns wait for explicit approval after preview review.

## Evidence studied

1. **Current LeafSense landing** (user screenshots 1–3 + live preview inspected in Chrome): clean green/white bento SaaS, honest badges/metrics, working Farmer Mode + Urdu RTL, animated developer pill. Weaknesses: repetitive rounded cards, eight similar bento tiles, generic SaaS rhythm, hero is text-left/scene-right template, little botanical imagery, sections feel interchangeable.
2. **AgriAI reference** (user image 4 + motion video): white editorial canvas; oversized botanical leaf/moss compositions bleeding across sections; floating glass analytics panels layered over organic imagery; asymmetrical editorial layouts; dashboard preview as a large rounded "product stage"; testimonial/video storytelling band; big numerical insights; restrained typography with generous whitespace; footer over botanical imagery. Motion language from the video: slow zooms into product panels, counters animating to final values, scan-line sweep across a leaf, health-score ring filling, panels gliding rather than bouncing.
3. **Prior reference research** (`DESIGN_REFERENCE_ANALYSIS.md`): bento hero, poster-first 3D, hotspot diagrams, proof bars, section rhythm — retained where they serve the new direction.

Nothing is copied: no AgriAI brand, layout, copy, data, or assets. Only composition principles translate, rebuilt around LeafSense's real product and verified metrics.

## Selected design principles → LeafSense translation

| Principle (reference) | LeafSense translation |
|---|---|
| Botanical hero object (floating leaf, moss branch) | Original generated botanical photography (tomato leaf, moss branch, aerial field) as layered editorial imagery around the preserved 3D scout scene |
| Floating analytics panels | Glass panels carrying **real** LeafSense values only: 95.35% held-out accuracy ring, 0.70 confidence gate, 38 classes, offline/Urdu status — each linking to its real route |
| Asymmetrical editorial sections | Alternating full-width visual stories (Scanner / Scout / Voice+Weather) instead of eight identical cards; varied radii and organic image masks |
| Product stage dashboard preview | Genuine screenshots captured from the running `/scan`, `/ai-lab`, `/scout` app in a large rounded stage with floating caption panels — no invented dashboard data |
| Video storytelling band | 16:9 editorial video frame with botanical poster; source configurable via `NEXT_PUBLIC_LEAFSENSE_VIDEO_URL`; no fake video, no pretend play button (the supplied AgriAI video is reference material, not embedded) |
| Numerical insights | Editorial big-numeral band using verified figures only: 95.35%, 10,948 test images, 38 classes, 0.70 gate, 14 species. No farmers/farms/testimonials invented |
| Scan-line + ring motion | CSS scan sweep over the hero leaf, animated accuracy ring, scroll reveals, subtle parallax on decorative imagery only — never transforms on the 3D scene's ancestors that could break WebGL/pointer behaviour |
| Botanical footer | Dark forest footer with aerial field imagery treatment, existing columns, permanent animated rainbow "Developed by Rehman Chaudhary" pill |

## Identity system

- Palette unchanged (botanical `#F7FAF6`, forest `#1B7A3D`, fresh `#22A65A`, pine `#0F2A1A`, lime `#B6F34A`) with warm neutral `#F3F1EA` editorial bands.
- Typography: Space Grotesk display (large editorial headings, tight tracking), Plus Jakarta Sans body, Noto Nastaliq Urdu with full RTL.
- Shapes: mix of large editorial image containers (32–40px radius), organic arch masks, floating glass panels, hairline separators — not every element a rounded rectangle.
- Motion: IntersectionObserver reveals (content visible without JS), hover lift, marquee of supported crops, animated ring/counters respecting `prefers-reduced-motion`.

## Non-negotiables carried forward

- `GreenhouseScene` (the repo's Three.js scene; there is no Framer component) internals untouched, mounted and visible at all breakpoints, poster-first wrapper, no opaque decorative overlap of its pointer area.
- Real functionality only: every control links to a real route/action; simulations/previews labelled; no fabricated metrics, testimonials, or integrations.
- Farmer Mode + Urdu RTL preserved and improved; 44px+ targets (60px+ Farmer Mode).
- Responsive 360–1920px, zero horizontal overflow; CLS-conscious reserved image aspect ratios; WebP imagery, lazy below fold.
- `main` never modified; preview first; **stop and wait for approval** before auth/dashboard stages.

## Technical risks

- Vercel project is not git-connected: preview deployments are created explicitly from the branch commit.
- Production currently diverges from repo `main`; authoritative source decision still pending with the user.
- Scene HUD telemetry contrast lives inside the preserved component; fixing it needs explicit approval to edit internals.
- shadcn/ui + Tailwind for the dashboard (Stage 5) will be evaluated against the current no-Tailwind codebase only after landing approval — no framework migration without justification.
