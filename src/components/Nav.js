"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Leaf, Menu, ScanLine, Sprout, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useSitePreferences } from "@/components/SitePreferences";

const LINKS = [
  { href: "/", en: "Home", ur: "ہوم" },
  { href: "/scan", en: "Scan Leaf", ur: "پتہ اسکین" },
  { href: "/ai-lab", en: "AI Lab", ur: "اے آئی لیب" },
  { href: "/scout", en: "Scout", ur: "اسکاؤٹ" },
  { href: "/dashboard", en: "Dashboard", ur: "ڈیش بورڈ" },
  { href: "/reports", en: "Reports", ur: "رپورٹس" },
];

export default function Nav() {
  const pathname = usePathname();
  const { configured, user, signOut } = useAuth();
  const { lang, setLang, farmerMode, toggleFarmerMode } = useSitePreferences();
  const [open, setOpen] = useState(false);
  const urdu = lang === "ur";
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <header className="lx-header" dir={urdu ? "rtl" : "ltr"}>
      <div className="lx-header-inner">
        <Link href="/" className="lx-brand" dir="ltr" aria-label="LeafSense AI home">
          <span className="lx-brand-mark"><Sprout size={19} aria-hidden="true" /></span>
          <span>LeafSense<em>AI</em></span>
        </Link>
        <nav className="lx-nav-pill" aria-label="Primary">
          {LINKS.slice(0, 4).map((l) => (
            <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined} className={pathname === l.href ? "on" : ""}>
              {urdu ? l.ur : l.en}
            </Link>
          ))}
          <button type="button" onClick={toggleFarmerMode} aria-pressed={farmerMode} className={farmerMode ? "on" : ""}>
            {urdu ? "کسان موڈ" : "Farmer Mode"}
          </button>
        </nav>
        <div className="lx-header-actions">
          <div className="lx-lang" role="group" aria-label="Language">
            <button type="button" className={!urdu ? "on" : ""} aria-pressed={!urdu} onClick={() => setLang("en")}>EN</button>
            <button type="button" className={urdu ? "on" : ""} aria-pressed={urdu} onClick={() => setLang("ur")}>اردو</button>
          </div>
          {user ? (
            <button type="button" className="lx-signin" onClick={signOut}>{urdu ? "سائن آؤٹ" : "Sign Out"}</button>
          ) : (
            <Link href="/auth" className="lx-signin">{urdu ? "سائن ان" : "Sign In"}{!configured && <span className="lx-demo">DEMO</span>}</Link>
          )}
          <Link href="/scan" className="lx-scan-btn"><ScanLine size={17} aria-hidden="true" /> {urdu ? "پتہ اسکین کریں" : "Scan a Leaf"}</Link>
          <button type="button" className="lx-burger" aria-expanded={open} aria-controls="lx-drawer" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="lx-drawer" id="lx-drawer">
          <nav aria-label="Mobile">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined}>
                <Leaf size={17} aria-hidden="true" /> {urdu ? l.ur : l.en}
              </Link>
            ))}
            <button type="button" onClick={toggleFarmerMode} aria-pressed={farmerMode}>
              <Sprout size={17} aria-hidden="true" /> {urdu ? "کسان موڈ" : "Farmer Mode"} {farmerMode ? "✓" : ""}
            </button>
            <Link href="/scan" className="lx-drawer-cta"><ScanLine size={18} aria-hidden="true" /> {urdu ? "پتہ اسکین کریں" : "Scan a Leaf"}</Link>
          </nav>
        </div>
      )}
    </header>
  );
}
