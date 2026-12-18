"use client";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Mic } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getKbEntry } from "@/lib/kb";

/* Voice assistant panel — SEPARATE from the text chatbot
 * (AssistantPanel). Speak a question, hear the answer spoken aloud
 * and shown as text. Same backend contract: POST /api/chat
 * ({ message, lang, context }). Never diagnoses by voice and never
 * gives chemical dosage — the model diagnoses, this explains.
 * Navigation commands ("open scan page" etc.) come back as
 * action: { type: "navigate", href } from /api/chat.
 * Typed input is only a labelled fallback when speech recognition
 * is unavailable in this browser. Language persists in
 * localStorage "assistantLang" (shared with the chatbot).
 */

const STRINGS = {
  en: {
    title: "Voice Assistant",
    sub: "Tap the mic and ask about a disease, its treatment, or say \u201Copen the scan page\u201D. I never diagnose by voice and never give chemical dosage.",
    tapToSpeak: "Tap to speak",
    listening: "■ Listening… tap to stop",
    thinking: "Thinking…",
    youSaid: "You said",
    fallbackLabel: "Speech recognition is not available in this browser — type your question instead (Chrome/Edge recommended for voice):",
    placeholder: "Type your question…",
    ask: "Ask",
    lastScan: (label) => `Last scan on this device: ${label}`,
    noScan: "No queued scan on this device yet — scan a leaf first, then ask me to explain it.",
    offline: "I could not reach the chat service (you may be offline). Leaf scanning still works offline on the scan page.",
    stopSpeaking: "■ Stop speaking",
    chips: ["Explain my last scan", "How do I prevent late blight?", "What is today's outbreak risk?", "How does the offline model work?", "Open the scan page"],
  },
  ur: {
    title: "Voice Assistant",
    sub: "Mic dabaa kar bimari ya ilaaj ke baray mein poochhen, ya kahen \u201Cscan page kholo\u201D. Main voice se diagnosis nahi karta aur chemical dosage nahi deta.",
    tapToSpeak: "Bolne ke liye dabayen",
    listening: "■ Sun raha hun… rokne ke liye dabayen",
    thinking: "Soch raha hun…",
    youSaid: "Aap ne kaha",
    fallbackLabel: "Is browser mein speech recognition available nahi — sawal likh kar poochhen (voice ke liye Chrome/Edge behtar hai):",
    placeholder: "Apna sawal likhen…",
    ask: "Poochhen",
    lastScan: (label) => `Is device ka last scan: ${label}`,
    noScan: "Is device par abhi koi queued scan nahi — pehle patta scan karen, phir mujh se us ki wazahat sunen.",
    offline: "Chat service tak rasai nahi ho saki (shayad aap offline hain). Leaf scan offline bhi scan page par chalta hai.",
    stopSpeaking: "■ Awaz band karen",
    chips: ["Mera last scan samjhao", "Late blight se bachao kaise karen?", "Aaj outbreak risk kya hai?", "Offline model kaise kaam karta hai?", "Scan page kholo"],
  },
};

function readLastScan() {
  try {
    const queue = JSON.parse(localStorage.getItem("scanQueue") || "[]");
    if (!Array.isArray(queue)) return null;
    const hit = queue.find((q) => q?.diagnosis?.label);
    return hit
      ? { label: hit.diagnosis.label, confidence: hit.diagnosis.confidence, at: hit.at || null }
      : null;
  } catch {
    return null;
  }
}

