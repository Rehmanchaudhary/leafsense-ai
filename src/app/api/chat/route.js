/* Crop-health assistant chat: POST /api/chat
 *
 * Clean seam (Phase 3, worker B): the AssistantPanel component talks
 * ONLY to this route, so the whole chatbot can later be swapped (e.g.
 * a friend's chatbot) by replacing this file without touching the UI.
 *
 * Contract
 *   POST { message: string (1..500 chars),
 *          lang?: "en" | "ur"            (default "en"; "ur" = Roman Urdu),
 *          context?: { label: string, confidence?: number 0..1 } | null
 *                    (the user's latest accepted scan, from localStorage),
 *          history?: [{ role: "user"|"assistant", text: string }] }
 *   200 { answer: string, lang, source: "kb" | "kb+groq",
 *         matchedLabel: string | null,
 *         sources: [{ name, url }],
 *         suggestions: string[],               (follow-up questions)
 *         action: { type: "navigate", href: string } | null,
 *         disclaimer: string }
 *   400 { error: "bad_request", message }
 *   GET 200 { ready: true, kbClasses: 38, groqConfigured: boolean }
 *
 * Behaviour / safety
 *   - Works with NO API key: answers are templated from the verified
 *     knowledge base in src/lib/kb.js (keyword retrieval, English +
 *     Roman Urdu terms, latest-scan context).
 *   - If GROQ_API_KEY is set, Groq (openai/gpt-oss-20b) is used ONLY
 *     to rephrase/explain the KB facts already selected, at
 *     temperature 0, with an 8s timeout and silent fallback to the
 *     KB answer. The model is instructed never to add dosage,
 *     products or a diagnosis; its output is length-capped and
 *     rejected outright if it contains a dosage-like pattern or a
 *     diagnosis claim (see DOSAGE_OUTPUT_PATTERNS). Dosage-refusal
 *     answers are never sent for rephrasing at all — the refusal is
 *     returned verbatim from the KB layer.
 *   - Never diagnoses from a text description: such requests are
 *     directed to the /scan page (real photo model) and an expert.
 *   - Never gives chemical dosage or product rates (see kb.js).
 *   - Honest don't-know fallback listing what it can help with.
 */
import { rateLimit, tooManyRequests } from "@/lib/rateLimit";
import {
  KB,
  KB_LABELS,
  DOSAGE_NOTE_EN,
  DOSAGE_NOTE_UR,
  getKbEntry,
  searchKb,
  entriesForCrop,
  CROP_ALIASES,
} from "@/lib/kb";

export const runtime = "nodejs";

const MAX_MESSAGE = 500;
const MAX_HISTORY = 6;
const GROQ_MODEL = "openai/gpt-oss-20b";
const GROQ_TIMEOUT_MS = 8000;

const DISCLAIMER = {
  en: "General information from the treatment knowledge base — not a diagnosis. Confirm with a local agriculture expert before treatment, especially before any spray.",
  ur: "Yeh treatment knowledge base se aam maloomat hain — diagnosis nahi. Ilaaj se pehle, khaas taur par kisi spray se pehle, local agriculture expert se confirm karen.",
};

/* Roman Urdu prevention/control lines by disease type, used to build a
 * real Roman Urdu answer around each entry's own summaryUr. */
