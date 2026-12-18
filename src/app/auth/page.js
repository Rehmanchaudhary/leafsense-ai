"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { DEMO_MODE_DETAIL } from "@/lib/supabase/config";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, EyeOff, Leaf, Lock, Mail, ShieldCheck, Sprout } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";

/* Sign in / sign up (Supabase Auth, email + password).
 *
 * Demo mode (Supabase env vars absent): the form is shown disabled with
 * the honest demo-mode notice — no fake login, session or user is ever
 * created. The rest of the app keeps working on this device.
 *
 * Connected mode: real Supabase Auth. Sign-up may return no session
 * when the project requires email confirmation; that is stated plainly
 * ("check your email") instead of claiming the farmer is signed in.
 * Errors from Supabase are shown in English + Roman Urdu. */

function friendlyError(message) {
  const m = (message || "").toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "Email or password is incorrect. / Email ya password ghalat hai — dobara check kar ke likhein.";
  }
  if (m.includes("email not confirmed")) {
    return "Please confirm your email first — open the confirmation link we sent you. / Pehle apni email confirm karein, inbox mein bheja gaya link kholein.";
  }
  if (m.includes("already registered") || m.includes("already exists")) {
    return "An account with this email already exists — try signing in. / Is email par account pehle se hai — sign in kar ke dekhein.";
  }
  if (m.includes("password")) {
    return `${message} / Password kam az kam 6 characters ka rakhein.`;
  }
  if (
    m.includes("fetch") ||
    m.includes("abort") ||
    m.includes("network") ||
    m.includes("failed to fetch") ||
    m.includes("load failed")
  ) {
    return "Could not reach the account service — check your connection and try again. Nothing was signed in. / Account service tak rasai nahi hui — internet check kar ke dobara koshish karein.";
  }
  return message || "Something went wrong. Please try again.";
}

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { configured, user, loading, authError, signIn, signUp, signOut } = useAuth();
  const [mode, setMode] = useState(
    searchParams.get("mode") === "signup" ? "signup" : searchParams.get("mode") === "forgot" ? "forgot" : "signin"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const nextParam = searchParams.get("next");
  const nextPath = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";
  useEffect(() => { setError(null); setNotice(null); }, [mode]);

  const submit = async (e) => {
    e.preventDefault();
    if (!configured || busy) return;
    setError(null); setNotice(null);
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address. / Sahi email address likhein.");
      return;
    }
    if (mode === "forgot") {
      setBusy(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (resetError) setError(friendlyError(resetError.message));
        else setNotice("If an account exists for this email, a password-reset link is on its way. / Agar is email par account hai to reset link bhej diya gaya hai.");
      } catch (err) { setError(friendlyError(err?.message)); }
      finally { setBusy(false); }
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters. / Password kam az kam 6 characters ka hona chahiye.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const result = await signUp(cleanEmail, password, fullName.trim());
        if (result.error) setError(friendlyError(result.error));
        else if (result.session) {
          setNotice("Account created — you are signed in. / Account ban gaya, aap sign in hain.");
          router.push(nextPath);
        } else {
          setNotice("Account created. Please check your email and open the confirmation link, then sign in here. / Account ban gaya hai. Apni email check karein, confirmation link kholein, phir yahan sign in karein.");
          setMode("signin");
        }
      } else {
        const result = await signIn(cleanEmail, password);
        if (result.error) setError(friendlyError(result.error));
        else router.push(nextPath);
      }
    } catch (err) { setError(friendlyError(err?.message)); }
    finally { setBusy(false); }
  };

  const initial = (user?.email || "?").trim().charAt(0).toUpperCase() || "?";
  const titles = {
    signin: ["Welcome back.", "Sign in so your scans and reports follow you across devices."],
    signup: ["Create your account.", "Save scan history to your own account, synced when you are online."],
    forgot: ["Reset your password.", "We will email you a secure reset link."],
  };

  return (
    <main className="lx-auth">
      <section className="lx-auth-visual" aria-hidden="true">
        <img src="/images/moss-branch.webp" alt="" width="1600" height="900" />
        <div>
          <span className="lx-brand lx-brand-light"><span className="lx-brand-mark"><Sprout size={19} /></span><span>LeafSense<em>AI</em></span></span>
          <h2>Grow smarter,<br />from planting to harvest.</h2>
          <p><ShieldCheck size={16} /> Diagnosis runs on your device. Your account only syncs your history.</p>
        </div>
      </section>
      <section className="lx-auth-panel">
        <div className="lx-auth-inner">
          <p className="lx-kicker"><span className="lx-dot" /> Farmer account</p>
          <h1>{titles[mode][0]}</h1>
          <p className="lx-auth-lede">{titles[mode][1]}</p>

          {!configured && (
            <Alert variant="warning" role="status" style={{ marginBottom: 18 }}>
              <AlertTitle>Accounts are not connected on this deployment</AlertTitle>
              <AlertDescription>{DEMO_MODE_DETAIL}</AlertDescription>
            </Alert>
          )}
          {configured && authError && !user && (
            <Alert variant="warning" role="status" style={{ marginBottom: 18 }}>
              <AlertTitle>Account service notice</AlertTitle>
              <AlertDescription>{friendlyError(authError)} You can still scan leaves on this device.</AlertDescription>
            </Alert>
          )}

          <Card className="lx-auth-card">
            <CardContent className="p-7">
              {loading ? (
                <div aria-live="polite" className="grid gap-4">
                  <Skeleton className="h-6 w-2/3" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" />
                  <p className="text-sm text-[#728276]">Checking your account… / Account check ho raha hai…</p>
                </div>
              ) : user ? (
                <div className="grid gap-5">
                  <Badge variant="success" className="justify-self-start">Signed in</Badge>
                  <div className="flex items-center gap-4">
                    <Avatar aria-hidden="true"><AvatarFallback>{initial}</AvatarFallback></Avatar>
                    <div>
                      <b className="text-[#1c2b21]">{user.user_metadata?.full_name || user.email}</b>
                      <div className="text-sm text-[#728276]">{user.email}</div>
                    </div>
                  </div>
                  <p className="text-[15px] leading-relaxed text-[#3d4f43]">Your queued scans sync to this account automatically when you are online.</p>
                  <div className="flex flex-wrap gap-3">
                    <Button asChild size="lg"><Link href="/dashboard">Open dashboard</Link></Button>
                    <Button variant="outline" size="lg" onClick={async () => {
                      const result = await signOut();
                      if (result.error) setError(friendlyError(result.error));
                    }}>Sign out</Button>
                  </div>
                  {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
                </div>
              ) : (
                <>
                  {mode !== "forgot" && (
                    <div className="lx-auth-tabs" role="tablist" aria-label="Sign in or create account">
                      <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "on" : ""} onClick={() => setMode("signin")}>Sign in</button>
                      <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => setMode("signup")}>Sign up</button>
                    </div>
                  )}
                  <form onSubmit={submit} noValidate className="grid gap-5">
                    {mode === "signup" && (
                      <div className="grid gap-2">
                        <Label htmlFor="auth-name">Full name (optional)</Label>
                        <Input id="auth-name" type="text" autoComplete="name" placeholder="e.g. Abdul Rehman"
                          value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={!configured || busy} />
                      </div>
                    )}
                    <div className="grid gap-2">
                      <Label htmlFor="auth-email">Email address</Label>
                      <div className="relative">
                        <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8fa696]" aria-hidden="true" />
                        <Input id="auth-email" type="email" autoComplete="email" placeholder="you@example.com" className="pl-11"
                          value={email} onChange={(e) => setEmail(e.target.value)} disabled={!configured || busy} required />
                      </div>
                    </div>
                    {mode !== "forgot" && (
                      <div className="grid gap-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="auth-password">Password</Label>
                          {mode === "signin" && (
                            <button type="button" className="text-sm font-bold text-[#1b7a3d] bg-transparent border-0 cursor-pointer p-0"
                              onClick={() => setMode("forgot")}>Forgot password?</button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8fa696]" aria-hidden="true" />
                          <Input id="auth-password" type={showPassword ? "text" : "password"}
                            autoComplete={mode === "signup" ? "new-password" : "current-password"}
                            placeholder="At least 6 characters" className="pl-11 pr-12"
                            value={password} onChange={(e) => setPassword(e.target.value)} disabled={!configured || busy} required />
                          <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 grid place-items-center w-9 h-9 rounded-full bg-transparent border-0 cursor-pointer text-[#728276]"
                            onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>
                    )}
                    {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
                    {notice && <Alert variant="success" role="status"><AlertDescription>{notice}</AlertDescription></Alert>}
                    <Button type="submit" size="lg" className="w-full" disabled={!configured || busy}>
                      <Leaf size={17} aria-hidden="true" />
                      {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
                    </Button>
                    {mode === "forgot" && (
                      <button type="button" className="text-sm font-bold text-[#1b7a3d] bg-transparent border-0 cursor-pointer"
                        onClick={() => setMode("signin")}>Back to sign in</button>
                    )}
                  </form>
                </>
              )}
            </CardContent>
          </Card>
          <p className="lx-auth-foot">
            No account needed to scan — <Link href="/scan">try the leaf scanner</Link> on this device first.
          </p>
        </div>
      </section>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<main className="lx-auth"><section className="lx-auth-panel"><div className="lx-auth-inner"><Skeleton className="h-10 w-64" /></div></section></main>}>
      <AuthForm />
    </Suspense>
  );
}