export default function VoiceAssistant({ open, onClose }) {
  const router = useRouter();
  const [lang, setLang] = useState("en");
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [heard, setHeard] = useState("");
  const [answer, setAnswer] = useState("");
  const [typed, setTyped] = useState("");
  const [lastScan, setLastScan] = useState(null);
  const recRef = useRef(null);
  const t = STRINGS[lang];

  useEffect(() => {
    const onLang = (e) => { if (e.detail === "en" || e.detail === "ur") setLang(e.detail); };
    window.addEventListener("leafsense-lang", onLang);
    return () => window.removeEventListener("leafsense-lang", onLang);
  }, []);
  useEffect(() => {
    setSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    try {
      const saved = localStorage.getItem("assistantLang");
      if (saved === "ur" || saved === "en") setLang(saved);
    } catch { /* storage unavailable */ }
    setLastScan(readLastScan());
  }, []);

  useEffect(() => { if (open) setLastScan(readLastScan()); }, [open]);

  useEffect(() => () => {
    try { recRef.current?.stop(); } catch { /* noop */ }
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
  }, []);

  const chooseLang = (next) => {
    setLang(next);
    try { localStorage.setItem("assistantLang", next); } catch { /* noop */ }
  };

  const speak = useCallback((text) => {
    try {
      const clean = text.replace(/[•🌿💊🎙️💬]/g, "").slice(0, 900);
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = lang === "ur" ? "ur-PK" : "en-US";
      u.rate = 0.98;
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch { /* TTS unavailable: answer still shown as text */ }
  }, [lang]);

  const ask = useCallback(async (raw) => {
    const message = String(raw || "").trim().slice(0, 500);
    if (!message || busy) return;
    setHeard(message);
    setAnswer("");
    setBusy(true);
    const scan = readLastScan();
    setLastScan(scan);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          lang,
          context: scan ? { label: scan.label, confidence: scan.confidence } : null,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.answer) throw new Error(body?.message || "chat_failed");
      setAnswer(body.answer);
      speak(body.answer);
      if (body.action?.type === "navigate" && body.action.href) {
        setTimeout(() => { onClose(); router.push(body.action.href); }, 1600);
      }
    } catch {
      const entry = scan ? getKbEntry(scan.label) : null;
      const text = entry
        ? `${t.offline}\n\n${entry.label}: ${lang === "ur" ? entry.summaryUr : entry.controls.join(" ")}`
        : t.offline;
      setAnswer(text);
      speak(text);
    } finally {
      setBusy(false);
    }
  }, [busy, lang, onClose, router, speak, t]);

  const listen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    if (listening) { recRef.current?.stop(); return; }
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
    const rec = new SR();
    rec.lang = lang === "ur" ? "ur-PK" : "en-US";
    rec.interimResults = false;
    rec.onresult = (e) => ask(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { setListening(false); }
  };


  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent side="right" className="lx-chat-sheet" aria-describedby={undefined}>
        <ScrollArea className="lx-voice-scroll"><div className="grid gap-1 pr-3">
      <SheetHeader className="lx-chat-head">
        <div className="flex items-center gap-3">
          <Avatar className="size-11"><AvatarFallback className="bg-[#123b27] text-white"><Mic size={19} /></AvatarFallback></Avatar>
          <SheetTitle className="text-xl font-bold text-[#17261c]">{t.title}</SheetTitle>
        </div>
        <SheetDescription className="text-left text-[#718075] leading-relaxed">{t.sub}</SheetDescription>
      </SheetHeader>

      <div className="lang-toggle" role="group" aria-label="Language">
        <button className={lang === "en" ? "on" : ""} onClick={() => chooseLang("en")} aria-pressed={lang === "en"}>English</button>
        <button className={lang === "ur" ? "on" : ""} onClick={() => chooseLang("ur")} aria-pressed={lang === "ur"}>Roman Urdu</button>
      </div>

      <p style={{ fontSize: 12.5, color: "#718075", marginBottom: 10 }}>
        {lastScan ? t.lastScan(lastScan.label) : t.noScan}
      </p>

      {supported ? (
        <button
          className={`btn ${listening ? "listening-pulse" : ""}`}
          onClick={listen}
          disabled={busy}
          aria-label={listening ? t.listening : t.tapToSpeak}
          aria-pressed={listening}
          style={{ width: "100%", justifyContent: "center", padding: "14px 18px", fontSize: 16 }}
        >
          {listening ? t.listening : t.tapToSpeak}
        </button>
      ) : (
        <div>
          <p style={{ fontSize: 12.5, color: "#718075", marginBottom: 8 }}>{t.fallbackLabel}</p>
          <div className="voice-row">
            <input
              value={typed}
              maxLength={500}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { ask(typed); setTyped(""); } }}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
            />
            <button
              className="btn small ghost"
              onClick={() => { ask(typed); setTyped(""); }}
              disabled={busy || !typed.trim()}
            >
              {t.ask}
            </button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "12px 0" }}>
        {t.chips.map((chip) => (
          <button
            key={chip}
            onClick={() => ask(chip)}
            disabled={busy}
            style={{
              padding: "6px 11px", borderRadius: 999, cursor: "pointer",
              border: "1px solid #d8ded0", background: "#ffffff",
              color: "#123b27", fontSize: 12.5, fontWeight: 600,
            }}
          >
            {chip}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {heard && (
          <div className="msg user" style={{ marginBottom: 8 }}>
            <b>{t.youSaid}:</b> {heard}
          </div>
        )}
        {busy && <div className="msg bot">{t.thinking}</div>}
        {answer && (
          <div className="msg bot" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {answer}
          </div>
        )}
      </div>

      {speaking && (
        <button
          className="btn small ghost"
          onClick={() => { try { window.speechSynthesis?.cancel(); } catch { /* noop */ } setSpeaking(false); }}
          style={{ marginTop: 12, alignSelf: "flex-start" }}
        >
          {t.stopSpeaking}
        </button>
      )}
        </div></ScrollArea>
      </SheetContent>
    </Sheet>
  );
}