"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight, BadgeCheck, Bot, Camera, ChevronDown, CloudSun, FlaskConical,
  Gauge, Leaf, Lock, Mic, Play, Radar, ScanLine, ShieldCheck, Sprout,
  Upload, UserCheck, WifiOff,
} from "lucide-react";
import { useSitePreferences } from "@/components/SitePreferences";

/* LeafSense AI premium landing experience.
 *
 * Honesty rules carried over from the audit: every claim below maps to
 * a real route or verified metric; the robotic scout is labelled a
 * simulation; severity is an experimental discolouration signal, not a
 * clinical grade or segmentation overlay; weather is a transparent
 * outbreak-risk score, not a GO/WAIT gate; expert review is a local
 * preview queue; wheat/rice/cotton/sugarcane are not supported yet.
 *
 * The 3D greenhouse scene is the existing Three.js component
 * (src/components/GreenhouseScene.js). Its internal implementation is
 * untouched; only the surrounding responsive wrapper is new. It stays
 * mounted and visible at every breakpoint, with a poster-style
 * fallback while the chunk loads so the hero is never blank. */
const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), {
  ssr: false,
  loading: () => <ScenePoster />,
});

/* Product video: set NEXT_PUBLIC_LEAFSENSE_VIDEO_URL (or edit this
 * constant) to a real video file/URL when it is ready. While empty,
 * a tasteful placeholder is shown and nothing pretends to play. */
const PRODUCT_VIDEO_URL = process.env.NEXT_PUBLIC_LEAFSENSE_VIDEO_URL || "";
const PRODUCT_VIDEO_POSTER = process.env.NEXT_PUBLIC_LEAFSENSE_VIDEO_POSTER || "";

function ScenePoster() {
  return (
    <div className="ls-scene-poster" role="img" aria-label="Simulated greenhouse with drone and rover scouting crop rows">
      <svg viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ls-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#123a24" /><stop offset="1" stopColor="#0f2a1a" />
          </linearGradient>
          <linearGradient id="ls-cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b6f34a" stopOpacity=".45" /><stop offset="1" stopColor="#b6f34a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="640" height="420" fill="url(#ls-sky)" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path key={i} d={`M ${40 + i * 14} 420 Q 320 ${-30 + i * 8} ${600 - i * 14} 420`} fill="none" stroke="#a5f9c6" strokeOpacity=".35" strokeWidth="2" />
        ))}
        {[0, 1, 2, 3, 4, 5].map((r) => (
          <g key={r}>
            <rect x={70 + r * 8} y={272 + r * 24} width={500 - r * 16} height="12" rx="6" fill="#2e2118" />
            {Array.from({ length: 9 }).map((_, c) => (
              <circle key={c} cx={110 + c * 52 + r * 4} cy={264 + r * 24} r={12 - r} fill={(r * 9 + c) % 13 === 4 ? "#fde047" : "#22a65a"} />
            ))}
          </g>
        ))}
        <polygon points="430,104 362,292 508,292" fill="url(#ls-cone)" />
        <g stroke="#e6f4ea" strokeWidth="5" strokeLinecap="round">
          <line x1="398" y1="90" x2="462" y2="90" /><line x1="430" y1="78" x2="430" y2="104" />
        </g>
        <ellipse cx="392" cy="86" rx="26" ry="6" fill="#b6f34a" opacity=".85" />
        <ellipse cx="468" cy="86" rx="26" ry="6" fill="#b6f34a" opacity=".85" />
        <rect x="408" y="94" width="44" height="20" rx="9" fill="#0f2a1a" stroke="#b6f34a" strokeWidth="2" />
        <g>
          <rect x="150" y="338" width="86" height="32" rx="12" fill="#0f2a1a" stroke="#b6f34a" strokeWidth="2.5" />
          <circle cx="172" cy="376" r="12" fill="#0f2a1a" stroke="#b6f34a" strokeWidth="3" />
          <circle cx="216" cy="376" r="12" fill="#0f2a1a" stroke="#b6f34a" strokeWidth="3" />
          <line x1="193" y1="338" x2="193" y2="306" stroke="#e6f4ea" strokeWidth="4" />
          <circle cx="193" cy="298" r="9" fill="#b6f34a" />
        </g>
      </svg>
      <span className="ls-scene-poster-chip">Drone + rover · simulated scout</span>
    </div>
  );
}

