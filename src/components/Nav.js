"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf, Menu, ScanLine, Sprout, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useSitePreferences } from "@/components/SitePreferences";
import { DEMO_MODE_NOTICE } from "@/lib/supabase/config";

/* Premium landing navigation. All links point to real existing routes.
 * Auth states are honest: demo mode is labelled, signed-in shows the
 * account email, and sign-out uses the existing Supabase session. */
const STRINGS = {
  en: {
    home: "Home", scan: "Scan Leaf", lab: "AI Lab", scout: "Scout",
    reports: "Reports", dashboard: "Dashboard", farmer: "Farmer Mode",
    signIn: "Sign In", signOut: "Sign out", scanCta: "Scan a Leaf",
    account: "Account…", signedInAs: "Signed in as", demo: "Demo",
    openMenu: "Open menu", closeMenu: "Close menu", primary: "Primary",
  },
  ur: {
    home: "ہوم", scan: "پتا اسکین کریں", lab: "اے آئی لیب", scout: "اسکاؤٹ",
    reports: "رپورٹس", dashboard: "ڈیش بورڈ", farmer: "کسان موڈ",
    signIn: "سائن ان", signOut: "سائن آؤٹ", scanCta: "پتا اسکین کریں",
    account: "اکاؤنٹ…", signedInAs: "سائن ان بطور", demo: "ڈیمو",
    openMenu: "مینو کھولیں", closeMenu: "مینو بند کریں", primary: "بنیادی نیویگیشن",
  },
};

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { configured, user, loading, signOut } = useAuth();
  const { lang, setLang, farmerMode, setFarmerMode } = useSitePreferences();
  const t = STRINGS[lang];
  const urdu = lang === "ur";

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isCurrent = (href) => pathname === href || pathname?.startsWith(`${href}/`);
  const links = [
    { href: "/", label: t.home },
    { href: "/scan", label: t.scan },
    { href: "/ai-lab", label: t.lab },
    { href: "/scout", label: t.scout },
  ];
  const moreLinks = [
    { href: "/reports", label: t.reports },
    { href: "/dashboard", label: t.dashboard },
  ];

  const langToggle = (
    <span className="ls-lang" role="group" aria-label="Language / زبان">
      <button type="button" className={lang === "en" ? "on" : ""} aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
      <button type="button" className={lang === "ur" ? "on" : ""} aria-pressed={lang === "ur"} onClick={() => setLang("ur")} lang="ur">اردو</button>
    </span>
  );
  const farmerToggle = (
    <button
      type="button"
      className={`ls-farmer-toggle${farmerMode ? " on" : ""}`}
      aria-pressed={farmerMode}
      onClick={() => setFarmerMode(!farmerMode)}
    >
      <Sprout size={16} aria-hidden="true" /> {t.farmer}
    </button>
  );

  return (
    <header className="ls-nav" dir={urdu ? "rtl" : "ltr"}>
      <div className="ls-nav-inner">
        <Link href="/" className="ls-brand" dir="ltr" aria-current={pathname === "/" ? "page" : undefined} aria-label="LeafSense AI — home">
          <span className="ls-brand-mark" aria-hidden="true"><Leaf size={20} strokeWidth={2.4} /></span>
          <span className="ls-brand-word">LEAFSENSE <em>AI</em></span>
        </Link>

        <nav className="ls-nav-links" aria-label={t.primary}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={isCurrent(link.href) ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
          <button
            type="button"
            className={`ls-nav-farmer-link${farmerMode ? " on" : ""}`}
            aria-pressed={farmerMode}
            onClick={() => setFarmerMode(!farmerMode)}
          >
            {t.farmer}
          </button>
        </nav>

        <div className="ls-nav-actions">
          {langToggle}
          <span className="ls-nav-farmer-desktop">{farmerToggle}</span>
          {loading ? (
            <span className="ls-nav-muted" aria-live="polite">{t.account}</span>
          ) : user ? (
            <span className="ls-nav-user">
              <span className="ls-nav-email" title={user.email}>{user.email}</span>
              <button type="button" className="ls-nav-signin" onClick={() => signOut()}>{t.signOut}</button>
            </span>
          ) : (
            <Link
              href="/auth"
              className="ls-nav-signin"
              aria-current={isCurrent("/auth") ? "page" : undefined}
              title={configured ? undefined : DEMO_MODE_NOTICE}
            >
              {t.signIn}
              {!configured && <span className="ls-demo-pill">{t.demo}</span>}
            </Link>
          )}
          <Link href="/scan" className="ls-btn ls-btn-primary ls-nav-cta">
            <ScanLine size={17} aria-hidden="true" /> {t.scanCta}
          </Link>
          <button
            type="button"
            className="ls-nav-toggle"
            aria-expanded={open}
            aria-controls="ls-nav-menu"
            aria-label={open ? t.closeMenu : t.openMenu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="ls-nav-menu" className={`ls-nav-menu${open ? " open" : ""}`} hidden={!open}>
        {[...links, ...moreLinks].map((link) => (
          <Link key={link.href} href={link.href} aria-current={isCurrent(link.href) ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
        <div className="ls-nav-menu-row">{farmerToggle}{langToggle}</div>
        {user ? (
          <>
            <span className="ls-nav-menu-auth">{t.signedInAs} {user.email}</span>
            <button type="button" className="ls-nav-menu-signout" onClick={() => { setOpen(false); signOut(); }}>
              {t.signOut}
            </button>
          </>
        ) : (
          <Link href="/auth" aria-current={isCurrent("/auth") ? "page" : undefined}>{t.signIn}</Link>
        )}
        <Link href="/scan" className="ls-btn ls-btn-primary ls-nav-menu-cta">
          <ScanLine size={18} aria-hidden="true" /> {t.scanCta}
        </Link>
      </div>
    </header>
  );
}
