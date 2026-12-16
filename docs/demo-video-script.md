# Narrated Demo Video — Script and Shot List (3–4 minutes)

Recording options: OBS Studio or Windows Game Bar (Win+G) screen recording
with microphone narration; or phone recording of the laptop screen (avoid —
screen capture is clearer). Record at 1080p, browser zoom 100%, close other
tabs, hard-refresh the live site first, sign in with the demo account before
recording. Upload MP4 to the Drive folder.

## Shot list + narration

**0:00–0:25 — Homepage**
Show: hero, metric card, core flow.
Say: "Assalam-o-Alaikum, I am Abdul Rehman, SAP ID 70177702. This is my
Introduction to AI project: an intelligent crop health and robotic scouting
platform. It detects crop disease from a leaf photo using my own trained
model, measured at 95.35 percent accuracy on 10,948 held-out test images."

**0:25–1:10 — Leaf Scan**
Show: upload a diseased tomato leaf, quality gate, diagnosis, confidence,
top-5, treatment panel; then a non-leaf photo being rejected.
Say: "The model runs on-device in the browser, so it works offline. If the
photo is unclear or not a leaf, the system rejects it instead of guessing.
Treatment guidance comes from a verified knowledge base in English and
Roman Urdu, and chemical dosage is never invented."

**1:10–1:45 — AI Lab**
Show: model card, per-class table, confusion matrix, threshold slider.
Say: "The AI Lab shows full scientific transparency: per-class precision,
recall and F1, the confusion matrix, the confidence threshold trade-off,
and honest limitations. PlantVillage photos have controlled backgrounds,
so field validation is our next step."

**1:45–2:35 — Robotic Scout**
Show: drone tour, camera switch, manual drive with WASD, capture panel with
real prediction, detection log, state machine.
Say: "The greenhouse scout simulates a drone and rover mapping infection.
I can also drive the rover manually. When it reaches a flagged plant, the
same trained model classifies the captured leaf live. Telemetry is labelled
simulated; no physical robot is connected yet."

**2:35–3:10 — Dashboard + Automation**
Show: weather, outbreak risk, automation centre triage and alert draft.
Say: "The dashboard shows live weather and a transparent outbreak-risk
score. The automation centre triages alerts and routes them through
webhook, email or WhatsApp."

**3:10–3:35 — Reports + Auth**
Show: reports, scan comparison, signed-in history.
Say: "Users sign in with Supabase authentication; scan history is stored in
PostgreSQL with row-level security and syncs across devices."

**3:35–3:50 — Closing**
Show: homepage.
Say: "Thank you. The live link, public repository, report and credentials
are in the submission form."
