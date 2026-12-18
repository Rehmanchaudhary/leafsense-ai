"use client";
import Link from "next/link";
import { Leaf, Mic, ScanLine } from "lucide-react";
import { useSitePreferences } from "@/components/SitePreferences";

/* Dark forest-green footer. Every link targets a real existing route or
 * a real in-page action (voice assistant); no invented social accounts,
 * documentation, or contact destinations. */
const STRINGS = {
  en: {
    blurb: "On-device leaf disease detection with verified treatment guidance — in English and Urdu, even offline. Low-confidence scans are rejected, never guessed.",
    explore: "Explore", platform: "Platform", resources: "Resources",
    scanner: "Leaf Scanner", lab: "AI Lab", scout: "Robotic Scout", weather: "Weather Risk",
    farmer: "Farmer Mode", voice: "Voice Assistant", confidence: "Confidence Gate", expert: "Expert Review",
    reports: "Scan Reports", dashboard: "Farmer Dashboard", signIn: "Sign In", scanCta: "Scan a Leaf",
    honesty: "Disease detection runs on-device in your browser. The robotic scout is a labelled simulation; no physical robot is connected.",
    rights: "LeafSense AI — Intelligent Crop Health & Robotic Scouting Platform",
  },
  ur: {
    blurb: "آلہ پر ہی پتے کی بیماری کی شناخت اور تصدیق شدہ علاج کی رہنمائی — اردو اور انگریزی میں، آف لائن بھی۔ کم اعتماد والے اسکین مسترد کر دیے جاتے ہیں، اندازہ نہیں لگایا جاتا۔",
    explore: "دریافت کریں", platform: "پلیٹ فارم", resources: "وسائل",
    scanner: "لیف اسکینر", lab: "اے آئی لیب", scout: "روبوٹک اسکاؤٹ", weather: "موسم کا خطرہ",
    farmer: "کسان موڈ", voice: "وائس اسسٹنٹ", confidence: "اعتماد کی حد", expert: "ماہر جائزہ",
    reports: "اسکین رپورٹس", dashboard: "کسان ڈیش بورڈ", signIn: "سائن ان", scanCta: "پتا اسکین کریں",
    honesty: "بیماری کی شناخت آپ کے براؤزر میں آلہ پر ہی ہوتی ہے۔ روبوٹک اسکاؤٹ ایک واضح لیبل شدہ سمیولیشن ہے؛ کوئی اصل روبوٹ منسلک نہیں۔",
    rights: "لیف سینس اے آئی — ذہین فصل صحت اور روبوٹک اسکاؤٹنگ پلیٹ فارم",
  },
};

export default function Footer() {
  const { lang, farmerMode, setFarmerMode } = useSitePreferences();
  const t = STRINGS[lang];
  const openVoice = () => window.dispatchEvent(new CustomEvent("leafsense-open-voice"));

  return (
    <footer className="ls-footer" dir={lang === "ur" ? "rtl" : "ltr"}>
      <div className="ls-wrap ls-footer-grid">
        <div className="ls-footer-brand">
          <Link href="/" className="ls-brand ls-brand-light" dir="ltr" aria-label="LeafSense AI — home">
            <span className="ls-brand-mark" aria-hidden="true"><Leaf size={20} strokeWidth={2.4} /></span>
            <span className="ls-brand-word">LEAFSENSE <em>AI</em></span>
          </Link>
          <p>{t.blurb}</p>
          <Link href="/scan" className="ls-btn ls-btn-lime">
            <ScanLine size={17} aria-hidden="true" /> {t.scanCta}
          </Link>
        </div>

        <nav className="ls-footer-col" aria-label={t.explore}>
          <h3>{t.explore}</h3>
          <Link href="/scan">{t.scanner}</Link>
          <Link href="/ai-lab">{t.lab}</Link>
          <Link href="/scout">{t.scout}</Link>
          <Link href="/dashboard">{t.weather}</Link>
        </nav>

        <nav className="ls-footer-col" aria-label={t.platform}>
          <h3>{t.platform}</h3>
          <button type="button" aria-pressed={farmerMode} onClick={() => setFarmerMode(!farmerMode)}>{t.farmer}</button>
          <button type="button" onClick={openVoice}><Mic size={15} aria-hidden="true" /> {t.voice}</button>
          <Link href="/ai-lab">{t.confidence}</Link>
          <Link href="/reports">{t.expert}</Link>
        </nav>

        <nav className="ls-footer-col" aria-label={t.resources}>
          <h3>{t.resources}</h3>
          <Link href="/reports">{t.reports}</Link>
          <Link href="/dashboard">{t.dashboard}</Link>
          <Link href="/auth">{t.signIn}</Link>
          <Link href="/ai-lab">{t.lab}</Link>
        </nav>
      </div>

      <div className="ls-wrap ls-footer-bottom">
        <div className="ls-footer-meta">
          <span>{t.rights}</span>
          <span className="ls-footer-honesty">{t.honesty}</span>
        </div>
        <span className="ls-dev-pill" dir="ltr">
          <span className="ls-dev-pill-text">Developed by Rehman Chaudhary</span>
        </span>
      </div>
    </footer>
  );
}
