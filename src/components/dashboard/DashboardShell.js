"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  BadgeCheck, CloudSun, FileText, FlaskConical, LayoutDashboard, Leaf,
  Menu, Mic, Radar, ScanLine, Sprout, User, X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useSitePreferences } from "@/components/SitePreferences";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const NAV = [
  { href: "/dashboard", en: "Overview", ur: "جائزہ", icon: LayoutDashboard },
  { href: "/scan", en: "Leaf Scanner", ur: "لیف اسکینر", icon: ScanLine },
  { href: "/reports", en: "Scan History", ur: "اسکین تاریخ", icon: FileText },
  { href: "/ai-lab", en: "AI Lab", ur: "اے آئی لیب", icon: FlaskConical },
  { href: "/dashboard", en: "Weather Risk", ur: "موسم کا خطرہ", icon: CloudSun },
  { href: "/scout", en: "Robotic Scout", ur: "روبوٹک اسکاؤٹ", icon: Radar },
  { href: "/reports", en: "Expert Review", ur: "ماہر جائزہ", icon: BadgeCheck },
];

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const { configured, user, signOut } = useAuth();
  const { lang, farmerMode, toggleFarmerMode } = useSitePreferences();
  const [open, setOpen] = useState(false);
  const urdu = lang === "ur";
  const openVoice = () => window.dispatchEvent(new CustomEvent("leafsense-open-voice"));

  const sidebar = (
    <>
      <Link href="/" className="lx-brand" dir="ltr">
        <span className="lx-brand-mark"><Sprout size={19} /></span>
        <span>LeafSense<em>AI</em></span>
      </Link>
      <nav className="lx-dash-nav" aria-label="Dashboard">
        {NAV.map((item, i) => {
          const Icon = item.icon;
          const active = pathname === item.href && i < 4;
          return (
            <Link key={`${item.en}-${i}`} href={item.href} className={active ? "on" : ""}
              aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
              <Icon size={18} aria-hidden="true" /> {urdu ? item.ur : item.en}
            </Link>
          );
        })}
        <button type="button" onClick={openVoice}><Mic size={18} /> {urdu ? "وائس اسسٹنٹ" : "Voice Assistant"}</button>
        <button type="button" onClick={toggleFarmerMode} aria-pressed={farmerMode} className={farmerMode ? "on" : ""}>
          <Leaf size={18} /> {urdu ? "کسان موڈ" : "Farmer Mode"}
        </button>
      </nav>
      <div className="lx-dash-side-foot">
        <Badge variant={configured ? "success" : "warning"}>{configured ? "Account connected" : "Demo mode"}</Badge>
        <p>{configured ? "Scans sync to your account history." : "Accounts not connected — data stays on this device."}</p>
      </div>
    </>
  );

  return (
    <div className="lx-dash" dir={urdu ? "rtl" : "ltr"}>
      <aside className="lx-dash-sidebar">{sidebar}</aside>
      {open && (
        <div className="lx-dash-drawer" role="dialog" aria-modal="true" aria-label="Dashboard navigation">
          <button type="button" className="lx-dash-close" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={22} /></button>
          {sidebar}
        </div>
      )}
      <div className="lx-dash-main">
        <header className="lx-dash-topbar">
          <button type="button" className="lx-burger lx-dash-burger" aria-label="Open dashboard navigation"
            aria-expanded={open} onClick={() => setOpen(true)}><Menu size={22} /></button>
          <div>
            <strong>{urdu ? "کسان ڈیش بورڈ" : "Farmer Dashboard"}</strong>
            <span>{user ? user.email : configured ? "Signed out" : "On-device mode"}</span>
          </div>
          <div className="lx-dash-top-actions">
            <Button asChild><Link href="/scan"><ScanLine size={16} /> {urdu ? "نیا اسکین" : "New scan"}</Link></Button>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button type="button" className="lx-dash-user" aria-label="Account menu"><User size={19} /></button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="lx-dash-menu" sideOffset={8} align="end">
                  <DropdownMenu.Item asChild><Link href="/reports">Scan reports</Link></DropdownMenu.Item>
                  <DropdownMenu.Item asChild><Link href="/auth">{user ? "Account" : "Sign in"}</Link></DropdownMenu.Item>
                  {user && <DropdownMenu.Item onSelect={() => signOut()}>Sign out</DropdownMenu.Item>}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>
        <div className="lx-dash-content">{children}</div>
      </div>
    </div>
  );
}