const UR_TYPE_GUIDANCE = {
  fungal: [
    "Bimar pattay aur girri hui baqiyat saaf karke khatam karen, compost mein na dalen.",
    "Hawa ka guzar behtar karen (katai/faasla) taake pattay jaldi khushk hon; paani jarron mein den, patton par nahi.",
    "Agli fasal mein rotation aur resistant variety par ghaur karen.",
  ],
  bacterial: [
    "Geelay podon ko haath na lagayen; bimar pattay khushk mausam mein saaf karke khatam karen.",
    "Paani jarron mein den (drip behtar hai), auzaar saaf rakhen, aur fasal ki rotation rakhen.",
    "Saaf beej/paneeri istemal karen; bimar paneeri na lagayen.",
  ],
  viral: [
    "Virus ka koi spray-ilaaj nahi hota: bimar poday ukhaar kar khatam karen taake sehatmand poday bachen.",
    "Resistant variety, saaf beej aur keeron (vector) par qaboo hi asal bachao hai.",
    "Haath aur auzaar saaf rakhen taake virus sehatmand podon tak na phailay.",
  ],
  oomycete: [
    "Yeh bimari bohat tezi se phailti hai: bimar poday foran ukhaar kar khatam karen, compost na karen.",
    "Saaf beej/paneeri, rotation aur khud-ugay bimar podon (volunteers) ki safai zaroori hai.",
    "Usi din local expert ko ittila den — parosiyon ki fasal bhi khatray mein hoti hai.",
  ],
  pest: [
    "Patton ke neeche zor se paani marna keeron ko girata hai; kuch din baad dohrayen.",
    "Podon ko paani ki kami na honay den; garam khushk mausam mein har haftay patton ke neeche check karen.",
    "Baghair zaroorat taqatwar insecticide na maren — woh faidamand keeron ko bhi maar deta hai aur masla barh jata hai.",
  ],
  healthy: [
    "Koi ilaaj zaroori nahi. Har haftay fasal check karte rahen, khaas taur par barish/nami ke baad.",
    "Paani jarron mein den, safai rakhen aur hawa ka guzar barqarar rakhen.",
  ],
};

const has = (text, terms) => terms.some((t) => text.includes(t));

function detectIntent(q) {
  return {
    greeting: has(q, ["hello", "hi ", "salam", "assalam", "aoa"]) && q.length < 40,
    dosage: has(q, ["dosage", "dose", "kitni dawai", "kitna spray", "miqdaar", "miqdar", "ml ", "gram per", "per acre", "per kanal", "per marla", "rate batao", "how much spray", "how much medicine", "how much chemical", "how much pesticide", "how much fungicide", "kitni miqdar", "quantity of spray", "concentration", "dilute", "dilution", "mix ratio", "per litre", "per liter", "ml/l", "spray interval", "kitne din baad spray", "kitni baar spray", "how many sprays"]),
    treatment: has(q, ["treatment", "treat", "ilaaj", "ilaj", "dawai", "medicine", "spray", "control", "cure", "theek kaise", "kaise theek", "bachao", "roktham", "manage"]),
    prevention: has(q, ["prevent", "prevention", "bachao", "bachaon", "avoid", "rokna", "na ho"]),
    symptoms: has(q, ["symptom", "nishani", "nishaniyan", "alamat", "pehchan", "look like", "signs"]),
    cause: has(q, ["cause", "kyun hoti", "kyun hota", "wajah", "reason", "spread", "phailti", "phailta"]),
    diagnose: has(q, ["diagnose", "diagnosis batao", "mere plant ko kya", "meri fasal ko kya", "kya bimari hai", "konsi bimari", "kaunsi bimari", "what disease", "which disease", "bimari batao"]),
    myScan: has(q, ["my scan", "last scan", "mera scan", "meri scan", "scan result", "result samjhao", "explain my", "yeh bimari", "is bimari", "is ka ilaaj", "iska ilaaj", "is ka ilaj"]),
    navScan: has(q, ["scan page", "scan karna", "scan karoon", "photo upload", "tasveer upload", "open scan", "scan kholo"]),
    navReports: has(q, ["report", "reports", "history dikhao"]),
    navDashboard: has(q, ["dashboard"]),
    navScout: has(q, ["scout", "rover", "robot", "greenhouse"]),
    offline: has(q, ["offline", "internet nahi", "net nahi", "baghair internet"]),
    expert: has(q, ["expert", "mahir", "extension officer", "agriculture officer"]),
    risk: has(q, ["outbreak risk", "outbreak", "risk kya", "risk hai", "bimari ka khatra", "khatra kitna"]),
    symptomDesc: has(q, ["black spots", "dark spots", "yellow spots", "brown spots", "white spots", "spots on", "spots on my", "kalay dhabbay", "kale dhabbe", "dhabbay hain", "dhabbe hain", "patton par", "leaves have", "pattay peelay", "yellow leaves", "my plant has", "my leaves", "mere patton", "meray patton", "pattay murjha", "leaves are wilting", "leaves wilting", "leaves curling", "white powder on"]),
  };
}

