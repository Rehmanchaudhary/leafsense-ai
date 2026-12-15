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
    searchParams.get("mode") === "signup" ? "signup" : "signin"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const nextParam = searchParams.get("next");
  const nextPath =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";

  useEffect(() => {
    setError(null);
    setNotice(null);
  }, [mode]);

  const submit = async (e) => {
    e.preventDefault();
    if (!configured || busy) return;
    setError(null);
    setNotice(null);
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address. / Sahi email address likhein.");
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
        if (result.error) {
          setError(friendlyError(result.error));
        } else if (result.session) {
          setNotice("Account created — you are signed in. / Account ban gaya, aap sign in hain.");
          router.push(nextPath);
        } else {
          setNotice(
            "Account created. Please check your email and open the confirmation link, then sign in here. / Account ban gaya hai. Apni email check karein, confirmation link kholein, phir yahan sign in karein."
          );
          setMode("signin");
        }
      } else {
        const result = await signIn(cleanEmail, password);
        if (result.error) {
          setError(friendlyError(result.error));
        } else {
          router.push(nextPath);
        }
      }
    } catch (err) {
      setError(friendlyError(err?.message));
    } finally {
      setBusy(false);
    }
  };

  const initial = (user?.email || "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <main className="page">
      <div className="wrap auth-wrap">
        <span className="eyebrow">👤 Farmer account</span>
        <h1>{mode === "signup" ? "Create your account." : "Welcome back."}</h1>
        <p className="lede" style={{ marginBottom: 28 }}>
          Sign in so your leaf scans, fields and reports save to your own
          account history (PostgreSQL) and follow you across devices.
          <br />
          <span style={{ fontSize: "0.92em" }}>
            Sign in karein taake aap ke scans aur reports aap ke account mein
            mehfooz rahein — bina internet ke scans is device par queue ho
            jate hain aur baad mein sync ho jate hain.
          </span>
        </p>

        {!configured && (
          <Alert variant="warning" role="status" style={{ marginBottom: 18 }}>
            <AlertTitle>Demo mode — connect Supabase to enable accounts</AlertTitle>
            <AlertDescription>{DEMO_MODE_DETAIL}</AlertDescription>
          </Alert>
        )}

        {configured && authError && !user && (
          <Alert variant="warning" role="status" style={{ marginBottom: 18 }}>
            <AlertTitle>Account service notice</AlertTitle>
            <AlertDescription>
              {friendlyError(authError)} You can still scan leaves on this
              device — queued scans sync after you sign in.
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardContent>
            {loading ? (
              <p aria-live="polite">Checking your account… / Account check ho raha hai…</p>
            ) : user ? (
              <div>
                <Badge variant="success">Signed in</Badge>
                <div className="auth-signed-in">
                  <Avatar aria-hidden="true">
                    <AvatarFallback>{initial}</AvatarFallback>
                  </Avatar>
                  <div>
                    <b>{user.user_metadata?.full_name || user.email}</b>
                    <div style={{ color: "var(--muted)", fontSize: 14 }}>{user.email}</div>
                  </div>
                </div>
                <p style={{ marginTop: 12 }}>
                  Your queued scans sync to this account automatically when
                  you are online. / Aap ke queued scans online hote hi is
                  account mein sync ho jate hain.
                </p>
                <div className="auth-actions">
                  <Button asChild>
                    <Link href="/dashboard">Open dashboard</Link>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const result = await signOut();
                      if (result.error) setError(friendlyError(result.error));
                    }}
                  >
                    Sign out
                  </Button>
                </div>
                {error && (
                  <Alert variant="destructive" style={{ marginTop: 16 }}>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
              </div>
            ) : (
              <>
                <div className="auth-tabs" role="tablist" aria-label="Sign in or create account">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "signin"}
                    className={mode === "signin" ? "on" : ""}
                    onClick={() => setMode("signin")}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "signup"}
                    className={mode === "signup" ? "on" : ""}
                    onClick={() => setMode("signup")}
                  >
                    Sign up
                  </button>
                </div>

                <form onSubmit={submit} noValidate>
                  {mode === "signup" && (
                    <div className="auth-field">
                      <label className="ui-label" htmlFor="auth-name">
                        Full name (optional) / Poora naam
                      </label>
                      <Input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Abdul Rehman"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={!configured || busy}
                      />
                    </div>
                  )}
                  <div className="auth-field">
                    <label className="ui-label" htmlFor="auth-email">
                      Email address
                    </label>
                    <Input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={!configured || busy}
                      aria-invalid={error ? "true" : undefined}
                    />
                  </div>
                  <div className="auth-field">
                    <label className="ui-label" htmlFor="auth-password">
                      Password / Password (kam az kam 6 characters)
                    </label>
                    <div className="auth-password-row">
                      <Input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={!configured || busy}
                        aria-invalid={error ? "true" : undefined}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowPassword((v) => !v)}
                        disabled={!configured}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </Button>
                    </div>
                  </div>

                  {error && (
                    <Alert variant="destructive" style={{ marginBottom: 14 }}>
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  {notice && (
                    <Alert variant="success" role="status" style={{ marginBottom: 14 }}>
                      <AlertDescription>{notice}</AlertDescription>
                    </Alert>
                  )}

                  <Button type="submit" disabled={!configured || busy} style={{ width: "100%" }}>
                    {!configured
                      ? "Demo mode — accounts not connected yet"
                      : busy
                        ? mode === "signup"
                          ? "Creating account…"
                          : "Signing in…"
                        : mode === "signup"
                          ? "Create account"
                          : "Sign in"}
                  </Button>
                </form>

                <p className="auth-switch">
                  {mode === "signin" ? (
                    <>
                      New here?{" "}
                      <button type="button" onClick={() => setMode("signup")}>
                        Create a free account
                      </button>{" "}
                      / Naye hain? Muft account banayein.
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button type="button" onClick={() => setMode("signin")}>
                        Sign in
                      </button>{" "}
                      / Account pehle se hai? Sign in karein.
                    </>
                  )}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <p style={{ marginTop: 18, color: "var(--muted)", fontSize: 14, lineHeight: 1.65 }}>
          No account yet? Leaf scanning still works on this device without
          signing in — <Link href="/scan" style={{ color: "var(--lime)", fontWeight: 700 }}>scan a leaf</Link>{" "}
          and queue it; it syncs to your account after sign-in. Your scans are
          protected by per-user database rules (Row Level Security): only your
          account can read your history.
        </p>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <main className="page">
          <div className="wrap auth-wrap">
            <p>Loading account page…</p>
          </div>
        </main>
      }
    >
      <AuthForm />
    </Suspense>
  );
}