const T = {
  en: {
    eyebrow: "Intelligent Crop Health & AI-Powered Diagnosis",
    h1a: "Grow Smarter.", h1b: "Diagnose Better.",
    lede: "Understand your crop health with on-device AI, confidence-verified diagnosis and actionable field guidance — even offline, in English or Urdu.",
    scan: "Scan a leaf", upload: "Upload a leaf image", lab: "See the AI Lab",
    actionNote: "Opens the real scanner: one clear leaf photo, checked on your device before diagnosis.",
    pills: ["On-device privacy", "Confidence gated", "Urdu voice assistant"],
    metric: "95.35%", metricLabel: "PlantVillage held-out accuracy",
    metricNote: "10,439 of 10,948 unseen test images · 38 classes · controlled backgrounds; field validation pending.",
    sceneCaption: "Robotic greenhouse scout — labelled simulation",
    sceneLink: "Open the scout",
    farmerQuick: "Farmer quick actions",
    fqScan: "Scan leaf", fqVoice: "Urdu voice", fqWeather: "Weather risk", fqReports: "My reports",
    glimpse: [
      ["Leaf Scanner", "Photo → diagnosis on-device", "/scan"],
      ["Voice Assistant", "Ask in Urdu or English", "voice"],
      ["Robotic Scout", "Drone + rover simulation", "/scout"],
      ["Weather Risk", "Transparent outbreak score", "/dashboard"],
    ],
    bentoEyebrow: "Platform modules",
    bentoH: "Intelligence for Every Stage of Crop Health.",
    bentoSub: "One honest platform around a single field moment: a farmer, a phone, and a leaf that needs a trustworthy answer. Every module below links to the real feature — simulations and previews are labelled as such.",
    howEyebrow: "How it works", howH: "From One Leaf to a Confident Decision.",
    steps: [
      ["01", "Snap or Upload", "Capture one clear crop leaf or upload an existing image. A photo-quality check confirms the leaf fills the frame before any diagnosis."],
      ["02", "Verify Confidence", "The on-device model shows its prediction and confidence. Below the 0.70 gate the scan is rejected with retake guidance — never guessed."],
      ["03", "Act or Escalate", "Follow verified treatment guidance in English or Urdu, ask the voice assistant, or send uncertain cases toward expert review."],
    ],
    trustEyebrow: "Why LeafSense", trustH: "Help You Can Count On.",
    trustSub: "Built for fields with weak connectivity and no expert nearby — and honest about what the science can and cannot claim yet.",
    trust: [
      ["On-device inference", "Diagnosis runs in your browser after the model is cached. Your leaf photo stays on your device unless you explicitly choose server verification."],
      ["Honest confidence gating", "Low-confidence and non-leaf photos are rejected with retake guidance instead of a confident-sounding guess."],
      ["Severity signal, not a grade", "A discolouration signal helps you judge urgency. It is experimental and never presented as a clinical severity grade."],
      ["Voice-first for farmers", "Ask by voice in Urdu or English and hear grounded answers spoken aloud, with a typed fallback."],
      ["No invented dosage", "Treatment guidance comes from a verified knowledge base. Chemical dosage is never generated — follow the registered product label and a local expert."],
      ["Human escalation path", "Uncertain scans can be queued for expert review from your reports, so a person — not only a model — can correct the record."],
    ],
    intelEyebrow: "Intelligence", intelH: "Built for Smarter Crop Decisions.",
    intelSub: "Measured performance, published limitations, and a model card you can inspect — not marketing numbers.",
    videoEyebrow: "Product film", videoH: "See LeafSense AI in Action.",
    videoSub: "Discover how AI-powered crop diagnosis helps farmers make more confident decisions.",
    videoSoon: "Product video coming soon",
    videoNote: "This space is reserved for the official LeafSense AI product film. No placeholder video is embedded.",
    faqEyebrow: "Questions", faqH: "Answers, Without the Guesswork.",
    ctaH: "Give Your Crops a Smarter Future.",
    ctaSub: "Start with one leaf photo. Get a confidence-checked diagnosis and treatment guidance you can act on today.",
    ctaScan: "Scan a Leaf", ctaFarmer: "Try Farmer Mode",
  },
  ur: {
    eyebrow: "ذہین فصل صحت اور اے آئی تشخیص",
    h1a: "سمجھداری سے اگائیں۔", h1b: "بہتر تشخیص کریں۔",
    lede: "پتا اسکین کریں، اعتماد کی تصدیق کریں، اور کھیت کے لیے تیار علاج کی رہنمائی حاصل کریں — آف لائن بھی، اردو یا انگریزی میں۔",
    scan: "پتا اسکین کریں", upload: "پتے کی تصویر اپ لوڈ کریں", lab: "اے آئی لیب دیکھیں",
    actionNote: "اصل اسکینر کھلتا ہے: پتے کی ایک واضح تصویر، تشخیص سے پہلے آپ کے آلہ پر جانچی جاتی ہے۔",
    pills: ["آلہ پر پرائیویسی", "اعتماد کی حد", "اردو وائس اسسٹنٹ"],
    metric: "95.35%", metricLabel: "پلانٹ ولیج آزمائشی درستگی",
    metricNote: "10,948 میں سے 10,439 غیر دیکھی آزمائشی تصاویر · 38 اقسام · کنٹرول شدہ پس منظر؛ کھیت میں تصدیق باقی ہے۔",
    sceneCaption: "روبوٹک گرین ہاؤس اسکاؤٹ — لیبل شدہ سمیولیشن",
    sceneLink: "اسکاؤٹ کھولیں",
    farmerQuick: "کسان کے فوری اقدامات",
    fqScan: "پتا اسکین", fqVoice: "اردو آواز", fqWeather: "موسم کا خطرہ", fqReports: "میری رپورٹس",
    glimpse: [
      ["لیف اسکینر", "تصویر سے آلہ پر تشخیص", "/scan"],
      ["وائس اسسٹنٹ", "اردو یا انگریزی میں پوچھیں", "voice"],
      ["روبوٹک اسکاؤٹ", "ڈرون اور روور سمیولیشن", "/scout"],
      ["موسم کا خطرہ", "شفاف وبا اسکور", "/dashboard"],
    ],
    bentoEyebrow: "پلیٹ فارم ماڈیولز",
    bentoH: "فصل صحت کے ہر مرحلے کے لیے ذہانت۔",
    bentoSub: "ایک ایماندار پلیٹ فارم، کھیت کے ایک لمحے کے گرد: کسان، موبائل، اور ایک پتا جسے قابلِ اعتماد جواب چاہیے۔ ہر ماڈیول اصل فیچر سے منسلک ہے — سمیولیشن اور پیش نظارہ واضح لیبل کے ساتھ۔",
    howEyebrow: "طریقہ کار", howH: "3 آسان مراحل میں تشخیص۔",
    steps: [
      ["01", "تصویر لیں یا اپ لوڈ کریں", "فصل کے ایک واضح پتے کی تصویر لیں یا موجودہ تصویر اپ لوڈ کریں۔ تشخیص سے پہلے تصویر کے معیار کی جانچ ہوتی ہے۔"],
      ["02", "اعتماد کی تصدیق کریں", "آلہ پر موجود ماڈل اپنی پیش گوئی اور اعتماد دکھاتا ہے۔ 0.70 حد سے نیچے اسکین مسترد کر دیا جاتا ہے — اندازہ کبھی نہیں۔"],
      ["03", "عمل کریں یا ماہر کو بھیجیں", "اردو یا انگریزی میں تصدیق شدہ علاج کی رہنمائی پر عمل کریں، وائس اسسٹنٹ سے پوچھیں، یا غیر یقینی کیس ماہر جائزے کی طرف بھیجیں۔"],
    ],
    trustEyebrow: "لیف سینس کیوں", trustH: "مدد جس پر آپ بھروسا کر سکتے ہیں۔",
    trustSub: "کمزور رابطے اور قریب ماہر نہ ہونے والے کھیتوں کے لیے بنایا گیا — اور اس بارے میں ایماندار کہ سائنس ابھی کیا دعویٰ کر سکتی ہے اور کیا نہیں۔",
    trust: [
      ["آلہ پر تشخیص", "ماڈل محفوظ ہونے کے بعد تشخیص آپ کے براؤزر میں ہوتی ہے۔ پتے کی تصویر آپ کے آلہ پر رہتی ہے جب تک آپ خود سرور تصدیق نہ چنیں۔"],
      ["ایماندار اعتماد کی حد", "کم اعتماد اور غیر پتے والی تصاویر دوبارہ تصویر کی رہنمائی کے ساتھ مسترد کر دی جاتی ہیں۔"],
      ["شدت کا اشارہ، درجہ نہیں", "رنگت کی تبدیلی کا اشارہ فوری ضرورت سمجھنے میں مدد دیتا ہے۔ یہ تجرباتی ہے، طبی درجہ نہیں۔"],
      ["کسانوں کے لیے آواز اول", "اردو یا انگریزی میں آواز سے پوچھیں اور جواب سنیں، تحریری متبادل کے ساتھ۔"],
      ["کوئی ایجاد شدہ خوراک نہیں", "علاج کی رہنمائی تصدیق شدہ معلوماتی ذخیرے سے آتی ہے۔ کیمیائی خوراک کبھی ایجاد نہیں کی جاتی۔"],
      ["انسانی جائزے کا راستہ", "غیر یقینی اسکین رپورٹس سے ماہر جائزے کے لیے قطار میں لگائے جا سکتے ہیں۔"],
    ],
    intelEyebrow: "ذہانت", intelH: "سمجھدار فصل فیصلوں کے لیے بنایا گیا۔",
    intelSub: "ناپی گئی کارکردگی، شائع شدہ حدود، اور قابلِ معائنہ ماڈل کارڈ — مارکیٹنگ کے اعداد نہیں۔",
    videoEyebrow: "پروڈکٹ فلم", videoH: "لیف سینس اے آئی کو عمل میں دیکھیں۔",
    videoSub: "دیکھیں کہ اے آئی سے چلنے والی فصل تشخیص کسانوں کو زیادہ پُراعتماد فیصلے کرنے میں کیسے مدد دیتی ہے۔",
    videoSoon: "پروڈکٹ ویڈیو جلد آ رہی ہے",
    videoNote: "یہ جگہ سرکاری لیف سینس اے آئی پروڈکٹ فلم کے لیے مخصوص ہے۔ کوئی جعلی ویڈیو شامل نہیں۔",
    faqEyebrow: "سوالات", faqH: "جوابات، اندازے کے بغیر۔",
    ctaH: "اپنی فصلوں کو سمجھدار مستقبل دیں۔",
    ctaSub: "پتے کی ایک تصویر سے آغاز کریں۔ اعتماد سے جانچی گئی تشخیص اور آج ہی قابلِ عمل علاج رہنمائی حاصل کریں۔",
    ctaScan: "پتا اسکین کریں", ctaFarmer: "کسان موڈ آزمائیں",
  },
};