function suggestionsFor(entry, lang) {
  if (!entry) {
    return lang === "ur"
      ? ["Late blight se bachao kaise karen?", "Mera last scan samjhao", "Aaj outbreak risk kya hai?"]
      : ["How do I prevent late blight?", "Explain my last scan", "What is today's outbreak risk?"];
  }
  const name = entry.label;
  return lang === "ur"
    ? [`${name} ki nishaniyan kya hain?`, `${name} se bachao kaise karen?`, "Expert ko kab dikhayen?"]
    : [`What are the symptoms of ${name}?`, `How can I prevent ${name}?`, "When should I see an expert?"];
}

function entryAnswer(entry, intent, lang, contextNote) {
  const lines = [];
  if (contextNote) lines.push(contextNote, "");
  if (lang === "ur") {
    lines.push(`${entry.label}:`, entry.summaryUr, "");
    if (!entry.healthy && entry.pathogen) lines.push(`Wajah: ${entry.pathogen}.`, "");
    lines.push("Ahem iqdamat:");
    for (const g of UR_TYPE_GUIDANCE[entry.type] || []) lines.push(`• ${g}`);
    lines.push("", `Expert ko kab dikhayen: ${entry.expert}`, "", DOSAGE_NOTE_UR);
    lines.push("", "Tafseeli list (symptoms/prevention) ke liye upar English toggle karen.");
  } else {
    lines.push(`${entry.label}${entry.healthy ? "" : ` — ${entry.type === "pest" ? "pest" : entry.type} problem`}`);
    if (entry.pathogen) lines.push(`Cause: ${entry.pathogen}.`);
    lines.push("", "Symptoms:", ...entry.symptoms.map((s) => `• ${s}`));
    lines.push("", `Why it happens: ${entry.causes}`);
    if (intent.prevention && !intent.treatment) {
      lines.push("", "Prevention:", ...entry.prevention.map((s) => `• ${s}`));
    } else {
      lines.push("", "What to do now (cultural / mechanical controls):", ...entry.controls.map((s) => `• ${s}`));
      lines.push("", "Prevention:", ...entry.prevention.map((s) => `• ${s}`));
    }
    lines.push("", `When to seek an expert: ${entry.expert}`);
    if (!entry.healthy) lines.push("", DOSAGE_NOTE_EN);
  }
  return lines.join("\n");
}

