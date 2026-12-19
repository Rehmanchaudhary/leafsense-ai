"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Camera, CloudSun, FlaskConical, Leaf,
  Lock, Mic, Radar, ScanLine, ShieldCheck, Sprout,
} from "lucide-react";
import { useSitePreferences } from "@/components/SitePreferences";
import ProductShowcaseVideo from "@/components/home/ProductShowcaseVideo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), {
  ssr: false,
  loading: () => <div className="lx-scene-poster" role="img" aria-label="Robotic greenhouse scout simulation loading" />,
});

const FEATURES = [
  { id: "scan", en: "Leaf Scanner", ur: "لیف اسکینر", href: "/scan", img: "/images/showcase-scan.webp",
    enH: "Live scan detected plant condition whenever and wherever you want.",
    urH: "جب چاہیں، جہاں چاہیں — پتے کی حالت کی براہ راست جانچ۔",
    enB: "Photograph one leaf. Photo-quality checks and the disease model run on your device; low-confidence scans are rejected with retake guidance.",
    urB: "ایک پتے کی تصویر لیں۔ معیار جانچ اور بیماری ماڈل آپ کے آلہ پر چلتا ہے؛ کم اعتماد اسکین مسترد کر دیے جاتے ہیں۔" },
  { id: "ailab", en: "AI Lab", ur: "اے آئی لیب", href: "/ai-lab", img: "/images/showcase-ailab.webp",
    enH: "Every metric measured, every limit stated plainly.",
    urH: "ہر پیمانہ ناپا گیا، ہر حد واضح بیان کی گئی۔",
    enB: "Per-class precision, recall and F1, confusion data and a threshold explorer — the same numbers this page quotes.",
    urB: "فی قسم درستگی، کنفیوژن ڈیٹا اور حد کا جائزہ — وہی اعداد جو اس صفحے پر دیے گئے ہیں۔" },
  { id: "scout", en: "Robotic Scout", ur: "روبوٹک اسکاؤٹ", href: "/scout", img: "/images/showcase-scout.webp",
    enH: "Two scouts, one infection map — a labelled simulation.",
    urH: "دو اسکاؤٹ، ایک انفیکشن نقشہ — لیبل شدہ سمیولیشن۔",
    enB: "A simulated drone and rover survey the greenhouse together. No physical robot is connected, and the page says so.",
    urB: "سمیولیٹڈ ڈرون اور روور مل کر گرین ہاؤس کا جائزہ لیتے ہیں۔ کوئی اصل روبوٹ منسلک نہیں۔" },
];

const FAQS = [
  ["How does the confidence gate work?", "اعتماد کی حد کیسے کام کرتی ہے؟",
   "Predictions below 0.70 confidence are rejected with retake guidance instead of being shown as a diagnosis. You can explore the measured coverage trade-off in the AI Lab.",
   "0.70 سے کم اعتماد کی پیش گوئی تشخیص کے طور پر دکھانے کے بجائے مسترد کر دی جاتی ہے۔"],
  ["Does LeafSense work offline?", "کیا لیف سینس آف لائن کام کرتا ہے؟",
   "Diagnosis runs on-device in your browser by default once the model is cached; optional server-side verification is available. Weather, account sync and expert review need connectivity.",
   "ماڈل محفوظ ہونے کے بعد تشخیص آلہ پر چلتی ہے۔ موسم اور ہم آہنگی کے لیے انٹرنیٹ درکار ہے۔"],
  ["Which crops and diseases are supported?", "کون سی فصلیں شامل ہیں؟",
   "38 crop–disease classes across 14 species. Wheat, rice, cotton and sugarcane are not supported yet — stated plainly, not hidden.",
   "14 انواع میں 38 اقسام۔ گندم، چاول، کپاس اور گنا ابھی شامل نہیں۔"],
  ["Can I use Urdu voice in Farmer Mode?", "کیا کسان موڈ میں اردو آواز استعمال ہو سکتی ہے؟",
   "Yes. Farmer Mode enlarges type and controls, and the voice assistant answers in Urdu or English from the verified treatment knowledge base.",
   "جی ہاں۔ کسان موڈ میں بڑا متن اور اردو یا انگریزی وائس اسسٹنٹ دستیاب ہے۔"],
  ["When does a scan go to an expert?", "اسکین ماہر کے پاس کب جاتا ہے؟",
   "Rejected or uncertain scans can be queued for expert review from your reports. It is a preview queue today, labelled as such.",
   "غیر یقینی اسکین رپورٹس سے ماہر جائزے کے لیے بھیجے جا سکتے ہیں۔"],
];

