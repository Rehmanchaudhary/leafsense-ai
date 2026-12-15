"use client";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

/* Browser Supabase client (singleton).
 *
 * Returns null in demo mode (env vars absent/malformed) so every caller
 * must handle the not-connected case explicitly instead of crashing or
 * pretending a connection exists. The session persists in localStorage
 * and refreshes automatically once a real project is connected. */

let browserClient = null;

/* Bound every Supabase request so a paused/unreachable project (free
 * tier pauses after ~1 week idle) surfaces as an honest error in the
 * UI instead of an endless "Signing in…" spinner. */
function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  return fetch(url, { ...options, signal: options.signal || controller.signal }).finally(
    () => clearTimeout(timer)
  );
}

export function getSupabaseBrowserClient() {
  if (!isSupabaseConfigured) return null;
  if (!browserClient) {
    browserClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: { fetch: fetchWithTimeout },
    });
  }
  return browserClient;
}

export { isSupabaseConfigured };