const MODULES = [
  { icon: ScanLine, href: "/scan", size: "hero", status: "Live",
    en: ["Leaf Scanner", "Photograph one leaf and get an on-device diagnosis across 38 crop–disease classes, with treatment guidance matched to the result."],
    ur: ["لیف اسکینر", "ایک پتے کی تصویر لیں اور 38 فصل بیماری اقسام میں آلہ پر تشخیص حاصل کریں، نتیجے سے مطابق علاج رہنمائی کے ساتھ۔"],
    visual: "scan" },
  { icon: Gauge, href: "/ai-lab", status: "Live",
    en: ["Confidence Gate", "Predictions below 0.70 confidence are rejected with retake guidance. Explore the measured coverage trade-off in the AI Lab."],
    ur: ["اعتماد کی حد", "0.70 سے کم اعتماد والی پیش گوئیاں مسترد کر دی جاتی ہیں۔ اے آئی لیب میں ناپا گیا توازن دیکھیں۔"],
    visual: "gate" },
  { icon: FlaskConical, href: "/ai-lab", status: "Live",
    en: ["AI Lab", "Per-class precision, recall and F1, confusion data, threshold explorer and plainly stated limitations."],
    ur: ["اے آئی لیب", "ہر قسم کی درستگی، کنفیوژن ڈیٹا، حد کی تلاش اور واضح حدود۔"],
    visual: "lab" },
  { icon: CloudSun, href: "/dashboard", status: "Live",
    en: ["Weather Risk", "Live Open-Meteo weather plus your scan history produce a transparent 0–100 outbreak-risk score, formula shown."],
    ur: ["موسم کا خطرہ", "براہ راست موسم اور آپ کی اسکین تاریخ سے شفاف 0 تا 100 وبا خطرہ اسکور، فارمولا سمیت۔"],
    visual: "weather" },
  { icon: Leaf, href: "/scan", status: "Experimental",
    en: ["Severity Signal", "A discolouration signal from your photo helps judge urgency. It is not a clinical grade or segmentation overlay."],
    ur: ["شدت کا اشارہ", "تصویر سے رنگت کا اشارہ فوری ضرورت سمجھنے میں مدد دیتا ہے۔ یہ طبی درجہ نہیں۔"],
    visual: "severity" },
  { icon: Radar, href: "/scout", size: "wide", status: "Simulation",
    en: ["Robotic Scout", "A simulated drone and rover patrol greenhouse rows and build one infection map — the digital twin of autonomous scouting. No physical robot is connected."],
    ur: ["روبوٹک اسکاؤٹ", "نقلی ڈرون اور روور گرین ہاؤس قطاروں میں گشت کر کے انفیکشن نقشہ بناتے ہیں۔ کوئی اصل روبوٹ منسلک نہیں۔"],
    visual: "scout" },
  { icon: Mic, href: "voice", status: "Live",
    en: ["Urdu / English Voice Assistant", "Ask by voice, hear grounded answers, and open scan, scout, reports or dashboard by voice command."],
    ur: ["اردو / انگریزی وائس اسسٹنٹ", "آواز سے پوچھیں، جواب سنیں، اور آواز کے حکم سے اسکین یا رپورٹس کھولیں۔"],
    visual: "voice" },
  { icon: UserCheck, href: "/reports", status: "Preview",
    en: ["Expert Review Queue", "Queue uncertain scans for expert review from your reports. Today this is a local preview, labelled as such."],
    ur: ["ماہر جائزہ قطار", "غیر یقینی اسکین رپورٹس سے ماہر جائزے کے لیے لگائیں۔ آج یہ مقامی پیش نظارہ ہے۔"],
    visual: "expert" },
];

