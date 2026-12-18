"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Users, ScanLine, MapPin, Bell, LogOut } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function AdminPage() {
  const { configured, user, loading, signOut } = useAuth();
  const [state, setState] = useState({ status: "loading", stats: null, profiles: [], scans: [] });

  useEffect(() => {
    if (loading) return;
    if (!configured || !user) { setState({ status: "signed-out" }); return; }
    (async () => {
      const supabase = getSupabaseBrowserClient();
      const { data: me } = await supabase.from("profiles").select("role,email").eq("id", user.id).single();
      if (!me || me.role !== "admin") { setState({ status: "forbidden", email: user.email }); return; }
      const tables = ["profiles", "scans", "fields", "alerts"];
      const counts = {};
      for (const t of tables) {
        const { count } = await supabase.from(t).select("*", { count: "exact", head: true });
        counts[t] = count ?? 0;
      }
      const { data: profiles } = await supabase.from("profiles")
        .select("email,full_name,role,created_at").order("created_at", { ascending: false }).limit(20);
      const { data: scans } = await supabase.from("scans")
        .select("diagnosis_label,diagnosis_confidence,outcome,scanned_at").order("scanned_at", { ascending: false }).limit(20);
      setState({ status: "ok", stats: counts, profiles: profiles || [], scans: scans || [] });
    })();
  }, [configured, user, loading]);

  if (state.status === "loading") return <main className="lx-admin"><Skeleton className="h-40 w-full" /></main>;
  if (state.status === "signed-out") return (
    <main className="lx-admin"><Card><CardHeader><CardTitle>Admin sign in required</CardTitle></CardHeader>
      <CardContent><p>Sign in with the admin account to open the admin panel.</p>
      <Button asChild><Link href="/auth?next=/admin">Sign in</Link></Button></CardContent></Card></main>);
  if (state.status === "forbidden") return (
    <main className="lx-admin"><Card><CardHeader><CardTitle>Not an admin account</CardTitle></CardHeader>
      <CardContent><p>{state.email} does not have the admin role. Ask the owner to promote this account in Supabase (profiles.role = &apos;admin&apos;).</p>
      <Button variant="outline" onClick={() => signOut()}><LogOut size={16} /> Sign out</Button></CardContent></Card></main>);

  const cards = [
    { label: "Registered farmers", value: state.stats.profiles, icon: Users },
    { label: "Synced scans", value: state.stats.scans, icon: ScanLine },
    { label: "Farmer fields", value: state.stats.fields, icon: MapPin },
    { label: "Alerts", value: state.stats.alerts, icon: Bell },
  ];
  return (
    <main className="lx-admin">
      <header className="lx-admin-head">
        <div><Badge variant="success"><ShieldCheck size={14} /> Admin</Badge>
          <h1>LeafSense Admin Panel</h1><p>{user.email}</p></div>
        <Button variant="outline" onClick={() => signOut()}><LogOut size={16} /> Sign out</Button>
      </header>
      <section className="lx-admin-grid">
        {cards.map(({ label, value, icon: Icon }) => (
          <Card key={label}><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Icon size={18} /> {label}</CardTitle></CardHeader>
            <CardContent><strong className="lx-admin-num">{value}</strong></CardContent></Card>
        ))}
      </section>
      <section className="lx-admin-grid two">
        <Card><CardHeader><CardTitle>Recent farmers</CardTitle></CardHeader><CardContent>
          {state.profiles.length === 0 ? <p>No profiles yet.</p> : state.profiles.map((p) => (
            <div key={p.email} className="lx-admin-row"><span>{p.full_name || p.email}</span><Badge variant={p.role === "admin" ? "success" : "secondary"}>{p.role}</Badge></div>
          ))}</CardContent></Card>
        <Card><CardHeader><CardTitle>Recent synced scans</CardTitle></CardHeader><CardContent>
          {state.scans.length === 0 ? <p>No synced scans yet — scans appear here after farmers sign in and sync.</p> : state.scans.map((s, i) => (
            <div key={i} className="lx-admin-row"><span>{s.diagnosis_label || "Rejected / no diagnosis"}</span>
              <span>{s.diagnosis_confidence ? `${Math.round(s.diagnosis_confidence * 100)}%` : s.outcome || ""}</span></div>
          ))}</CardContent></Card>
      </section>
    </main>
  );
}
