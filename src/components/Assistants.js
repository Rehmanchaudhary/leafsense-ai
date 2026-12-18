"use client";
import { useEffect, useState } from "react";
import AssistantPanel from "@/components/AssistantPanel";
import VoiceAssistant from "@/components/VoiceAssistant";
import { MessageCircle, Mic } from "lucide-react";

/* Two separate assistants, both available on every page:
 *  - 💬 Chatbot (AssistantPanel): text-only chat
 *  - 🎙️ Voice assistant (VoiceAssistant): speak + spoken answers
 * Only one panel open at a time; Esc closes whichever is open.
 */
export default function Assistants() {
  const [openPanel, setOpenPanel] = useState(null); // "chat" | "voice" | null

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpenPanel(null); };
    const onOpenVoice = () => setOpenPanel("voice");
    const onOpenChat = () => setOpenPanel("chat");
    window.addEventListener("keydown", onKey);
    window.addEventListener("leafsense-open-voice", onOpenVoice);
    window.addEventListener("leafsense-open-chat", onOpenChat);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("leafsense-open-voice", onOpenVoice);
      window.removeEventListener("leafsense-open-chat", onOpenChat);
    };
  }, []);

  const toggle = (panel) =>
    setOpenPanel((current) => (current === panel ? null : panel));

  return (
    <>
      <AssistantPanel open={openPanel === "chat"} onClose={() => setOpenPanel(null)} />
      <VoiceAssistant open={openPanel === "voice"} onClose={() => setOpenPanel(null)} />
      <div className="assistant-fabs">
        <button
          className={`assistant-fab ${openPanel === "voice" ? "active" : ""}`}
          onClick={() => toggle("voice")}
          aria-label={openPanel === "voice" ? "Close voice assistant" : "Open voice assistant"}
          aria-expanded={openPanel === "voice"}
          aria-haspopup="dialog"
          title="Voice assistant"
        >
          <Mic size={20} aria-hidden="true" />
          <span className="assistant-fab-label">Voice</span>
        </button>
        <button
          className={`assistant-fab ${openPanel === "chat" ? "active" : ""}`}
          onClick={() => toggle("chat")}
          aria-label={openPanel === "chat" ? "Close chatbot" : "Open chatbot"}
          aria-expanded={openPanel === "chat"}
          aria-haspopup="dialog"
          title="Chatbot"
        >
          <MessageCircle size={20} aria-hidden="true" />
          <span className="assistant-fab-label">Chat</span>
        </button>
      </div>
    </>
  );
}