const FAQS = [
  { en: ["How does confidence gating work?", "The model must reach at least 0.70 confidence, pass a leaf-coverage photo check, and clear uncertainty guardrails. Otherwise LeafSense refuses to diagnose and tells you how to retake the photo. The AI Lab shows the measured trade-off: at 0.70, about 94.94% of test scans are kept with 97.41% accuracy on kept scans."],
    ur: ["اعتماد کی حد کیسے کام کرتی ہے؟", "ماڈل کو کم از کم 0.70 اعتماد، پتے کی کوریج جانچ اور غیر یقینی حفاظتی حدود پاس کرنا ہوتے ہیں۔ ورنہ لیف سینس تشخیص سے انکار کر کے دوبارہ تصویر کی رہنمائی دیتا ہے۔"] },
  { en: ["Does LeafSense work offline?", "Yes for scanning, after the first load caches the model and runtime on your device. Weather, account sync and automation need connectivity; offline scans queue on the device and sync when you reconnect and sign in."],
    ur: ["کیا لیف سینس آف لائن کام کرتا ہے؟", "اسکیننگ کے لیے ہاں، جب پہلی لوڈ کے بعد ماڈل آپ کے آلہ پر محفوظ ہو جائے۔ موسم، اکاؤنٹ مطابقت اور آٹومیشن کے لیے رابطہ درکار ہے۔"] },
  { en: ["Which crops and diseases are supported?", "38 crop–disease classes across 14 species from PlantVillage, including tomato, potato, corn, grape and apple. Wheat, rice, cotton and sugarcane are not supported yet — they are the Phase 2 expansion target, pending labelled data and field validation."],
    ur: ["کون سی فصلیں اور بیماریاں شامل ہیں؟", "پلانٹ ولیج کی 14 انواع میں 38 فصل بیماری اقسام، بشمول ٹماٹر، آلو، مکئی، انگور اور سیب۔ گندم، چاول، کپاس اور گنا ابھی شامل نہیں۔"] },
  { en: ["Can I use Urdu voice in Farmer Mode?", "Yes. Turn on Farmer Mode for larger controls and type, switch to Urdu, then tap the Voice button and ask in Urdu or English. Answers are grounded in the verified treatment knowledge base and spoken aloud, with a typed fallback."],
    ur: ["کیا کسان موڈ میں اردو آواز استعمال ہو سکتی ہے؟", "ہاں۔ کسان موڈ آن کریں، اردو منتخب کریں، پھر وائس بٹن دبا کر اردو یا انگریزی میں پوچھیں۔ جوابات تصدیق شدہ معلوماتی ذخیرے سے آتے ہیں۔"] },
  { en: ["When does a scan go to an expert?", "When confidence is low, the photo is rejected, or you mark a diagnosis as incorrect, you can queue it for expert review from Reports. Today that queue is a clearly labelled local preview while the connected expert loop is built."],
    ur: ["اسکین ماہر کے پاس کب جاتا ہے؟", "جب اعتماد کم ہو، تصویر مسترد ہو، یا آپ تشخیص غلط نشان زد کریں، تو رپورٹس سے ماہر جائزے کے لیے لگا سکتے ہیں۔ آج یہ واضح لیبل شدہ مقامی پیش نظارہ ہے۔"] },
];

