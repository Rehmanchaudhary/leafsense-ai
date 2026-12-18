"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getKbEntry } from "@/lib/kb";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SendHorizonal, Sprout } from "lucide-react";

/* Crop-health CHATBOT panel: text-only chat, English / Roman Urdu,
 * on every page. Voice lives in the separate VoiceAssistant panel;
 * Assistants.js owns which panel is open (only one at a time).
 *
 * CLEAN SEAM: every chat turn goes through POST /api/chat only
 * ({ message, lang, context } -> { answer, matchedLabel, sources,
 * suggestions, action, disclaimer }). To swap in a different chatbot
 * later, replace src/app/api/chat/route.js — this component needs no
 * changes as long as the contract holds. The only local knowledge
 * used here is an offline fallback summary for the last scan if the
 * fetch itself fails.
 *
 * Latest scan context: localStorage "scanQueue" (written by /scan when
 * the user queues a scan; newest first, items may carry
 * diagnosis: { label, confidence }). Language choice persists in
 * localStorage "assistantLang".
 */

const STRINGS = {
  en: {
    title: "Crop Health Chatbot",
    sub: "Ask about a named disease, its treatment or prevention — or ask me to explain your last scan. I never diagnose from text and never give chemical dosage.",
    placeholder: "Ask about a disease or treatment…",
    send: "Send",
    typing: "Assistant is typing…",
    lastScan: (label) => `Last scan on this device: ${label}`,
    noScan: "No queued scan on this device yet — scan a leaf and queue it to get an explanation here.",
    chips: [
      "My tomato leaves have black spots — what could it be?",
      "How do I prevent late blight?",
      "Explain my last scan",
      "What is today's outbreak risk?",
      "How does the offline model work?",
    ],
    offline: "I could not reach the chat service (you may be offline). Leaf scanning still works offline on the scan page.",
    sources: "Sources",
  },
  ur: {
    title: "Fasal Sehat Chatbot",
    sub: "Kisi bimari ka naam likh kar us ke ilaaj ya bachao ke baray mein poochhen — ya apna last scan samjhne ko kahen. Main text se diagnosis nahi karta aur chemical dosage nahi deta.",
    placeholder: "Bimari ya ilaaj ke baray mein poochhen…",
    send: "Bhejen",
    typing: "Assistant likh raha hai…",
    lastScan: (label) => `Is device ka last scan: ${label}`,
    noScan: "Is device par abhi koi queued scan nahi — patta scan karke queue karen, phir yahan us ki wazahat milegi.",
    chips: [
      "Mere tamatar ke patton par kalay dhabbay hain — yeh kya ho sakta hai?",
      "Late blight se bachao kaise karen?",
      "Mera last scan samjhao",
      "Aaj outbreak risk kya hai?",
      "Offline model kaise kaam karta hai?",
    ],
    offline: "Chat service tak rasai nahi ho saki (shayad aap offline hain). Leaf scan offline bhi scan page par chalta hai.",
    sources: "Sources",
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

let msgId = 0;
const nextId = () => ++msgId;

export default function AssistantPanel({ open, onClose }) {
  const router = useRouter();
  const [lang, setLang] = useState("en");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [log, setLog] = useState([]);
  const inputRef = useRef(null);
  const logRef = useRef(null);
  const revealRef = useRef(null);
  const t = STRINGS[lang];

  useEffect(() => {
    const onLang = (e) => { if (e.detail === "en" || e.detail === "ur") setLang(e.detail); };
    window.addEventListener("leafsense-lang", onLang);
    return () => window.removeEventListener("leafsense-lang", onLang);
  }, []);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("assistantLang");
      if (saved === "ur" || saved === "en") setLang(saved);
    } catch { /* storage unavailable */ }
    setLastScan(readLastScan());
  }, []);

  useEffect(() => {
    if (open) {
      setLastScan(readLastScan());
      inputRef.current?.focus();
    }
  }, [open ]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [log, busy]);

  useEffect(() => () => clearInterval(revealRef.current), []);

  const chooseLang = (next) => {
    setLang(next);
    try { localStorage.setItem("assistantLang", next); } catch { /* noop */ }
  };


  /* Progressive reveal so long KB answers feel streamed, not dumped. */
  const revealAnswer = useCallback((full) => {
    const id = nextId();
    setLog((l) => [...l, { id, from: "bot", text: "", full, sources: full.sources, suggestions: full.suggestions, disclaimer: full.disclaimer }]);
    const words = full.answer.split(/(\s+)/);
    let i = 0;
    clearInterval(revealRef.current);
    revealRef.current = setInterval(() => {
      i = Math.min(words.length, i + 6);
      const slice = words.slice(0, i).join("");
      setLog((l) => l.map((m) => (m.id === id ? { ...m, text: slice } : m)));
      if (i >= words.length) clearInterval(revealRef.current);
    }, 24);
  }, []);

  const send = useCallback(async (raw) => {
    const message = String(raw || "").trim().slice(0, 500);
    if (!message || busy) return;
    setInput("");
    setLog((l) => [...l, { id: nextId(), from: "user", text: message }]);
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
          history: log.slice(-6).map((m) => ({ role: m.from === "user" ? "user" : "assistant", text: m.text.slice(0, 300) })),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.answer) throw new Error(body?.message || "chat_failed");
      revealAnswer(body);
      if (body.action?.type === "navigate" && body.action.href) {
        setTimeout(() => { onClose(); router.push(body.action.href); }, 1100);
      }
    } catch {
      /* Offline / service down: honest fallback, plus the last scan's
       * KB summary from the bundled knowledge base if we have one. */
      const entry = scan ? getKbEntry(scan.label) : null;
      const text = entry
        ? `${t.offline}\n\n${entry.label}: ${lang === "ur" ? entry.summaryUr : entry.controls.join(" ")}`
        : t.offline;
      revealAnswer({ answer: text, sources: entry?.sources || [], suggestions: [], disclaimer: null });
    } finally {
      setBusy(false);
    }
  }, [busy, lang, log, onClose, revealAnswer, router, t]);


  const lastBot = [...log].reverse().find((m) => m.from === "bot");
  const chips = lastBot?.suggestions?.length ? lastBot.suggestions : t.chips;

  return (
    <>
      <style>{`
        .ap-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
        .ap-chip{padding:6px 11px;border-radius:999px;border:1px solid rgba(163,230,53,.4);
          background:rgba(163,230,53,.08);color:var(--text,#e7f5e4);cursor:pointer;font-size:12.5px;font-weight:600}
        .ap-chip:hover{border-color:var(--lime,#a3e635);color:var(--lime,#a3e635)}
        .ap-typing{display:inline-flex;gap:4px;align-items:center}
        .ap-typing i{width:7px;height:7px;border-radius:50%;background:var(--lime,#a3e635);
          animation:ap-blink 1s infinite}
        .ap-typing i:nth-child(2){animation-delay:.2s}.ap-typing i:nth-child(3){animation-delay:.4s}
        @keyframes ap-blink{0%,100%{opacity:.25}50%{opacity:1}}
        .ap-msg-text{white-space:pre-wrap;word-break:break-word}
      `}</style>

      <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
        <SheetContent side="right" className="lx-chat-sheet" aria-describedby={undefined}>
          <SheetHeader className="lx-chat-head">
            <div className="flex items-center gap-3">
              <Avatar className="size-11"><AvatarFallback className="bg-[#123b27] text-white"><Sprout size={19} /></AvatarFallback></Avatar>
              <SheetTitle className="text-xl font-bold text-[#17261c]">{t.title}</SheetTitle>
            </div>
            <SheetDescription className="text-left text-[#718075] leading-relaxed">{t.sub}</SheetDescription>
          </SheetHeader>

          <div className="lang-toggle" role="group" aria-label="Language">
            <button className={lang === "en" ? "on" : ""} onClick={() => chooseLang("en")} aria-pressed={lang === "en"}>English</button>
            <button className={lang === "ur" ? "on" : ""} onClick={() => chooseLang("ur")} aria-pressed={lang === "ur"}>Roman Urdu</button>
          </div>

          <p style={{ fontSize: 12.5, color: "#718075", marginBottom: 8 }}>
            {lastScan ? t.lastScan(lastScan.label) : t.noScan}
          </p>

          <ScrollArea className="lx-chat-log" >
            <div ref={logRef} aria-live="polite" className="grid gap-3 pr-3">
            {log.length === 0 && (
              <div className="msg bot">
                <span className="ap-msg-text">
                  {lang === "ur"
                    ? "Assalam-o-Alaikum! Bimari ka naam likhen ya neeche se sawal chunen."
                    : "Hello! Type a disease name or pick a question below."}
                </span>
              </div>
            )}
            {log.map((m) => (
              <div key={m.id} className={`msg ${m.from}`}>
                <span className="ap-msg-text">{m.text}</span>
                {m.from === "bot" && m.text && (
                  <>
                    {m.sources?.length > 0 && (
                      <div style={{ fontSize: 11.5, marginTop: 8, opacity: 0.85 }}>
                        {t.sources}:{" "}
                        {m.sources.map((s, i) => (
                          <span key={s.url}>
                            {i > 0 ? " · " : ""}
                            <a href={s.url} target="_blank" rel="noreferrer" style={{ color: "#168447" }}>
                              {s.name.split(" — ")[0]}
                            </a>
                          </span>
                        ))}
                      </div>
                    )}
                    {m.disclaimer && (
                      <div style={{ fontSize: 11.5, marginTop: 6, opacity: 0.75 }}>{m.disclaimer}</div>
                    )}
                  </>
                )}
              </div>
            ))}
            {busy && (
              <div className="msg bot" aria-label={t.typing}>
                <span className="ap-typing"><i /><i /><i /></span>
              </div>
            )}
            </div>
          </ScrollArea>

          <div className="ap-chips">
            {chips.map((chip) => (
              <button key={chip} className="ap-chip" onClick={() => send(chip)} disabled={busy}>
                {chip}
              </button>
            ))}
          </div>

          <InputGroup className="lx-chat-composer">
            <InputGroupInput
              ref={inputRef}
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") send(input); }}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton variant="default" size="icon-sm" onClick={() => send(input)} disabled={busy || !input.trim()} aria-label={t.send}>
                <SendHorizonal size={16} />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </SheetContent>
      </Sheet>

    </>
  );
}
