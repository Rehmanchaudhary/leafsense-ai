"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { DEMO_MODE_NOTICE } from "@/lib/supabase/config";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const LINKS = [
  { href: "/scan", label: "Leaf Scan" },
  { href: "/scout", label: "Robotic Scout" },
  { href: "/reports", label: "Reports" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { configured, user, loading, signOut } = useAuth();

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isCurrent = (href) => pathname === href || pathname?.startsWith(`${href}/`);
  const initial = (user?.email || "?").trim().charAt(0).toUpperCase() || "?";

  /* Auth area, three honest states:
   *  - demo mode: "Sign in" + Demo pill linking to /auth, where the
   *    full demo-mode notice explains accounts are not connected yet;
   *  - signed out (connected): Sign in link;
   *  - signed in: avatar initial + email + Sign out. */
  const authDesktop = loading ? (
    <span className="nav-auth-muted" aria-live="polite">Account…</span>
  ) : user ? (
    <span className="nav-user">
      <Avatar aria-hidden="true" className="nav-avatar">
        <AvatarFallback>{initial}</AvatarFallback>
      </Avatar>
      <span className="nav-user-email" title={user.email}>{user.email}</span>
      <button type="button" className="nav-signout" onClick={() => signOut()}>
        Sign out
      </button>
    </span>
  ) : (
    <Link
      href="/auth"
      className="nav-signin"
      aria-current={isCurrent("/auth") ? "page" : undefined}
      title={configured ? "Sign in to your farmer account" : DEMO_MODE_NOTICE}
    >
      Sign in
      {!configured && <span className="nav-demo-pill">Demo</span>}
    </Link>
  );

  const authMobile = loading ? (
    <span className="nav-menu-auth">Account…</span>
  ) : user ? (
    <>
      <span className="nav-menu-auth">
        Signed in as {user.email}
      </span>
      <button
        type="button"
        className="nav-menu-signout"
        onClick={() => {
          setOpen(false);
          signOut();
        }}
      >
        Sign out
      </button>
    </>
  ) : (
    <Link href="/auth" aria-current={isCurrent("/auth") ? "page" : undefined}>
      {configured
        ? "👤 Sign in / Sign up"
        : "👤 Sign in — Demo mode (connect Supabase to enable accounts)"}
    </Link>
  );

  return (
    <header className="nav">
      <Link href="/" className="brand" aria-current={pathname === "/" ? "page" : undefined}>
        <span className="dot" aria-hidden="true" /> Crop Health &amp; Robotic Scouting
      </Link>
      <nav aria-label="Primary">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isCurrent(link.href) ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <span className="nav-auth">{authDesktop}</span>
      <Link href="/scan" className="btn small">Scan a leaf</Link>
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="nav-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "×" : "☰"}
      </button>
      <div id="nav-menu" className={`nav-menu${open ? " open" : ""}`}>
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isCurrent(link.href) ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
        {authMobile}
        <Link href="/scan">🔬 Scan a leaf</Link>
      </div>
    </header>
  );
}