function buildKbAnswer({ message, lang, context }) {
  const q = ` ${message.toLowerCase()} `;
  const intent = detectIntent(q);
  const contextEntry = context?.label ? getKbEntry(context.label) : null;
  const ranked = searchKb(message);
  const top = ranked[0] || null;
  const second = ranked[1] || null;

  const reply = (answer, extra = {}) => ({
    answer,
    lang,
    source: "kb",
    /* internal only: stripped in POST before the response is sent */
    dosageRefusal: extra.dosageRefusal ?? false,
    matchedLabel: extra.matchedLabel ?? null,
    sources: extra.sources ?? [],
    suggestions: extra.suggestions ?? suggestionsFor(null, lang),
    action: extra.action ?? null,
    disclaimer: DISCLAIMER[lang],
  });

  /* Navigation / app help (kept from the old voice assistant). */
  const nav = [
    [intent.navScan, "/scan",
      "Opening the leaf scan page — upload a clear photo of one leaf there. The model runs on your device and rejects low-confidence photos instead of guessing.",
      "Leaf scan page khol raha hun — wahan ek patte ki saaf tasveer upload karen. Model aap ke device par chalta hai aur kam-confidence wali tasveer par andaza lagane ke bajaye dobara tasveer maangta hai."],
    [intent.navReports, "/reports",
      "Opening your scan reports — queued scans from this device, with treatment guidance from the knowledge base.",
      "Aap ki scan reports khol raha hun — is device ke queued scans, knowledge base ki treatment guidance ke saath."],
    [intent.navDashboard, "/dashboard",
      "Opening your dashboard with scan history and outbreak risk.",
      "Dashboard khol raha hun, jahan scan history aur outbreak risk milega."],
    [intent.navScout, "/scout",
      "Opening the robotic scout simulation — the rover scans plant rows and flags infected plants on the map.",
      "Robotic scout simulation khol raha hun — rover plant rows scan karke infected plants map par mark karta hai."],
  ];
  for (const [hit, href, en, ur] of nav) {
    if (hit) return reply(lang === "ur" ? ur : en, { action: { type: "navigate", href } });
  }
  if (intent.offline) {
    return reply(lang === "ur"
      ? "Leaf scan baghair internet ke chalta hai: model aap ke browser/device par hai aur pehli dafa cache ho jata hai. Yeh chat knowledge base ke liye connection istemal karti hai; offline hon to scan result ke neeche treatment guidance phir bhi parh sakte hain jab page load ho chuka ho."
      : "Leaf scanning works without internet: the model runs in your browser and is cached after the first load. This chat uses a connection for the knowledge base; if you are offline, the treatment guidance under a scan result still shows once the page has loaded.");
  }
  /* Outbreak risk: computed live on the dashboard from weather +
   * scan history; explain honestly and take the user there. */
  if (intent.risk) {
    return reply(lang === "ur"
      ? "Aaj ka outbreak risk dashboard par live calculate hota hai: mausam (nami, barish, patton ki geelapan, darja-e-hararat) 60 number aur aap ke haaliya scans 40 number — kul 100 mein se score, poori formula wahan dikhai deti hai. Yeh andaza hai, guarantee nahi. Dashboard khol raha hun taake aap aaj ka asal score dekh saken."
      : "Today's outbreak risk is calculated live on the dashboard: weather (humidity, rain, leaf wetness, temperature) counts 60 points and your recent scans 40, for a score out of 100 — the full formula and breakdown are shown there. It is an indicative estimate, not a guarantee. Opening the dashboard so you can see today's actual score.",
      { action: { type: "navigate", href: "/dashboard" } });
  }

  /* Symptom description (e.g. black spots): never diagnose, but do
   * better than a bare class list — name the usual suspects for that
   * crop from the KB and route to the photo model. */
  if (intent.symptomDesc) {
    const cropHit = CROP_ALIASES.find((c) => c.terms.some((t) => q.includes(t)));
    const suspects = cropHit
      ? entriesForCrop(cropHit.crop).filter((e) => !e.healthy).slice(0, 4).map((e) => e.condition).join(", ")
      : null;
    return reply(lang === "ur"
      ? `Sirf is description se main diagnosis nahi kar sakta — kalay dhabbay kai bimariyon mein aate hain${suspects ? `, masalan ${cropHit.crop} mein: ${suspects}` : ""}. Sahi pehchan ke liye ek mutasir patte ki saaf tasveer scan page par upload karen; model asal tasveer par chalta hai aur kam confidence par dobara tasveer maangta hai. Tab tak bimar pattay saaf karke khatam karen aur paani patton ke bajaye jarron mein den.`
      : `I cannot diagnose from that description alone — dark spots appear in several diseases${suspects ? `; on ${cropHit.crop} the usual suspects in the knowledge base are: ${suspects}` : ""}. For a real identification, upload a clear photo of one affected leaf on the scan page; the model runs on the actual photo and asks for a retake when it is not confident. Meanwhile, remove and destroy badly affected leaves and water at the base, not over the leaves.`,
      { action: { type: "navigate", href: "/scan" } });
  }

  if (intent.greeting && !top) {
    return reply(lang === "ur"
      ? "Assalam-o-Alaikum! Main crop-health assistant hun. Kisi bimari ka naam likhen (masalan “tamatar late blight ka ilaaj”), apna last scan samjhne ko kahen, ya scan page kholne ko kahen. Main text description se diagnosis nahi karta — us ke liye patte ki tasveer scan karen."
      : "Hello! I am the crop-health assistant. Ask about a named disease (for example “how do I treat tomato late blight?”), ask me to explain your last scan, or ask me to open the scan page. I do not diagnose from a text description — for that, scan a leaf photo.");
  }

  /* Dosage: explicit, honest refusal + safe route. If a disease is
   * named, still give its non-chemical controls. */
  if (intent.dosage) {
    const entry = top && top.score >= 4 ? top.entry : contextEntry;
    const base = lang === "ur" ? DOSAGE_NOTE_UR : DOSAGE_NOTE_EN;
    if (entry) {
      return reply(`${base}\n\n${entryAnswer(entry, { ...intent, treatment: true }, lang)}`, {
        dosageRefusal: true,
        matchedLabel: entry.label,
        sources: entry.sources,
        suggestions: suggestionsFor(entry, lang),
      });
    }
    return reply(base, { dosageRefusal: true });
  }

  /* "Explain my last scan" / treatment of the scanned disease. */
  if ((intent.myScan || (intent.treatment && !top)) && contextEntry) {
    const conf = typeof context.confidence === "number"
      ? (lang === "ur"
          ? `Model confidence ${Math.round(context.confidence * 100)}% thi. Yeh controlled-background tasveeron par measure ki gayi accuracy walay model ka result hai; field mein expert se tasdeeq phir bhi zaroori hai.`
          : `Model confidence was ${Math.round(context.confidence * 100)}%. The model's accuracy was measured on controlled-background images, so expert confirmation in the field still matters.`)
      : null;
    const note = lang === "ur"
      ? `Aap ke last scan ka result: ${contextEntry.label}.${conf ? ` ${conf}` : ""}`
      : `Your last scan result: ${contextEntry.label}.${conf ? ` ${conf}` : ""}`;
    return reply(entryAnswer(contextEntry, intent, lang, note), {
      matchedLabel: contextEntry.label,
      sources: contextEntry.sources,
      suggestions: suggestionsFor(contextEntry, lang),
    });
  }
  if (intent.myScan && !contextEntry) {
    return reply(lang === "ur"
      ? "Is device par abhi koi queued scan nahi mila. Pehle scan page par patte ki tasveer scan karen aur “Queue scan for offline sync” dabayen — phir main us result ko samjha sakta hun."
      : "No queued scan was found on this device yet. Scan a leaf photo on the scan page and tap “Queue scan for offline sync” — then I can explain that result here.",
      { action: { type: "navigate", href: "/scan" } });
  }

  /* Diagnosis from description: never. Redirect to the real model. */
  if (intent.diagnose && (!top || top.score < 6)) {
    return reply(lang === "ur"
      ? "Main text description se diagnosis nahi kar sakta — ghalat andaza fasal ko nuqsan pohncha sakta hai. Ek patte ki saaf tasveer scan page par upload karen; model wahan asal tasveer par chalta hai aur kam confidence par dobara tasveer maangta hai. Agar alamat tezi se phail rahi hain to local agriculture expert ko bhi dikhayen."
      : "I cannot diagnose from a text description — a wrong guess can harm your crop. Upload a clear photo of one leaf on the scan page; the model runs on the real photo there and asks for a retake when it is not confident. If symptoms are spreading fast, also show a local agriculture expert.",
      { action: { type: "navigate", href: "/scan" } });
  }

  /* Ambiguous disease name shared by two crops (e.g. "late blight"
   * = tomato AND potato, same pathogen): answer for both instead of
   * silently picking one. */
  if (top && second && top.score >= 4 && Math.abs(top.score - second.score) <= 2 &&
      top.entry.condition === second.entry.condition && top.entry.crop !== second.entry.crop) {
    const [a, b] = top.entry.crop === "Tomato" || second.entry.crop !== "Tomato"
      ? [top.entry, second.entry]
      : [second.entry, top.entry];
    const shared = a.prevention.slice(0, 4).map((s) => `• ${s}`).join("\n");
    const answer = lang === "ur"
      ? `${a.condition} ${a.crop} aur ${b.crop} dono ko lagti hai — wajah aik hi hai: ${a.pathogen || b.pathogen}. ${a.summaryUr}\n\nBachao (dono faslon ke liye):\n${UR_TYPE_GUIDANCE[a.type].map((g) => `• ${g}`).join("\n")}\n\n${DOSAGE_NOTE_UR}\n\nApni fasal ka naam likh kar poochhen to usi ki tafseel dunga.`
      : `${a.condition} affects both ${a.crop} and ${b.crop} — same cause: ${a.pathogen || b.pathogen}. It spreads fast in cool, wet weather, so prevention matters more than cure.\n\nPrevention (both crops):\n${shared}\n\nFirst signs: ${a.symptoms[0]}\n\n${DOSAGE_NOTE_EN}\n\nAsk with your crop name (e.g. "tomato ${a.condition.toLowerCase()}") for crop-specific detail.`;
    return reply(answer, {
      matchedLabel: a.label,
      sources: a.sources,
      suggestions: lang === "ur"
        ? [`Tamatar ${a.condition.toLowerCase()} ka ilaaj batao`, `Aalu ${a.condition.toLowerCase()} ki nishaniyan`, "Mera last scan samjhao"]
        : [`How do I treat tomato ${a.condition.toLowerCase()}?`, `What are the symptoms of potato ${a.condition.toLowerCase()}?`, "Explain my last scan"],
    });
  }

  /* Strong KB match. */
  if (top && top.score >= 4 && (!second || top.score > second.score || top.score >= 8)) {
    return reply(entryAnswer(top.entry, intent, lang), {
      matchedLabel: top.entry.label,
      sources: top.entry.sources,
      suggestions: suggestionsFor(top.entry, lang),
    });
  }

  /* Crop named but disease unclear: list that crop's classes. */
  const cropHit = CROP_ALIASES.find((c) => c.terms.some((t) => q.includes(t)));
  if (cropHit) {
    const entries = entriesForCrop(cropHit.crop);
    const names = entries.map((e) => e.condition).join(", ");
    return reply(lang === "ur"
      ? `${cropHit.crop} ke liye knowledge base mein yeh classes hain: ${names}. Konsi bimari ke baray mein poochhna hai? Ya patte ki tasveer scan karen taake model pehchan karay — main description se diagnosis nahi karta.`
      : `For ${cropHit.crop}, the knowledge base covers: ${names}. Which one do you want to know about? Or scan a leaf photo so the model identifies it — I do not diagnose from a description.`,
      { suggestions: entries.slice(0, 3).map((e) => (lang === "ur" ? `${e.label} ka ilaaj batao` : `How do I treat ${e.label}?`)) });
  }

  /* Honest don't-know. */
  return reply(lang === "ur"
    ? `Yeh mujhe knowledge base mein nahi mila, is liye andaza nahi lagaunga. Main ${KB_LABELS.length} PlantVillage classes (tamatar, aalu, makai, seb, angoor, santra waghera) ki bimariyon, un ki nishaniyon, bachao aur ghair-chemical controls ke baray mein bata sakta hun. Bimari ka naam likh kar poochhen, apna last scan samjhne ko kahen, ya patte ki tasveer scan karen.`
    : `I could not find that in the knowledge base, so I will not guess. I can explain the ${KB_LABELS.length} PlantVillage classes (tomato, potato, corn, apple, grape, orange and more) — symptoms, prevention and non-chemical controls. Ask with a disease name, ask me to explain your last scan, or scan a leaf photo.`);
}

