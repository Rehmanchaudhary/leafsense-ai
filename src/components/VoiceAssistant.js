"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const REPLIES = [
  { keys: ["scan", "leaf", "photo", "tasveer", "patta"], go: "/scan",
    en: "Opening the leaf scan page. Upload a clear leaf photo there.",
    ur: "Leaf scan page khol raha hun. Wahan saaf patte ki tasveer upload karen." },
  { keys: ["dashboard", "history", "report"], go: "/dashboard",
    en: "Opening your dashboard with scan history and outbreak risk.",
    ur: "Dashboard khol raha hun, jahan scan history aur outbreak risk milega." },
  { keys: ["rover", "robot", "greenhouse", "scout"], go: "/scout",
    en: "Opening the robotic scout simulation. The rover scans plant rows and flags infected plants on the map.",
    ur: "Robotic scout simulation khol raha hun. Rover plant rows scan karke infected plants map par mark karta hai." },
  { keys: ["treatment", "ilaaj", "dawai", "medicine", "spray"],
    en: "Treatment advice will come from the verified treatment knowledge base once the vision model is connected. No dosage is shown until that is live, so nothing unsafe is recommended.",
    ur: "Ilaaj ki maloomat verified treatment knowledge base se ayegi jab vision model connect ho jayega. Us se pehle koi dosage nahi dikhai jati taake ghalat mashwara na mile." },
  { keys: ["offline", "internet", "net nahi"],
    en: "The plan is on-device inference: the model will run in your browser, so scans work without internet and sync when you reconnect.",
    ur: "Plan on-device inference ka hai: model browser mein chalega, is liye scan baghair internet ke hoga aur connection ane par sync ho jayega." },
  { keys: ["hello", "salam", "assalam", "hi"],
    en: "Hello! Ask me to open the scan page, the dashboard, or the robotic scout.",
    ur: "Assalam-o-Alaikum! Mujh se scan page, dashboard ya robotic scout kholne ko kahen." },
];

export default function VoiceAssistant() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState("en-US");
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [input, setInput] = useState("");
  const [log, setLog] = useState([
    { from: "bot", text: "Voice assistant ready. Tap the mic and speak, or type below. / Mic dabayen aur bolen, ya neeche likhen." },
  ]);
  const recRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupported(Boolean(SR));
  }, []);

  const speak = (text) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "ur-PK" ? "ur-PK" : "en-US";
      u.rate = 0.98;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch { /* TTS unavailable: text reply still shown */ }
  };

  const handle = (raw) => {
    const text = raw.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    const hit = REPLIES.find((r) => r.keys.some((k) => lower.includes(k)));
    const reply = hit
      ? (lang === "ur-PK" ? hit.ur : hit.en)
      : (lang === "ur-PK"
          ? "Samajh nahi aya. Scan, dashboard ya robotic scout keh kar dekhen."
          : "I did not catch that. Try asking for the scan page, dashboard, or robotic scout.");
    setLog((l) => [...l, { from: "user", text }, { from: "bot", text: reply }]);
    speak(reply);
    if (hit?.go) setTimeout(() => router.push(hit.go), 700);
  };

  const listen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    if (listening) { recRef.current?.stop(); return; }
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = false;
    rec.onresult = (e) => handle(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <>
      {open && (
        <div className="voice-panel" role="dialog" aria-label="Voice assistant">
          <h3>🎙️ Voice Assistant</h3>
          <p className="sub">
            {supported
              ? "Speak in English or Urdu (Chrome/Edge recommended). Replies are spoken back where a voice is available."
              : "Speech recognition is not available in this browser — type your request below instead."}
          </p>
          <div className="lang-toggle">
            <button className={lang === "en-US" ? "on" : ""} onClick={() => setLang("en-US")}>English</button>
            <button className={lang === "ur-PK" ? "on" : ""} onClick={() => setLang("ur-PK")}>Roman Urdu / Urdu</button>
          </div>
          <div className="voice-log">
            {log.map((m, i) => <div key={i} className={`msg ${m.from}`}>{m.text}</div>)}
          </div>
          <div className="voice-row">
            <button className="btn small" onClick={listen} disabled={!supported}>
              {listening ? "■ Stop" : "🎤 Speak"}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { handle(input); setInput(""); } }}
              placeholder="Type a command…"
              aria-label="Type a command"
            />
            <button className="btn small ghost" onClick={() => { handle(input); setInput(""); }}>Send</button>
          </div>
        </div>
      )}
      <button
        className={`voice-fab ${listening ? "listening" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-label="Toggle voice assistant"
        title="Voice assistant"
      >🎙️</button>
    </>
  );
}