function ModuleVisual({ kind }) {
  if (kind === "scan") return (
    <div className="ls-visual ls-visual-scan" aria-hidden="true">
      <span className="ls-leaf-shape"><Leaf size={54} /></span>
      <span className="ls-scan-line" />
      <span className="ls-visual-chip">38 classes · on-device</span>
    </div>);
  if (kind === "gate") return (
    <div className="ls-visual" aria-hidden="true">
      <div className="ls-meter"><i style={{ width: "70%" }} /><b style={{ left: "70%" }} /></div>
      <span className="ls-visual-note">Accept ≥ 0.70 · reject below</span>
    </div>);
  if (kind === "lab") return (
    <div className="ls-visual ls-visual-bars" aria-hidden="true">
      {[92, 78, 86, 64, 95].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
    </div>);
  if (kind === "weather") return (
    <div className="ls-visual" aria-hidden="true">
      <span className="ls-risk-score">0–100</span>
      <span className="ls-visual-note">Weather 60 pts · scans 40 pts</span>
    </div>);
  if (kind === "severity") return (
    <div className="ls-visual ls-visual-severity" aria-hidden="true"><i /><i /><i /></div>);
  if (kind === "scout") return (
    <div className="ls-visual ls-visual-map" aria-hidden="true">
      {Array.from({ length: 24 }).map((_, i) => <i key={i} className={i === 7 || i === 15 ? "hit" : i === 11 ? "rover" : ""} />)}
    </div>);
  if (kind === "voice") return (
    <div className="ls-visual ls-visual-voice" aria-hidden="true">
      {[14, 26, 38, 22, 34, 18].map((h, i) => <i key={i} style={{ height: h }} />)}
    </div>);
  return (
    <div className="ls-visual" aria-hidden="true">
      <span className="ls-visual-chip"><UserCheck size={15} /> Human review path</span>
    </div>);
}

export default function LandingExperience() {
  const { lang, farmerMode, setFarmerMode } = useSitePreferences();
  const t = T[lang];
  const urdu = lang === "ur";
  const [sceneHeight, setSceneHeight] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  /* Choose the scene height once, before first mount, so the existing
   * component mounts a single time and is never remounted by resizing. */
  useEffect(() => {
    setSceneHeight(window.innerWidth < 640 ? 320 : 460);
  }, []);

  const openVoice = () => window.dispatchEvent(new CustomEvent("leafsense-open-voice"));
  const [showcase, setShowcase] = useState("scan");

  useEffect(() => {
    const els = document.querySelectorAll(".ls-reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [lang, farmerMode]);

  return (
    <main className="ls-landing" dir={urdu ? "rtl" : "ltr"} lang={urdu ? "ur" : "en"}>
      {/* ---------- Hero: botanical editorial composition ---------- */}
      <section className="ls-hero ls-hero-ref">
        <div className="ls-hero-stage">
          <img className="ls-hero-branch" src="/images/branch-pano.webp" alt="" aria-hidden="true" width="2000" height="857" fetchPriority="high" />
          <div className="ls-wrap ls-hero-top">
            <div className="ls-hero-copy">
              <span className="ls-eyebrow ls-eyebrow-plain"><span className="ls-dot" /> {t.eyebrow}</span>
              <h1>{t.h1a} <em>{t.h1b}</em></h1>
              <p className="ls-lede">{t.lede}</p>
              <div className="ls-action-bar">
                <Link href="/scan" className="ls-btn ls-btn-primary ls-btn-lg">
                  <Camera size={19} aria-hidden="true" /> {t.scan}
                </Link>
                <a href="#platform" className="ls-btn ls-btn-ghost ls-btn-lg">
                  {urdu ? "پلیٹ فارم دیکھیں" : "Explore the Platform"}
                </a>
              </div>
              {farmerMode && (
                <div className="ls-farmer-quick" aria-label={t.farmerQuick}>
                  <Link href="/scan" className="ls-fq ls-fq-primary"><ScanLine size={24} aria-hidden="true" /> {t.fqScan}</Link>
                  <button type="button" className="ls-fq" onClick={openVoice}><Mic size={24} aria-hidden="true" /> {t.fqVoice}</button>
                  <Link href="/dashboard" className="ls-fq"><CloudSun size={24} aria-hidden="true" /> {t.fqWeather}</Link>
                  <Link href="/reports" className="ls-fq"><BadgeCheck size={24} aria-hidden="true" /> {t.fqReports}</Link>
                </div>
              )}
            </div>
            <div className="ls-health-ring ls-secondary" aria-label={t.metricLabel}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="52" className="ls-ring-track" />
                <circle cx="60" cy="60" r="52" className="ls-ring-value ls-ring-big" />
              </svg>
              <div><strong dir="ltr">95.35%</strong><span>{urdu ? "آزمائشی درستگی" : "Held-out accuracy"}</span></div>
            </div>
          </div>

          <figure className="ls-hero-leaf-main" aria-hidden="true">
            <img src="/images/leaf-hero.webp" alt="" width="1600" height="1000" />
            <span className="ls-leaf-scan" />
            <span className="ls-detect-chip"><ScanLine size={13} /> {urdu ? "بیماری کی جانچ…" : "Detecting disease…"}</span>
          </figure>

          <div className="ls-wrap ls-hero-panels">
            <article className="ls-glass-panel ls-panel-left">
              <header><b>{urdu ? "لیف تشخیص" : "Leaf Diagnosis"}</b><span>•••</span></header>
              <div className="ls-panel-tabs"><span className="on">{urdu ? "اسکین" : "Scan"}</span><span>{urdu ? "اعتماد" : "Confidence"}</span><span>{urdu ? "علاج" : "Treatment"}</span></div>
              <h3 dir="ltr">38 classes <small>+ on-device</small></h3>
              <div className="ls-bars" aria-hidden="true">{Array.from({length:42}).map((_,i)=>(<i key={i} style={{height:`${10+((i*37)%26)}px`}} />))}</div>
              <p className="ls-panel-row"><span>{urdu ? "قبولیت حد" : "Acceptance gate"}</span><b dir="ltr">≥ 0.70</b></p>
              <div className="ls-panel-grid">
                <span><Leaf size={15} /><b>{urdu ? "پتہ" : "Leaf"}</b><small>14 {urdu ? "انواع" : "species"}</small></span>
                <span><ShieldCheck size={15} /><b>{urdu ? "مسترد" : "Reject"}</b><small>{urdu ? "کم اعتماد" : "low confidence"}</small></span>
                <span><Mic size={15} /><b>{urdu ? "آواز" : "Voice"}</b><small>Urdu / EN</small></span>
                <span><Lock size={15} /><b>{urdu ? "نجی" : "Private"}</b><small>{urdu ? "آلہ پر" : "on-device"}</small></span>
              </div>
            </article>

            <article className="ls-glass-panel ls-panel-center ls-secondary">
              <header><b>{urdu ? "اعتماد ماڈل" : "Confidence model"}</b><small>{urdu ? "اندازہ نہیں، تصدیق" : "Verified, never guessed"}</small></header>
              <div className="ls-bars ls-bars-wide" aria-hidden="true">{Array.from({length:56}).map((_,i)=>(<i key={i} style={{height:`${8+((i*29)%20)}px`}} />))}</div>
              <p className="ls-panel-row"><span className="ls-checking"><span className="ls-dot" /> {urdu ? "جانچ جاری…" : "Checking…"}</span><small>{urdu ? "ہر اسکین اعتماد سے جانچا جاتا ہے" : "Every scan is confidence-checked"}</small></p>
            </article>

            <article className="ls-glass-panel ls-panel-right">
              <header><b>{urdu ? "صحت نگرانی" : "Health Tracking"}</b><span>•••</span></header>
              <p className="ls-panel-row"><span>{urdu ? "پلانٹ ولیج آزمائش" : "PlantVillage held-out"}</span><span className="ls-ai-chip">AI {urdu ? "بصیرت" : "Insights"}</span></p>
              <h3 dir="ltr">10,948 <small>{urdu ? "آزمائشی تصاویر" : "test images"}</small></h3>
              <div className="ls-dots" aria-hidden="true">{Array.from({length:24}).map((_,i)=>(<i key={i} className={i<19?"on":""} />))}</div>
              <img className="ls-panel-branch" src="/images/branch-pano.webp" alt="" aria-hidden="true" width="2000" height="857" loading="lazy" />
              <p className="ls-panel-row"><span>‹</span><small>{urdu ? "کھیت میں تصدیق باقی" : "Field validation pending"}</small><span>›</span></p>
            </article>
          </div>
        </div>
        <div className="ls-marquee ls-secondary" aria-hidden="true">
          <div className="ls-marquee-track">
            {["Leaf Scanner","Confidence Gate","AI Lab","Weather Risk","Severity Signal","Robotic Scout","Urdu Voice","Expert Review"].concat(["Leaf Scanner","Confidence Gate","AI Lab","Weather Risk","Severity Signal","Robotic Scout","Urdu Voice","Expert Review"]).map((c,i)=>(<span key={i}><Leaf size={14} /> {c}</span>))}
          </div>
        </div>
      </section>

      {/* ---------- Bento modules ---------- */}
      <section className="ls-section ls-ghost-section" id="platform">
        <span className="ls-ghost" aria-hidden="true">AI Tech</span>
        <div className="ls-wrap">
          <div className="ls-sec-head">
            <span className="ls-eyebrow">{t.bentoEyebrow}</span>
            <h2>{t.bentoH}</h2>
            <p>{t.bentoSub}</p>
          </div>

          <div className="ls-stories">
            <article className="ls-story ls-reveal">
              <figure className="ls-story-media ls-arch">
                <img src="/images/leaf-hero.webp" alt="Tomato leaf examined for disease" width="1600" height="1000" loading="lazy" />
                <figcaption className="ls-float-panel"><ScanLine size={16} aria-hidden="true" /><span><b>{urdu ? "لیف اسکینر" : "Leaf Scanner"}</b><small>38 {urdu ? "اقسام · آلہ پر" : "classes · on-device"}</small></span></figcaption>
              </figure>
              <div className="ls-story-copy">
                <span className="ls-story-kicker">01 — {urdu ? "تشخیص" : "Diagnose"}</span>
                <h3>{urdu ? "ایک تصویر۔ آلہ پر جواب۔" : "One photo. An answer on the device."}</h3>
                <p>{urdu ? "پتے کی تصویر لیں؛ معیار جانچ، اعتماد کی حد اور تصدیق شدہ علاج رہنمائی — بغیر تصویر اپ لوڈ کیے۔" : "Photograph a leaf and the model answers in your browser — photo-quality check, confidence gate and verified treatment guidance, without uploading the image."}</p>
                <Link href="/scan" className="ls-btn ls-btn-primary">{t.scan} <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
            </article>
            <article className="ls-story ls-story-flip ls-reveal">
              <figure className="ls-story-media">
                <img src="/images/field-aerial.webp" alt="Aerial view of green crop rows at sunrise" width="1600" height="900" loading="lazy" />
                <figcaption className="ls-float-panel"><Radar size={16} aria-hidden="true" /><span><b>{urdu ? "روبوٹک اسکاؤٹ" : "Robotic Scout"}</b><small>{urdu ? "لیبل شدہ سمیولیشن" : "labelled simulation"}</small></span></figcaption>
              </figure>
              <div className="ls-story-copy">
                <span className="ls-story-kicker">02 — {urdu ? "نگرانی" : "Monitor"}</span>
                <h3>{urdu ? "ہر قطار پر نظر، بیماری سے پہلے۔" : "Every row watched, before disease spreads."}</h3>
                <p>{urdu ? "ڈرون اور روور کی سمیولیشن مشترکہ انفیکشن نقشہ بناتی ہے؛ موسم کا خطرہ اسکور بتاتا ہے کب زیادہ چوکنا رہنا ہے۔" : "A simulated drone and rover build one infection map of the greenhouse, while the transparent weather-risk score tells you when to scout harder."}</p>
                <div className="ls-story-actions">
                  <Link href="/scout" className="ls-btn ls-btn-primary">{t.sceneLink} <ArrowRight size={16} aria-hidden="true" /></Link>
                  <Link href="/dashboard" className="ls-action-link">{urdu ? "موسم کا خطرہ" : "Weather risk"} <ArrowRight size={15} aria-hidden="true" /></Link>
                </div>
              </div>
            </article>
            <article className="ls-story ls-reveal">
              <figure className="ls-story-media ls-arch">
                <img src="/images/moss-branch.webp" alt="Moss-covered branch with fresh green shoots in morning light" width="1600" height="900" loading="lazy" />
                <figcaption className="ls-float-panel"><Mic size={16} aria-hidden="true" /><span><b>{urdu ? "اردو وائس اسسٹنٹ" : "Urdu Voice Assistant"}</b><small>{urdu ? "آواز سے پوچھیں، جواب سنیں" : "ask by voice, hear the answer"}</small></span></figcaption>
              </figure>
              <div className="ls-story-copy">
                <span className="ls-story-kicker">03 — {urdu ? "رہنمائی" : "Guide"}</span>
                <h3>{urdu ? "اپنی زبان میں، کھیت میں کھڑے ہو کر۔" : "In your language, standing in the field."}</h3>
                <p>{urdu ? "اردو یا انگریزی میں آواز سے پوچھیں؛ جوابات تصدیق شدہ معلوماتی ذخیرے سے آتے ہیں اور بول کر سنائے جاتے ہیں۔" : "Ask by voice in Urdu or English. Answers are grounded in the verified treatment knowledge base and spoken aloud — built for hands busy in the field."}</p>
                <button type="button" className="ls-btn ls-btn-primary" onClick={openVoice}><Mic size={17} aria-hidden="true" /> {urdu ? "وائس اسسٹنٹ کھولیں" : "Open voice assistant"}</button>
              </div>
            </article>
          </div>

          <div className="ls-scene-stage ls-reveal">
            <div className="ls-scene-frame">
              {sceneHeight === null ? <ScenePoster /> : <GreenhouseScene height={sceneHeight} />}
              <div className="ls-scene-caption">
                <span><Radar size={15} aria-hidden="true" /> {t.sceneCaption}</span>
                <Link href="/scout">{t.sceneLink} <ArrowRight size={15} aria-hidden="true" /></Link>
              </div>
            </div>
          </div>
          <div className="ls-bento">
            {MODULES.map((m) => {
              const [title, body] = urdu ? m.ur : m.en;
              const inner = (
                <>
                  <span className="ls-card-top">
                    <span className="ls-card-icon"><m.icon size={21} aria-hidden="true" /></span>
                    <span className={`ls-status ls-status-${m.status.toLowerCase()}`}>{m.status}</span>
                  </span>
                  <ModuleVisual kind={m.visual} />
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <span className="ls-card-link">{urdu ? "کھولیں" : "Open"} <ArrowRight size={15} aria-hidden="true" /></span>
                </>
              );
              const cls = `ls-bento-card${m.size ? ` ls-bento-${m.size}` : ""}`;
              return m.href === "voice"
                ? <button key={title} type="button" className={cls} onClick={openVoice}>{inner}</button>
                : <Link key={title} href={m.href} className={cls}>{inner}</Link>;
            })}
          </div>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="ls-section ls-how" id="how-it-works">
        <div className="ls-wrap">
          <div className="ls-sec-head ls-sec-head-light">
            <span className="ls-eyebrow ls-eyebrow-lime">{t.howEyebrow}</span>
            <h2>{t.howH}</h2>
          </div>
          <ol className="ls-steps">
            {t.steps.map(([n, title, body]) => (
              <li key={n} className="ls-step">
                <span className="ls-step-n" dir="ltr">{n}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Trust ---------- */}
      <section className="ls-section" id="trust">
        <div className="ls-wrap ls-trust-grid">
          <div className="ls-sec-head ls-trust-head">
            <span className="ls-eyebrow">{t.trustEyebrow}</span>
            <h2>{t.trustH}</h2>
            <p>{t.trustSub}</p>
            <div className="ls-trust-visual ls-secondary" aria-hidden="true">
              <span className="ls-leaf-shape ls-leaf-big"><Leaf size={84} /></span>
              <span className="ls-visual-chip"><ShieldCheck size={15} /> Rejected, never guessed</span>
            </div>
          </div>
          <div className="ls-trust-list">
            {t.trust.map(([title, body]) => (
              <article key={title} className="ls-trust-card">
                <BadgeCheck size={20} aria-hidden="true" />
                <div><h3>{title}</h3><p>{body}</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Intelligence ---------- */}
      <section className="ls-section ls-intel" id="intelligence">
        <div className="ls-wrap">
          <div className="ls-sec-head">
            <span className="ls-eyebrow">{t.intelEyebrow}</span>
            <h2>{t.intelH}</h2>
            <p>{t.intelSub}</p>
          </div>
          <div className="ls-intel-grid">
            <Link href="/scan" className="ls-intel-card">
              <ScanLine size={22} aria-hidden="true" />
              <h3>{urdu ? "لیف وژن" : "Leaf Vision"}</h3>
              <p>{urdu ? "موبائل نیٹ ورک ماڈل، آلہ پر چلتا ہے؛ 38 اقسام، اعتماد دکھایا جاتا ہے۔" : "MobileNetV2-based model running on-device across 38 classes, confidence always shown."}</p>
              <strong dir="ltr">95.35%</strong>
              <small>{t.metricNote}</small>
            </Link>
            <Link href="/ai-lab" className="ls-intel-card">
              <Gauge size={22} aria-hidden="true" />
              <h3>{urdu ? "اعتماد اور حدود" : "Confidence & Limits"}</h3>
              <p>{urdu ? "فی قسم کارکردگی، کمزور اقسام اور حدود اے آئی لیب میں شائع ہیں۔" : "Per-class performance, weakest classes and limitations are published in the AI Lab."}</p>
              <strong dir="ltr">0.70</strong>
              <small>{urdu ? "قبولیت کی حد؛ اس سے نیچے مسترد" : "Acceptance gate; below it, scans are rejected"}</small>
            </Link>
            <Link href="/scout" className="ls-intel-card">
              <Radar size={22} aria-hidden="true" />
              <h3>{urdu ? "روبوٹک اسکاؤٹ" : "Robotic Scout"}</h3>
              <p>{urdu ? "ڈرون اور روور کی لیبل شدہ سمیولیشن، مشترکہ انفیکشن نقشے کے ساتھ۔" : "Labelled drone + rover simulation with one shared infection map and telemetry."}</p>
              <strong>{urdu ? "سمیولیشن" : "Simulation"}</strong>
              <small>{urdu ? "کوئی اصل روبوٹ منسلک نہیں" : "No physical robot connected"}</small>
            </Link>
            <Link href="/reports" className="ls-intel-card">
              <Bot size={22} aria-hidden="true" />
              <h3>{urdu ? "رہنمائی اور جائزہ" : "Guidance & Review"}</h3>
              <p>{urdu ? "تصدیق شدہ علاج رہنمائی، چیٹ اور آواز، ماہر جائزہ پیش نظارے کے ساتھ۔" : "Verified treatment guidance by chat and voice, with an expert-review preview queue."}</p>
              <strong dir="ltr">38 / 38</strong>
              <small>{urdu ? "تمام اقسام کی رہنمائی موجود" : "Classes with treatment guidance"}</small>
            </Link>
          </div>
        </div>
      </section>


      {/* ---------- Real product showcase ---------- */}
      <section className="ls-section ls-showcase" id="showcase">
        <div className="ls-wrap">
          <div className="ls-sec-head">
            <span className="ls-eyebrow">{urdu ? "اصل پروڈکٹ" : "Real product"}</span>
            <h2>{urdu ? "اصل ایپلیکیشن، جیسی ہے۔" : "The actual application, as it runs."}</h2>
            <p>{urdu ? "یہ اسکرین شاٹس چلتی ہوئی لیف سینس ایپ سے لیے گئے ہیں — کوئی بناوٹی ڈیش بورڈ نہیں۔" : "These are genuine captures from the running LeafSense application — no invented dashboard, no staged data."}</p>
          </div>
          <div className="ls-showcase-tabs" role="tablist" aria-label={urdu ? "پروڈکٹ اسکرینیں" : "Product screens"}>
            {[["scan", urdu ? "لیف اسکینر" : "Leaf Scanner", "/scan"],["ailab", urdu ? "اے آئی لیب" : "AI Lab", "/ai-lab"],["scout", urdu ? "روبوٹک اسکاؤٹ" : "Robotic Scout", "/scout"]].map(([key,label])=>(
              <button key={key} type="button" role="tab" aria-selected={showcase===key} className={showcase===key?"on":""} onClick={()=>setShowcase(key)}>{label}</button>
            ))}
          </div>
          <figure className="ls-showcase-stage ls-reveal">
            <img key={showcase} src={`/images/showcase-${showcase}.webp`} alt={urdu ? "لیف سینس ایپ اسکرین" : "LeafSense application screen"} width="1200" height="806" loading="lazy" />
            <figcaption className="ls-float-panel">
              <BadgeCheck size={16} aria-hidden="true" />
              <span><b>{showcase==="scan" ? (urdu?"اسکینر":"Scanner") : showcase==="ailab" ? (urdu?"ماڈل شفافیت":"Model transparency") : (urdu?"سمیولیشن":"Simulation")}</b>
              <small>{showcase==="scout" ? (urdu?"لیبل شدہ سمیولیشن":"labelled simulation") : (urdu?"براہ راست چلتی ایپ":"live running app")}</small></span>
              <Link href={showcase==="scan"?"/scan":showcase==="ailab"?"/ai-lab":"/scout"}>{urdu?"کھولیں":"Open"} <ArrowRight size={14} aria-hidden="true" /></Link>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- AI transparency + insights ---------- */}
      <section className="ls-section ls-transparency" id="transparency">
        <div className="ls-wrap">
          <div className="ls-sec-head ls-sec-head-light">
            <span className="ls-eyebrow ls-eyebrow-lime">{urdu ? "اے آئی شفافیت" : "AI transparency"}</span>
            <h2>{urdu ? "ناپی گئی کارکردگی۔ واضح حدود۔" : "Measured performance. Stated limits."}</h2>
            <p>{urdu ? "کم اعتماد اسکین مسترد کر دیے جاتے ہیں اور دوبارہ تصویر کی رہنمائی دی جاتی ہے — اندازہ کبھی پیش نہیں کیا جاتا۔" : "Low-confidence scans are rejected with retake guidance. A guess is never presented as a diagnosis."}</p>
          </div>
          <div className="ls-insights">
            {[["95.35%", urdu?"پلانٹ ولیج آزمائشی درستگی":"PlantVillage held-out accuracy"],["10,948", urdu?"غیر دیکھی آزمائشی تصاویر":"unseen test images"],["38", urdu?"فصل بیماری اقسام":"crop–disease classes"],["0.70", urdu?"اعتماد قبولیت حد":"confidence acceptance gate"],["14", urdu?"شامل انواع":"supported species"]].map(([n,label])=>(
              <div key={label} className="ls-insight ls-reveal"><strong dir="ltr">{n}</strong><span>{label}</span></div>
            ))}
          </div>
          <div className="ls-reject-row">
            <article className="ls-reject-card">
              <ShieldCheck size={22} aria-hidden="true" />
              <h3>{urdu ? "مسترد، اندازہ نہیں" : "Rejected — never guessed"}</h3>
              <p>{urdu ? "دھندلی، غیر پتے والی یا کم اعتماد تصاویر واضح وجہ کے ساتھ واپس کی جاتی ہیں۔" : "Blurry, non-leaf or low-confidence photos come back with a clear reason and retake guidance."}</p>
            </article>
            <article className="ls-reject-card">
              <FlaskConical size={22} aria-hidden="true" />
              <h3>{urdu ? "کھیت میں تصدیق باقی" : "Field validation pending"}</h3>
              <p>{urdu ? "درستگی کنٹرول شدہ پس منظر پر ناپی گئی ہے؛ گندم، چاول، کپاس اور گنا ابھی شامل نہیں۔" : "Accuracy is measured on controlled backgrounds. Wheat, rice, cotton and sugarcane are not supported yet — stated plainly, not hidden."}</p>
            </article>
            <article className="ls-reject-card">
              <Lock size={22} aria-hidden="true" />
              <h3>{urdu ? "کوئی ایجاد شدہ خوراک نہیں" : "No invented dosage"}</h3>
              <p>{urdu ? "علاج رہنمائی تصدیق شدہ ذخیرے سے آتی ہے؛ کیمیائی خوراک کبھی ایجاد نہیں کی جاتی۔" : "Treatment guidance comes from a verified knowledge base. Chemical dosage is never generated."}</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Product video ---------- */}
      <section className="ls-section" id="video">
        <div className="ls-wrap ls-video-wrap">
          <div className="ls-sec-head ls-sec-head-center">
            <span className="ls-eyebrow">{t.videoEyebrow}</span>
            <h2>{t.videoH}</h2>
            <p>{t.videoSub}</p>
          </div>
          <div className="ls-video-frame">
            {PRODUCT_VIDEO_URL ? (
              <video
                className="ls-video"
                src={PRODUCT_VIDEO_URL}
                poster={PRODUCT_VIDEO_POSTER || undefined}
                controls
                preload="metadata"
                playsInline
              />
            ) : (
              <div className="ls-video-placeholder" role="img" aria-label={t.videoSoon}>
                <img className="ls-video-poster" src="/images/field-aerial.webp" alt="" width="1600" height="900" loading="lazy" />
                                <strong>{t.videoSoon}</strong>
                <p>{t.videoNote}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- FAQ + final CTA ---------- */}
      <section className="ls-section ls-faq-section" id="faq">
        <div className="ls-wrap ls-faq-grid">
          <div>
            <div className="ls-sec-head">
              <span className="ls-eyebrow">{t.faqEyebrow}</span>
              <h2>{t.faqH}</h2>
            </div>
            <div className="ls-faq-list">
              {FAQS.map((f, i) => {
                const [q, a] = urdu ? f.ur : f.en;
                const open = openFaq === i;
                return (
                  <div key={q} className={`ls-faq-item${open ? " open" : ""}`}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`ls-faq-panel-${i}`}
                        id={`ls-faq-button-${i}`}
                        onClick={() => setOpenFaq(open ? -1 : i)}
                      >
                        <span>{q}</span>
                        <ChevronDown size={19} aria-hidden="true" />
                      </button>
                    </h3>
                    <div
                      id={`ls-faq-panel-${i}`}
                      role="region"
                      aria-labelledby={`ls-faq-button-${i}`}
                      hidden={!open}
                      className="ls-faq-panel"
                    >
                      <p>{a}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="ls-final-cta">
            <span className="ls-cta-leaf" aria-hidden="true"><Leaf size={30} /></span>
            <h2>{t.ctaH}</h2>
            <p>{t.ctaSub}</p>
            <div className="ls-cta-actions">
              <Link href="/scan" className="ls-btn ls-btn-lime ls-btn-lg">
                <ScanLine size={19} aria-hidden="true" /> {t.ctaScan}
              </Link>
              <button
                type="button"
                className="ls-btn ls-btn-outline-light ls-btn-lg"
                aria-pressed={farmerMode}
                onClick={() => setFarmerMode(!farmerMode)}
              >
                <Sprout size={19} aria-hidden="true" /> {t.ctaFarmer}
              </button>
            </div>
            <p className="ls-cta-note">
              <Lock size={14} aria-hidden="true" />
              {urdu ? "تصویر آلہ پر رہتی ہے؛ کم اعتماد اسکین مسترد ہوتے ہیں۔" : "Photos stay on your device; low-confidence scans are rejected."}
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}