/* Dosage/diagnosis patterns that must never appear in LLM output.
 * Deliberately broad: the KB answer being rephrased contains no
 * chemical amounts, so a false positive only costs the rephrase
 * (the KB answer is used instead), never safety. */
const DOSAGE_OUTPUT_PATTERNS = [
  /\b\d+(\.\d+)?\s*(ml|g|kg|litre|liter|l)\s*(\/|per)\s*(acre|kanal|marla|hectare|litre|liter|l|tank)\b/i,
  /\b\d+(\.\d+)?\s*(ml|cc|grams?|kg|tablespoons?|teaspoons?|tbsp|tsp)\b/i,
  /\b\d+(\.\d+)?\s*(litres?|liters?)\s+(of\s+)?(water|spray|solution)\b/i,
  /\b(per|har)\s+(acre|kanal|marla|hectare|tank)\b/i,
  /\b(every|har)\s+\d+\s*(days?|din|weeks?)\b/i,
  /\b\d+\s*(sprays?|applications?)\b/i,
  /\brepeat\s+(after|in)\s+\d+/i,
  /\byour\s+(plant|crop|leaf|leaves)\s+(has|have|is\s+suffering)\b/i,
  /\bdiagnosis\s+is\b/i,
];

/* Optional Groq rephrasing: KB facts in, simpler wording out. Any
 * failure returns null and the caller keeps the KB answer. */
