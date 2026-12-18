"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  BadgeCheck, CloudSun, FileText, FlaskConical, LayoutDashboard, Leaf,
  Mic, Radar, ScanLine, Settings, Sprout, User,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useSitePreferences } from "@/components/SitePreferences";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";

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
  const urdu = lang === "ur";
  const openVoice = () => window.dispatchEvent(new CustomEvent("leafsense-open-voice"));

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" dir={urdu ? "rtl" : "ltr"}>
        <SidebarHeader>
          <Link href="/" className="lx-brand" dir="ltr" style={{ color: "#fff", padding: "6px 8px" }}>
            <span className="lx-brand-mark"><Sprout size={19} /></span>
            <span>LeafSense<em>AI</em></span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{urdu ? "پلیٹ فارم" : "Platform"}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.map((item, i) => {
                  const Icon = item.icon;
                  const active = pathname === item.href && i < 4;
                  return (
                    <SidebarMenuItem key={`${item.en}-${i}`}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.en} className="min-h-11 text-[14.5px] font-semibold">
                        <Link href={item.href} aria-current={active ? "page" : undefined}>
                          <Icon /> <span>{urdu ? item.ur : item.en}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={openVoice} tooltip="Voice Assistant" className="min-h-11 text-[14.5px] font-semibold">
                    <Mic /> <span>{urdu ? "وائس اسسٹنٹ" : "Voice Assistant"}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={toggleFarmerMode} isActive={farmerMode} tooltip="Farmer Mode" className="min-h-11 text-[14.5px] font-semibold">
                    <Leaf /> <span>{urdu ? "کسان موڈ" : "Farmer Mode"}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="lx-dash-side-foot" style={{ marginTop: 0 }}>
            <Badge variant={configured ? "success" : "warning"}>{configured ? "Account connected" : "Demo mode"}</Badge>
            <p>{configured ? "Scans sync to your account history." : "Accounts not connected — data stays on this device."}</p>
          </div>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Account" className="min-h-11 font-semibold">
                <Link href="/auth"><Settings /> <span>{user ? "Account" : "Sign in"}</span></Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset dir={urdu ? "rtl" : "ltr"}>
        <header className="lx-dash-topbar" style={{ top: 78 }}>
          <SidebarTrigger className="size-11" aria-label="Toggle sidebar" />
          <Separator orientation="vertical" className="h-6" />
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink asChild><Link href="/">LeafSense</Link></BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>{urdu ? "ڈیش بورڈ" : "Dashboard"}</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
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
      </SidebarInset>
    </SidebarProvider>
  );
}
