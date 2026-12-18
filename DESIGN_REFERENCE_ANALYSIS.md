# DESIGN_REFERENCE_ANALYSIS.md — LeafSense AI Premium Landing Page

**Date:** 18 December 2026
**Method:** Each reference was opened and visually inspected in the user's own Chrome browser (scroll, navigation, hero, cards, typography, colour, whitespace, imagery, animation/hover where observable, footer). No sign-in, form submission, or session change was made. Mobile behaviour could only be judged where a device preview existed (notably Fomic), because the browser window offered no viewport resizing; responsive verification of our own build will be done separately at 360–1920px. No proprietary assets, brand identities, or layouts are copied; observations are pattern-level inspiration only. Several references are paid/limited-licence/non-commercial (Framer templates, SceneEmbed, the GitHub bento prompt is CC BY-NC) — inspiration only.

**Accessibility result:** 15 of 21 inspected (1 partially). Unavailable and skipped without repeated retries: ST Service (template removed), HomeCare360 (site not found), Rocket Dispatch (geo-blocked 403), Nextdoor (DNS failure), Vera AgroSense (Cloudflare block), Blink LeafSense preview (invite/region overlay; project text only).

---

## Critical finding: live site ≠ audited repository

The live site (https://crop-health-preview-rehmanchaudhary.vercel.app/) **changed during inspection** and does not match the audited repo revision `ad7e2c7`: it showed a cream/green redesign with ⌘K search, dark toggle, guided tour, severity before/after slider, confidence-threshold playground, role tabs, and Farmer Mode tiles — none of which exist in the cloned source. Its hero was also visibly broken at inspection time: headline squeezed/clipped in a narrow left column, roughly 70% blank hero, and the 3D greenhouse scene did not load or animate in the hero.

Implications for this assignment:
1. The repository `main` may have moved since the audit clone, or production was deployed from uncommitted/other work. Before branching, current `main` must be re-fetched and re-verified (pending user approval to operate git in the flagged clone).
2. The directive's mentions of Farmer Mode, severity overlay, confidence playground, and Weather GO/WAIT likely describe that newer live build, not the audited source. Implementation must be based on whichever source is confirmed current — never on assumed features.
3. The empty-hero failure mode is the single most important design lesson: **3D must be poster-first with reserved space and a static fallback, never the only hero visual.**

What already works on the live site and must be kept: clean green/white palette, honest measured stats with caveats (95.35% on 10,948 held-out PlantVillage images, 38 classes, field weakness disclosed), status-chipped feature cards (LIVE / CONFIGURABLE / NEXT), FAQ accordions, Farmer Mode concept, persistent Voice + Chat. Weaknesses: broken hero, very long page with duplicated pipelines (4-step strip, 5-step scroll story, 6-step flow), uniform feature grid instead of true bento hierarchy, overlapping/clipped cards during scroll animations, `#faq` anchor not jumping.

---

## Per-reference observations

### A. Website and template references

**1. LeafSense live site** — see critical finding above. Takeaway: fix the hero first (balanced split, diagnosis visual immediately visible, poster fallback for 3D), cut duplicated step sections, keep honesty/stats/Farmer Mode.

**2. Homely Studio (Framer)** — Warm cream/ink editorial styling, oversized serif headline over full-bleed photo, pill nav. Order: hero → marquee trust band → annotated "spot the problem" photo with labelled hotspots → before/after slider → services → reviews → process → FAQ → footer. Photo-led cards, generous radius/whitespace, serif display + small sans labels; marquee, hotspots, drag rails, scroll reveals. Risk: reveals starting invisible left early screenshots blank. *Transfer:* annotated hotspot leaf/field diagram ("tap a symptom"), before/after severity slider, marquee trust band for crops/languages. Avoid invisible-until-animated heroes.

**3. LocalFlow (Framer)** — Full-bleed photo hero, white pill nav, huge tight sans headline with one orange italic serif accent word, avatar cluster + rating + review count under the CTA, frosted stat bar. Service cards with photo tops and arrow buttons; generous whitespace, clean white cards. Hero photo loaded slowly (blur reveal, pale blank hero at first). *Transfer:* proof bar under hero CTA (for LeafSense: measured stats with caveats, not fake ratings), one accent italic word, service-card pattern for Scan/Voice/Scout/Reports. Avoid single heavy hero photo with no poster.

**4. CleanHub Service / template 64652 (Framer)** — Floating white pill nav over full-screen photo, bright CTA, trust badges, reviews, pricing transparency, FAQ; dark-green bands with bright green pill CTA and checkmark lists below. Anti-pattern: hero photo so tall the headline falls below the fold. *Transfer:* floating pill nav, dark-green contrast band with one bright CTA. Avoid hero imagery pushing the value proposition off-screen.

**5. ST Service (Framer)** — Unavailable ("Template unavailable / Page not found"). No observations.

**6. PlumFixx (Framer)** — Bold royal-blue hero, condensed uppercase headline with lime accent word, cut-out person photo, lime pill CTA, phone number in nav; white sections, checkmark trust lists, service cards, reviews. High contrast and conversion-focused but loud; saturated blue + shouty caps would fight a calm green/white identity. *Transfer:* persistent primary CTA in nav ("Scan a leaf"), checkmark trust list beside a photo. Avoid saturated blue, condensed caps, stock-person cut-outs.

**7. HouseCrew (Framer gallery)** — Strongest single idea: clean line-diagram with numbered tappable hotspots (1–6) beside a service list; tapping a number maps diagram to service. Cream background, dark-green text, orange accent, rounded cards, pill tags, serif/sans mix, much whitespace. *Transfer:* interactive field/greenhouse/leaf diagram with numbered hotspots (Capture → Detect → Severity → Treatment → Alert) synced to a side list — explanatory visual that works without 3D and on mobile.

**8. Fomic (GrabUI)** — Cream background, frosted pill nav, full-bleed hero photo with huge white headline, orange accent, stat row, right-side booking/action card. Desktop/tablet/mobile device previews; mobile preview stacked cleanly — the only true mobile check available. *Transfer:* hero + floating action card (sample-leaf scan card), device-preview discipline (design/check the mobile hero explicitly). Avoid action-card density in the first screen.

**9. HomeCare360** — Unavailable (Netlify "Site not found").

**10. Rocket Dispatch template** — Unavailable (403 geo-block).

**11. ServHom** — Green-and-white marketplace: utility bar, logo + location + search nav, headline with green italic accent word, search pill with green button, avatar cluster + customer count + rating, horizontally scrolling category card rail (photo, title, rating, price), green band. Compact photo-top cards, tighter commercial whitespace. *Transfer:* crop/disease card rail with confidence/severity metadata; search-first hero could become "Search a disease / crop" only if backed by real KB search. Avoid marketplace clutter and prefilled personal data.

**12. Nextdoor** — Unavailable (DNS failure in this browser/network).

### B. Agri-Tech visual references

**13. AgriPluse (Dribbble)** — Centered hero: pill badge, huge dark-green headline with an inline rounded photo chip inside the headline, subcopy, dual CTAs, avatar cluster, wide rounded field photo with floating glass stat cards (soil moisture, crop health), logo strip. Bento feature grid mixing photo/icon/dark cards; process; testimonial; CTA; footer. Palette: off-white, near-black green, blue accent, sage. *Transfer:* inline image chip in headline, floating glass metric cards over one wide field photo, centered hero alternative. One of the closest matches for clean green/white SaaS. (No fake testimonials/ratings for LeafSense.)

**14. AgriNova (Dribbble)** — Dark dashboard-like bento: black panels, lime pill badges/CTAs, crop-row photography, data widgets (weather, soil, yield), glass cards. Premium "AI platform" feel, but full dark mode contradicts the green/white brief and sunlight readability. *Transfer:* borrow bento data-widget vocabulary (mini charts, status pills, map tile) inside one dark-green section only (How It Works / Scout band); keep the page light.

**15. Agrifrika (Dribbble)** — Three directions; Direction 1 is a true bento hero: headline block left, large photo card right with frosted caption bar, smaller stat/list cards beneath, pale sage/white with lime accent. Direction 2: editorial serif, arch-shaped photo. Direction 3: full-bleed photo hero with glass cards. *Transfer:* bento hero is arguably the best blueprint — headline + CTAs left, large leaf-scan/3D visual right with frosted diagnosis bar, mini cards below for accuracy/offline/Urdu voice. Arch photo shape optional motif.

**16. Vera AgroSense (Selected Screens)** — Unavailable (Cloudflare block).

**17. UniferX (Behance)** — Oversized typography, dark-green bands alternating with white, large agricultural photography, numbered modules, generous whitespace, editorial pacing; brand presentation rather than product landing page, little UI proof. *Transfer:* section rhythm (white → pale sage → one dark-green band), oversized section headlines, numbered modules. Avoid presentation pages with no working product visual.

### C. Bento grid reference

**18. Bento-grid SaaS prompt (GitHub, CC BY-NC — inspiration only)** — Written spec: cream background, serif display + sans body + mono labels, ~1200px container, ~28px card radius, soft borders/shadows, "glimpse" row of mini product cards under hero, true bento grid with varied tile sizes, code-drawn visuals over stock photos, restrained motion (fade/rise, hover lift), reduced-motion support. *Transfer:* adopt as design-system checklist — type trio, container, radius, glimpse row (Scan / Voice / Scout / Weather mini-cards), varied bento tiles, motion rules.

### D. Framer 3D references

**19. SceneEmbed (Framer component, paid)** — "3D embeds with smart performance": lazy loading, poster/fallback, performance controls. Preview initially showed a blank white card, then loaded after delay — the exact failure mode to avoid. *Transfer:* poster image, reserved aspect ratio, lazy/interaction load, static fallback for the greenhouse 3D; never the only hero visual. (Note: LeafSense's 3D is Three.js `GreenhouseScene`, not Framer — same preservation/poster discipline applies.)

**20. three.ws Framer integration (GitHub)** — Documentation for embedding a Three.js viewer: poster image, autoplay/framing controls, pinned versions, explicit "verify the canvas actually renders" checks. *Transfer:* engineering checklist — poster first, pinned deps, framing defaults, pause off-screen, automated non-blank-canvas visual check.

### E. Additional product reference

**21. LeafSense AI app (Blink)** — Partially accessible: project text confirms scan → diagnosis → treatment → history story; invite/region overlay blocked the live preview, so no UI could be verified. *Transfer:* mirror that product order on the landing page; nothing visual claimed.

---

## Synthesis: strongest transferable patterns (ranked)

1. **Bento hero** (Agrifrika, AgriPluse): headline/CTAs left, large leaf-scan/3D visual right with frosted diagnosis bar, mini stat cards beneath (measured accuracy with caveat, offline, Urdu voice).
2. **Poster-first 3D with fallback** (SceneEmbed, three.ws): static poster, reserved space (desktop ~420–560px, mobile ~280–340px), lazy load, non-blank canvas verification, component internals untouched.
3. **Interactive numbered diagram** (HouseCrew, Homely): tappable hotspots on leaf/field/greenhouse diagram synced to step list; works without 3D and on mobile.
4. **Proof bar under hero CTA** (LocalFlow, ServHom): measured, caveated stats — never fake ratings/testimonials.
5. **Glimpse row + true bento grid** (GitHub prompt): mini product cards under hero; varied tile sizes with one hero tile (Leaf Scanner) instead of uniform cards.
6. **Design-system discipline**: botanical white `#F7FAF6`, forest/pine greens, one lime accent; Space Grotesk/Plus Jakarta Sans headings + Inter/Manrope body (actually loaded via `next/font`), mono micro-labels sparingly; ~1200px container; 24–28px radius; soft borders, ambient shadows.
7. **Floating glass metric cards** over one wide field/leaf visual (AgriPluse), previewing real dashboard data concepts without fabricating live values.
8. **Before/after severity visual** (Homely) — only as honest discolouration-signal explanation unless a real overlay exists in confirmed-current source.
9. **Crop/disease card rail** (ServHom) with real supported-class metadata (38 classes, honest unsupported-crop note).
10. **Section rhythm** (UniferX): white → pale sage → one dark-green How-It-Works band (AgriNova widget vocabulary) → white → dark footer.
11. **Floating/sticky pill nav with persistent "Scan a Leaf" CTA** (CleanHub, Fomic); headline always above the fold.
12. **One italic accent word / inline image chip in headline** (LocalFlow, AgriPluse) for memorability: "Crop Health. *Made Simple.*"
13. **Role/Farmer entry surfaced early** (live LeafSense): Farmer Mode toggle in nav, big-touch prioritised actions, Urdu RTL.
14. **Restrained motion**: fade/rise reveals that never start invisible if JS fails, hover lift, reduced-motion support; no custom cursor/mouse-glow/marquee saturation.
15. **Mobile-first hero check** (Fomic): headline, CTA, and visual in the first mobile screen; voice reachable by thumb; 44px+ targets (56–64px in Farmer Mode).

## Patterns to avoid

- Blank/clipped heroes while 3D/photos load; hero imagery pushing headline below the fold.
- Invisible-until-animated content; repeated pinned scroll stories / duplicated pipelines.
- Saturated blue + condensed all-caps; full dark-mode dashboards for a sunlight-readable farmer product.
- Stock-person cut-outs, marketplace clutter, prefilled personal data, presentation pages without product proof.
- Uniform card grids with no hierarchy; fake stats, ratings, testimonials, or integrations.
- Copying any template's assets, brand, or layout wholesale.

## Implementation plan derived from this research

Scope: landing page (`src/app/page.js`), directly related navigation (`src/components/Nav.js`) and footer (currently inline in `src/app/layout.js` — extract to a Footer component used by layout, styled to the new system without breaking internal routes), shared landing styling (new scoped stylesheet/tokens so internal pages don't regress), Farmer Mode + EN/Urdu landing state, configurable product-video placeholder, animated rainbow "Developed by Rehman Chaudhary" pill.

Sections: sticky glass/white nav (leaf emblem, LEAFSENSE AI, Home/Scan Leaf/AI Lab/Scout/Farmer Mode, Sign In, Scan a Leaf CTA, Urdu/EN selector, Farmer Mode toggle; accessible mobile menu) → bento hero ("Trusted on-device AI, right at your fingertips" / "Crop Health. Made Simple." / real `/scan` action bar / trust pills / preserved `GreenhouseScene` in poster-first responsive wrapper) → glimpse row + asymmetric bento modules (Leaf Scanner, Confidence Gate, AI Lab, Weather Risk, Severity Signal, Robotic Scout, Urdu/English Voice, Expert Review preview — each linking to its real route, honest status labels) → dark-green How It Works (3 steps) → Trust split → Intelligence/capabilities with verified metrics only → product video placeholder (16:9, configurable source, no fake play) → FAQ accordion + final CTA → dark forest footer with rainbow developer pill.

Preconditions before coding: (1) user approval to execute/operate the flagged repository content; (2) re-fetch and confirm current `main` vs live site divergence, preserving any existing user changes; (3) create `feature/leafsense-premium-landing-page`, never touch `main`.