async function groqRephrase({ message, lang, kbAnswer }) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0, /* rephrase-only: deterministic, no creative additions */
        max_tokens: 700,
        messages: [
          {
            role: "system",
            content:
              "You explain crop-health knowledge-base content in simple language for a farmer. " +
              `Reply in ${lang === "ur" ? "Roman Urdu (Urdu written in Latin script, never Urdu/Arabic script)" : "simple English"}. ` +
              "Use ONLY the facts in the KNOWLEDGE BASE ANSWER below. Never add chemical dosage, product names/rates, spray intervals, or new facts. " +
              "Never diagnose the user's plant. Keep the expert-confirmation and dosage-honesty points. Keep it under 220 words, plain text with short bullet lines starting with •.",
          },
          {
            role: "user",
            content: `USER QUESTION: ${message}\n\nKNOWLEDGE BASE ANSWER:\n${kbAnswer}`,
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    const text = body?.choices?.[0]?.message?.content?.trim();
    if (!text || text.length < 40 || text.length > 4000) return null;
    /* Guardrail: reject output that smuggles in a dosage-like rate,
     * a spray schedule, or a diagnosis claim. The KB contains no
     * dosage, so any amount+unit in the rephrase is invented. On
     * rejection the caller keeps the verbatim KB answer. */
    if (DOSAGE_OUTPUT_PATTERNS.some((re) => re.test(text))) return null;
    return text;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request) {
  const rl = rateLimit(request, "chat", { limit: 60, windowMs: 60_000 });
  if (rl.limited) return tooManyRequests(rl.retryAfterSec, "Too many chat requests from this connection. Please wait a moment and try again.");
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request", message: "Request body must be JSON." }, { status: 400 });
  }
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE) {
    return Response.json(
      { error: "bad_request", message: `message is required and must be 1..${MAX_MESSAGE} characters.` },
      { status: 400 }
    );
  }
  const lang = body?.lang === "ur" ? "ur" : "en";
  let context = null;
  if (body?.context && typeof body.context.label === "string" && body.context.label.length <= 120) {
    const confidence =
      typeof body.context.confidence === "number" && body.context.confidence >= 0 && body.context.confidence <= 1
        ? body.context.confidence
        : undefined;
    context = { label: body.context.label, confidence };
  }
  /* history is accepted for contract compatibility (a future chatbot
   * swap may use it) but the KB answerer is stateless; cap it so a
   * huge payload cannot be pushed through this route. */
  if (Array.isArray(body?.history) && body.history.length > MAX_HISTORY * 4) {
    return Response.json({ error: "bad_request", message: "history is too long." }, { status: 400 });
  }

  const result = buildKbAnswer({ message, lang, context });

  /* Only rephrase substantive KB answers, never navigation/fallbacks
   * and never a dosage refusal (returned verbatim). */
  const skipRephrase = result.dosageRefusal;
  delete result.dosageRefusal;
  if (!skipRephrase && result.matchedLabel && KB[result.matchedLabel]) {
    const rephrased = await groqRephrase({ message, lang, kbAnswer: result.answer });
    if (rephrased) {
      result.answer = rephrased;
      result.source = "kb+groq";
    }
  }
  return Response.json(result);
}

export async function GET() {
  return Response.json({
    ready: true,
    kbClasses: KB_LABELS.length,
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    note: "POST { message, lang?, context? } — KB-grounded answers; Groq only rephrases KB content when GROQ_API_KEY is set.",
  });
}
