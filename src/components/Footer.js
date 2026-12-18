"use client";
import Link from "next/link";
import { Mic, ScanLine, Sprout } from "lucide-react";
import { useSitePreferences } from "@/components/SitePreferences";

export default function Footer() {
  const { lang, toggleFarmerMode } = useSitePreferences();
  const urdu = lang === "ur";
  const openVoice = () => window.dispatchEvent(new CustomEvent("leafsense-open-voice"));
  return (
    <footer className="lx-footer" dir={urdu ? "rtl" : "ltr"}>
      <span className="lx-ghost lx-ghost-footer" aria-hidden="true">LeafSense</span>
      <img className="lx-footer-branch" src="/images/branch-pano.webp" alt="" aria-hidden="true" width="2000" height="857" loading="lazy" />
      <div className="lx-wrap lx-footer-grid">
        <div className="lx-footer-brand">
          <Link href="/" className="lx-brand lx-brand-light" dir="ltr">
            <span className="lx-brand-mark"><Sprout size={19} aria-hidden="true" /></span>
            <span>LeafSense<em>AI</em></span>
          </Link>
          <p>{urdu
            ? "پودے لگانے سے فصل تک، آلہ پر موجود اے آئی کے ساتھ فصل صحت کی رہنمائی۔"
            : "Helping farmers with AI-powered crop-health insight, from planting to harvest."}</p>
          <Link href="/scan" className="lx-scan-btn"><ScanLine size={16} aria-hidden="true" /> {urdu ? "پتہ اسکین کریں" : "Scan a Leaf"}</Link>
        </div>
        <nav className="lx-footer-cols" aria-label="Footer">
          <div>
            <h3>{urdu ? "دریافت" : "Explore"}</h3>
            <Link href="/scan">{urdu ? "لیف اسکینر" : "Leaf Scanner"}</Link>
            <Link href="/ai-lab">{urdu ? "اے آئی لیب" : "AI Lab"}</Link>
            <Link href="/scout">{urdu ? "روبوٹک اسکاؤٹ" : "Robotic Scout"}</Link>
            <Link href="/dashboard">{urdu ? "موسم کا خطرہ" : "Weather Risk"}</Link>
          </div>
          <div>
            <h3>{urdu ? "پلیٹ فارم" : "Platform"}</h3>
            <button type="button" onClick={toggleFarmerMode}>{urdu ? "کسان موڈ" : "Farmer Mode"}</button>
            <button type="button" onClick={openVoice}><Mic size={14} aria-hidden="true" /> {urdu ? "وائس اسسٹنٹ" : "Voice Assistant"}</button>
            <Link href="/ai-lab">{urdu ? "اعتماد کی حد" : "Confidence Gate"}</Link>
            <Link href="/reports">{urdu ? "ماہر جائزہ" : "Expert Review"}</Link>
          </div>
          <div>
            <h3>{urdu ? "وسائل" : "Resources"}</h3>
            <Link href="/reports">{urdu ? "اسکین رپورٹس" : "Scan Reports"}</Link>
            <Link href="/dashboard">{urdu ? "کسان ڈیش بورڈ" : "Farmer Dashboard"}</Link>
            <Link href="/auth">{urdu ? "سائن ان" : "Sign In"}</Link>
            <Link href="/ai-lab">{urdu ? "ماڈل شفافیت" : "Model Transparency"}</Link>
          </div>
        </nav>
      </div>
      <div className="lx-wrap lx-footer-bottom">
        <p>© 2026 LeafSense AI — {urdu
          ? "تشخیص آلہ پر چلتی ہے؛ اسکاؤٹ لیبل شدہ سمیولیشن ہے۔"
          : "Detection runs on-device; the scout is a labelled simulation."}</p>
        <span className="lx-dev-pill"><span>Developed by Rehman Chaudhary</span></span>
      </div>
    </footer>
  );
}