function Bars({ n = 42, tone = "mix" }) {
  return (
    <div className={`lx-bars lx-bars-${tone}`} aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <i key={i} style={{ height: `${9 + ((i * 37) % 27)}px` }} />
      ))}
    </div>
  );
}

export default function HomeExperience() {
  const { lang, farmerMode, toggleFarmerMode } = useSitePreferences();
  const urdu = lang === "ur";
  const [feature, setFeature] = useState(FEATURES[0]);
  const [sceneHeight, setSceneHeight] = useState(null);
  const openVoice = () => window.dispatchEvent(new CustomEvent("leafsense-open-voice"));

  useEffect(() => {
    setSceneHeight(window.innerWidth < 640 ? 320 : 480);
  }, []);

  return (
    <main className="lx-home" dir={urdu ? "rtl" : "ltr"}>
      {/* ===== 01 Hero ===== */}
      <section className="lx-hero">
        <img className="lx-hero-branch" src="/images/branch-pano.webp" alt="" aria-hidden="true" width="2000" height="857" fetchPriority="high" />
        <div className="lx-wrap lx-hero-top">
          <div className="lx-hero-copy">
            <p className="lx-kicker"><span className="lx-dot" /> {urdu ? "ذہین زرعی پلیٹ فارم" : "Smart Agriculture Platform"}</p>
            <h1>{urdu ? <>سمجھداری سے اگائیں۔<br />بہتر تشخیص کریں۔</> : <>Grow Smarter.<br />Diagnose Better.</>}</h1>
            <p className="lx-lede">{urdu
              ? "آلہ پر موجود اے آئی، اعتماد سے تصدیق شدہ تشخیص اور قابلِ عمل کھیت رہنمائی کے ساتھ فصل صحت سمجھیں۔"
              : "Understand your crop health with on-device AI, confidence-verified diagnosis and actionable agricultural intelligence."}</p>
            <div className="lx-hero-actions">
              <Link href="/scan" className="lx-btn-dark"><Camera size={18} aria-hidden="true" /> {urdu ? "پتہ اسکین کریں" : "Scan a Leaf"}</Link>
              <a href="#platform" className="lx-btn-light">{urdu ? "لیف سینس دیکھیں" : "Explore LeafSense"}</a>
            </div>
            {farmerMode && (
              <div className="lx-farmer-quick">
                <Link href="/scan"><ScanLine size={22} /> {urdu ? "اسکین" : "Scan leaf"}</Link>
                <button type="button" onClick={openVoice}><Mic size={22} /> {urdu ? "اردو آواز" : "Urdu voice"}</button>
                <Link href="/dashboard"><CloudSun size={22} /> {urdu ? "موسم" : "Weather"}</Link>
                <Link href="/reports"><BadgeCheck size={22} /> {urdu ? "رپورٹس" : "Reports"}</Link>
              </div>
            )}
          </div>
          <div className="lx-ring-wrap" role="img" aria-label="95.35% PlantVillage held-out accuracy">
            <svg viewBox="0 0 140 140" aria-hidden="true">
              <circle cx="70" cy="70" r="60" className="lx-ring-track" />
              <circle cx="70" cy="70" r="60" className="lx-ring-value" />
            </svg>
            <div><strong dir="ltr">95.35%</strong><span>{urdu ? "آزمائشی درستگی" : "Held-out accuracy"}</span></div>
          </div>
        </div>

        <figure className="lx-hero-leaf" aria-hidden="true">
          <img src="/images/leaf-hero.webp" alt="" width="1600" height="1000" />
          <span className="lx-scan-sweep" />
          <span className="lx-detect"><ScanLine size={13} /> {urdu ? "بیماری کی جانچ…" : "Detecting disease…"}</span>
          <span className="lx-callout lx-callout-a"><b dir="ltr">0.70</b><small>{urdu ? "اعتماد کی حد" : "Confidence gate"}</small></span>
          <span className="lx-callout lx-callout-b"><b dir="ltr">38</b><small>{urdu ? "اقسام · آلہ پر" : "Classes · on-device"}</small></span>
        </figure>

        <div className="lx-wrap lx-hero-panels">
          <article className="lx-panel">
            <header><b>{urdu ? "لیف تشخیص" : "Leaf Diagnosis"}</b><span aria-hidden="true">•••</span></header>
            <div className="lx-panel-tabs"><span className="on">{urdu ? "اسکین" : "Scan"}</span><span>{urdu ? "اعتماد" : "Confidence"}</span><span>{urdu ? "علاج" : "Treatment"}</span></div>
            <h3 dir="ltr">38 classes <small>+ on-device</small></h3>
            <Bars />
            <p className="lx-panel-row"><span>{urdu ? "قبولیت حد" : "Acceptance gate"}</span><b dir="ltr">≥ 0.70</b></p>
            <div className="lx-panel-grid">
              <span><Leaf size={15} /><b>{urdu ? "پتہ" : "Leaf"}</b><small>14 {urdu ? "انواع" : "species"}</small></span>
              <span><ShieldCheck size={15} /><b>{urdu ? "مسترد" : "Reject"}</b><small>{urdu ? "کم اعتماد" : "low confidence"}</small></span>
              <span><Mic size={15} /><b>{urdu ? "آواز" : "Voice"}</b><small>Urdu / EN</small></span>
              <span><Lock size={15} /><b>{urdu ? "نجی" : "Private"}</b><small>{urdu ? "آلہ پر" : "on-device"}</small></span>
            </div>
          </article>
          <article className="lx-panel lx-panel-mid">
            <header><b>{urdu ? "اعتماد ماڈل" : "Confidence model"}</b><small>{urdu ? "تصدیق، اندازہ نہیں" : "Verified, never guessed"}</small></header>
            <Bars n={56} tone="pale" />
            <p className="lx-panel-row">
              <span className="lx-checking"><span className="lx-dot" /> {urdu ? "جانچ جاری…" : "Checking…"}</span>
              <small>{urdu ? "ہر اسکین اعتماد سے جانچا جاتا ہے" : "AI is checking every scan"}</small>
            </p>
          </article>
          <article className="lx-panel">
            <header><b>{urdu ? "صحت نگرانی" : "Health Tracking"}</b><span aria-hidden="true">•••</span></header>
            <p className="lx-panel-row"><span>{urdu ? "پلانٹ ولیج آزمائش" : "PlantVillage held-out"}</span><span className="lx-ai-chip">AI {urdu ? "بصیرت" : "Insights"}</span></p>
            <h3 dir="ltr">10,948 <small>{urdu ? "آزمائشی تصاویر" : "test images"}</small></h3>
            <div className="lx-dots" aria-hidden="true">{Array.from({ length: 24 }).map((_, i) => <i key={i} className={i < 19 ? "on" : ""} />)}</div>
            <img className="lx-panel-branch" src="/images/branch-pano.webp" alt="" aria-hidden="true" width="2000" height="857" loading="lazy" />
            <p className="lx-panel-row"><span aria-hidden="true">‹</span><small>{urdu ? "کھیت میں تصدیق باقی" : "Field validation pending"}</small><span aria-hidden="true">›</span></p>
          </article>
        </div>
      </section>

      {/* ===== 02 Platform ===== */}
      <section className="lx-section lx-platform" id="platform">
        <span className="lx-ghost" aria-hidden="true">AI Tech</span>
        <div className="lx-wrap">
          <div className="lx-sec-top">
            <h2>{urdu ? <>لیف سینس وہ سب ہے جو آپ کو<br />سمجھداری سے اگانے کے لیے چاہیے۔<br />نگرانی، تجزیہ، عمل۔</>
              : <>LeafSense is Everything<br />You Need to Grow Smarter.<br />Monitoring, Analyze, Action.</>}</h2>
            <p className="lx-sec-tag"><span className="lx-dot lx-dot-red" /> {urdu ? "ہماری خصوصیات" : "Our Features"}</p>
          </div>
          <div className="lx-feature-layout">
            <div className="lx-feature-tabs" role="tablist" aria-label="Platform features">
              {FEATURES.map((f) => (
                <button key={f.id} type="button" role="tab" aria-selected={feature.id === f.id}
                  className={feature.id === f.id ? "on" : ""} onClick={() => setFeature(f)}>
                  {urdu ? f.ur : f.en}
                </button>
              ))}
              <figure className="lx-feature-leaf" aria-hidden="true">
                <img src="/images/leaf-hero.webp" alt="" width="1600" height="1000" loading="lazy" />
                <span className="lx-detect"><ScanLine size={13} /> {urdu ? "بیماری کی جانچ…" : "Detecting disease…"}</span>
              </figure>
            </div>
            <article className="lx-feature-stage">
              <img key={feature.id} src={feature.img} alt={urdu ? feature.ur : feature.en} width="1200" height="806" loading="lazy" />
              <div className="lx-feature-card">
                <span className="lx-live-chip"><ScanLine size={13} /> {feature.id === "scout" ? (urdu ? "سمیولیشن" : "Simulation") : (urdu ? "براہ راست" : "Live")}</span>
                <h3>{urdu ? feature.urH : feature.enH}</h3>
                <p>{urdu ? feature.urB : feature.enB}</p>
                <Link href={feature.href}>{urdu ? "کھولیں" : "Open"} <ArrowUpRight size={16} aria-hidden="true" /></Link>
              </div>
            </article>
          </div>
          <div className="lx-scene-stage">
            <div className="lx-scene-frame">
              {sceneHeight === null ? <div className="lx-scene-poster" /> : <GreenhouseScene height={sceneHeight} />}
              <div className="lx-scene-caption">
                <span><Radar size={15} aria-hidden="true" /> {urdu ? "روبوٹک گرین ہاؤس اسکاؤٹ — لیبل شدہ سمیولیشن" : "Robotic greenhouse scout — labelled simulation"}</span>
                <Link href="/scout">{urdu ? "اسکاؤٹ کھولیں" : "Open the scout"} <ArrowRight size={15} aria-hidden="true" /></Link>
              </div>
            </div>
          </div>
        </div>
        <div className="lx-marquee" aria-hidden="true">
          <div className="lx-marquee-track">
            {["Health Tracking", "Plant Technology", "Agriculture", "Farming Solution", "Confidence Gate", "Urdu Voice", "Expert Review", "Weather Risk"]
              .concat(["Health Tracking", "Plant Technology", "Agriculture", "Farming Solution", "Confidence Gate", "Urdu Voice", "Expert Review", "Weather Risk"])
              .map((c, i) => <span key={i}><Sprout size={15} /> {c}</span>)}
          </div>
        </div>
      </section>

      {/* ===== 03 How + quote/video ===== */}
      <section className="lx-section lx-story">
        <div className="lx-wrap">
          <p className="lx-kicker"><span className="lx-dot lx-dot-dark" /> {urdu ? "کسان کیا کہتے ہیں" : "What Farmers Need"}</p>
          <blockquote className="lx-quote">
            {urdu
              ? <>”کم اعتماد اسکین مسترد کر دیے جاتے ہیں — <span>اندازہ کبھی تشخیص نہیں بنتا۔</span>“</>
              : <>“Low-confidence scans are rejected — <span>a guess is never presented as a diagnosis.”</span></>}
          </blockquote>
          <ol className="lx-steps">
            {[
              [urdu ? "پتہ حاصل کریں" : "Capture a leaf", urdu ? "ایک صاف تصویر، کھیت میں ہی۔" : "One clear photo, in the field."],
              [urdu ? "اے آئی تجزیہ" : "Analyse on-device", urdu ? "ماڈل آپ کے آلہ پر چلتا ہے۔" : "The model runs on your device."],
              [urdu ? "اعتماد تصدیق" : "Verify confidence", urdu ? "0.70 سے کم مسترد۔" : "Below 0.70 is rejected."],
              [urdu ? "شدت سمجھیں" : "Understand severity", urdu ? "تجرباتی رنگت اشارہ۔" : "An experimental discolouration signal."],
              [urdu ? "عمل کریں" : "Take action", urdu ? "علاج یا ماہر جائزہ۔" : "Treatment, or expert review."],
            ].map(([h, b], i) => (
              <li key={h}><span dir="ltr">0{i + 1}</span><b>{h}</b><p>{b}</p></li>
            ))}
          </ol>
          <ProductShowcaseVideo urdu={urdu} />
        </div>
      </section>

      {/* ===== 04 Numbers ===== */}
      <section className="lx-section lx-numbers">
        <div className="lx-wrap">
          <p className="lx-kicker lx-center"><span className="lx-dot lx-dot-dark" /> {urdu ? "ہمارے اعداد بولتے ہیں" : "Our Numbers Speak"}</p>
          <h2 className="lx-center-h">{urdu ? <>چھوٹی بصیرت،<br />اصل اثر — ناپے گئے اعداد کے ساتھ</>
            : <>Small Insights<br />Create Real Impact, With<br />Measured Numbers</>}</h2>
          <div className="lx-number-row">
            {[["95.35%", urdu ? "آزمائشی درستگی" : "Held-out accuracy"],
              ["10,948", urdu ? "آزمائشی تصاویر" : "Unseen test images"],
              ["38", urdu ? "فصل بیماری اقسام" : "Crop–disease classes"],
              ["0.70", urdu ? "اعتماد حد" : "Confidence gate"]].map(([n, l]) => (
              <div key={l}><strong dir="ltr">{n}</strong><span>{l}</span></div>
            ))}
          </div>
          <div className="lx-number-card">
            <div><small>{urdu ? "میکرو F1" : "Macro F1"}</small><strong dir="ltr">0.9441</strong></div>
            <div className="lx-number-mid"><small>{urdu ? "ٹاپ 5 درستگی" : "Top-5 accuracy"}</small><strong dir="ltr">99.85%</strong></div>
            <div><small>{urdu ? "انواع" : "Species"}</small><strong dir="ltr">14</strong></div>
          </div>
          <p className="lx-fineprint">{urdu
            ? "کنٹرول شدہ پس منظر پر ناپا گیا؛ کھیت میں تصدیق باقی ہے۔ کوئی بناوٹی کسان یا فارم اعداد نہیں۔"
            : "Measured on controlled backgrounds; field validation pending. No invented farmer or farm counts."}</p>
        </div>
      </section>

      {/* ===== 05 Decisions ===== */}
      <section className="lx-section lx-decisions">
        <div className="lx-wrap">
          <p className="lx-kicker"><span className="lx-dot lx-dot-dark" /> {urdu ? "ہمیں کیوں چنیں" : "Why Choose Us"}</p>
          <div className="lx-sec-top">
            <h2>{urdu ? "اصل ڈیٹا سے کھیتی کے فیصلے" : "Farming Decisions by Real Data"}</h2>
            <Link href="/ai-lab" className="lx-text-link">{urdu ? "اے آئی لیب" : "Open AI Lab"} <ArrowUpRight size={16} /></Link>
          </div>
          <div className="lx-decision-grid">
            <article className="lx-decision-side">
              <span className="lx-chip">{urdu ? "ہمارا اثر" : "Our Impact"}</span>
              <div><strong dir="ltr">95.35%</strong><span>{urdu ? "آزمائشی درستگی" : "Prediction accuracy"}</span></div>
              <div><strong dir="ltr">0.70</strong><span>{urdu ? "اعتماد قبولیت حد" : "Confidence gate"}</span></div>
              <div><strong dir="ltr">100%</strong><span>{urdu ? "بطور ڈیفالٹ آلہ پر تشخیص" : "On-device by default"}</span></div>
            </article>
            <article className="lx-decision-main">
              <img src="/images/field-aerial.webp" alt={urdu ? "طلوع آفتاب پر فصل قطاروں کا فضائی منظر" : "Aerial view of crop rows at sunrise"} width="1600" height="900" loading="lazy" />
              <div className="lx-decision-overlay">
                <div className="lx-panel lx-panel-inline">
                  <header><b>{urdu ? "اعتماد ماڈل" : "Confidence model"}</b><small>{urdu ? "تصدیق شدہ" : "Verified"}</small></header>
                  <Bars n={48} tone="pale" />
                  <p className="lx-panel-row"><span className="lx-checking"><span className="lx-dot" /> {urdu ? "جانچ جاری…" : "Checking…"}</span><small>{urdu ? "ہر اسکین جانچا جاتا ہے" : "AI is checking every scan"}</small></p>
                </div>
                <h3>{urdu ? "تصدیق شدہ علاج ذخیرے سے رہنمائی" : "Guidance grounded in a verified treatment base"}</h3>
                <p>{urdu ? "کیمیائی خوراک کبھی ایجاد نہیں کی جاتی۔" : "Chemical dosage is never invented."}</p>
              </div>
            </article>
            <article className="lx-decision-side">
              <span className="lx-chip">{urdu ? "اے آئی بصیرت" : "AI Insight"}</span>
              <h3>{urdu ? "فوری سفارش کے ساتھ سمجھداری" : "Smart with Instant Recommendation"}</h3>
              <p>{urdu
                ? "اردو یا انگریزی آواز سے پوچھیں؛ جواب بول کر سنایا جاتا ہے — کھیت میں مصروف ہاتھوں کے لیے۔"
                : "Ask by voice in Urdu or English and hear the answer spoken — built for hands busy in the field."}</p>
              <button type="button" className="lx-btn-dark" onClick={openVoice}><Mic size={17} /> {urdu ? "وائس اسسٹنٹ" : "Voice Assistant"}</button>
              <div className="lx-trust-list">
                <span><Lock size={15} /> {urdu ? "تصاویر آلہ پر رہتی ہیں" : "Photos stay on device"}</span>
                <span><FlaskConical size={15} /> {urdu ? "حدود واضح بیان" : "Limits stated plainly"}</span>
                <span><BadgeCheck size={15} /> {urdu ? "ماہر تک رسائی" : "Expert escalation"}</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ===== 06 FAQ + CTA ===== */}
      <section className="lx-section lx-faq">
        <div className="lx-wrap lx-faq-grid">
          <div>
            <p className="lx-kicker"><span className="lx-dot lx-dot-dark" /> FAQ</p>
            <h2>{urdu ? "سوالات، واضح جوابات" : "Questions, Answered Plainly"}</h2>
            <img className="lx-faq-img" src="/images/moss-branch.webp" alt={urdu ? "کائی والی شاخ پر نئی کونپلیں" : "Fresh shoots on a moss-covered branch"} width="1600" height="900" loading="lazy" />
          </div>
          <Accordion type="single" collapsible defaultValue="faq-0" className="lx-faq-list">
            {FAQS.map(([enQ, urQ, enA, urA], i) => (
              <AccordionItem key={enQ} value={`faq-${i}`} className="lx-faq-item">
                <AccordionTrigger className="lx-faq-trigger">{urdu ? urQ : enQ}</AccordionTrigger>
                <AccordionContent className="lx-faq-content">{urdu ? urA : enA}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="lx-cta">
        <span className="lx-ghost lx-ghost-cta" aria-hidden="true">Plant Tech</span>
        <img className="lx-cta-branch" src="/images/branch-pano.webp" alt="" aria-hidden="true" width="2000" height="857" loading="lazy" />
        <div className="lx-wrap lx-cta-inner">
          <p className="lx-kicker lx-center"><span className="lx-dot lx-dot-dark" /> {urdu ? "آج لیف سینس آزمائیں" : "Try LeafSense Today"}</p>
          <h2>{urdu ? <>اپنی فصلوں کو سمجھدار مستقبل دیں<br />اور اندازے ختم کریں۔</>
            : <>Give Your Crops a Smarter Future<br />and Cut Down Guesswork.</>}</h2>
          <div className="lx-hero-actions lx-center-actions">
            <Link href="/scan" className="lx-btn-dark"><ScanLine size={18} /> {urdu ? "پتہ اسکین کریں" : "Scan a Leaf"}</Link>
            <button type="button" className="lx-btn-light" onClick={toggleFarmerMode} aria-pressed={farmerMode}>
              <Sprout size={18} /> {urdu ? "کسان موڈ آزمائیں" : "Explore Farmer Mode"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
