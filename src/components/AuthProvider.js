"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { pendingScanCount, syncScanQueue } from "@/lib/scans";

/* Authentication state for the whole app (Supabase Auth).
 *
 * Demo mode (no NEXT_PUBLIC_SUPABASE_* env vars): configured=false,
 * user is always null, loading=false, and sign-in helpers return an
 * honest demo-mode error. The rest of the site — scan, scout, reports,
 * dashboard, chatbot — behaves exactly as it did before accounts.
 *
 * Connected mode: the real Supabase session drives `user`. On sign-in
 * (and on reconnect) the on-device scan queue syncs to PostgreSQL and
 * syncState reports the true outcome: syncing / synced / failed with
 * the pending count. A scan is never reported saved before Supabase
 * confirms it. */

const AuthContext = createContext({
  configured: false,
  user: null,
  session: null,
  loading: false,
  authError: null,
  profileError: null,
  syncState: { status: "demo", message: null, pending: 0, lastSyncedAt: null },
  signIn: async () => ({ error: "Accounts not connected" }),
  signUp: async () => ({ error: "Accounts not connected" }),
  signOut: async () => ({ error: null }),
  syncNow: async () => ({ ok: false }),
});

export function useAuth() {
  return useContext(AuthContext);
}

const DEMO_ERROR =
  "Accounts are not connected on this deployment. No sign-in was attempted.";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState(null);
  const [profileError, setProfileError] = useState(null);
  const [syncState, setSyncState] = useState({
    status: isSupabaseConfigured ? "signed-out" : "demo",
    message: null,
    pending: 0,
    lastSyncedAt: null,
  });
  const userRef = useRef(null);
  userRef.current = user;
  const syncedForRef = useRef(null);

  const syncNow = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const currentUser = userRef.current;
    if (!supabase) {
      setSyncState((s) => ({ ...s, status: "demo", pending: pendingScanCount() }));
      return { ok: false, error: "demo-mode" };
    }
    if (!currentUser) {
      setSyncState((s) => ({
        ...s,
        status: "signed-out",
        pending: pendingScanCount(),
      }));
      return { ok: false, error: "not-signed-in" };
    }
    setSyncState((s) => ({ ...s, status: "syncing", message: null }));
    const result = await syncScanQueue(supabase, currentUser.id);
    setSyncState({
      status: result.ok ? "synced" : "failed",
      message: result.ok
        ? result.synced > 0
          ? `${result.synced} scan${result.synced === 1 ? "" : "s"} synced to your account`
          : "Account history is up to date"
        : result.error,
      pending: pendingScanCount(currentUser.id),
      lastSyncedAt: result.ok ? new Date().toISOString() : null,
    });
    return result;
  }, []);

  /* Keep public.profiles in step with the auth user. The schema also
   * creates the profile via a trigger on sign-up; this upsert covers
   * accounts created before the trigger existed. Failure is reported,
   * never hidden, and does not block sign-in. */
  const ensureProfile = useCallback(async (supabase, authUser) => {
    const { error } = await supabase.from("profiles").upsert(
      {
        id: authUser.id,
        email: authUser.email || null,
        full_name:
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          null,
      },
      { onConflict: "id" }
    );
    setProfileError(error ? error.message : null);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      setSyncState((s) => ({ ...s, status: "demo", pending: pendingScanCount() }));
      return undefined;
    }

    let cancelled = false;
    const applySession = (nextSession, event) => {
      if (cancelled) return;
      const nextUser = nextSession?.user || null;
      setSession(nextSession || null);
      setUser(nextUser);
      userRef.current = nextUser;
      setLoading(false);
      if (nextUser) {
        ensureProfile(supabase, nextUser);
        /* Sync the offline queue on sign-in / first load with a session.
         * The ref guard stops token-refresh events re-syncing in a loop;
         * reconnects and the manual button call syncNow() directly. */
        const marker = `${nextUser.id}:${event === "TOKEN_REFRESHED" ? "refresh" : "session"}`;
        if (event !== "TOKEN_REFRESHED" && syncedForRef.current !== marker) {
          syncedForRef.current = marker;
          syncNow();
        }
      } else {
        syncedForRef.current = null;
        setSyncState((s) => ({
          ...s,
          status: "signed-out",
          message: null,
          pending: pendingScanCount(),
        }));
      }
    };

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) setAuthError(error.message);
        applySession(data?.session || null, "INITIAL_SESSION");
      })
      .catch((err) => {
        if (cancelled) return;
        setAuthError(
          err?.message ||
            "Could not reach the account service. You can keep using the app on this device."
        );
        setLoading(false);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, nextSession) => applySession(nextSession, event)
    );

    const onOnline = () => {
      if (userRef.current) syncNow();
    };
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      subscription?.subscription?.unsubscribe();
      window.removeEventListener("online", onOnline);
    };
  }, [ensureProfile, syncNow]);

  const signIn = useCallback(async (email, password) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: DEMO_ERROR };
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) return { error: error.message };
    return { error: null, user: data.user, session: data.session };
  }, []);

  const signUp = useCallback(async (email, password, fullName) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: DEMO_ERROR };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: fullName ? { full_name: fullName } : undefined,
        emailRedirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth`
            : undefined,
      },
    });
    if (error) return { error: error.message };
    /* session is null when the project requires email confirmation —
     * the UI must say "check your email", not claim a login happened. */
    return { error: null, user: data.user, session: data.session };
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: null };
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setUser(null);
      setSession(null);
      userRef.current = null;
      syncedForRef.current = null;
      setSyncState({
        status: "signed-out",
        message: null,
        pending: pendingScanCount(),
        lastSyncedAt: null,
      });
    }
    return { error: error?.message || null };
  }, []);

  const value = useMemo(
    () => ({
      configured: isSupabaseConfigured,
      user,
      session,
      loading,
      authError,
      profileError,
      syncState,
      signIn,
      signUp,
      signOut,
      syncNow,
    }),
    [user, session, loading, authError, profileError, syncState, signIn, signUp, signOut, syncNow]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
