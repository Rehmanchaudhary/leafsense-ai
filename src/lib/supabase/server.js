import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

/* Server-side Supabase client — SERVER ONLY.
 *
 * Never import this module from a client component: it is the only
 * place SUPABASE_SERVICE_ROLE_KEY is read. The service-role key bypasses
 * Row Level Security, so it must never reach the browser bundle, never
 * be committed, and only be used for a genuine server-side admin need.
 * Nothing in the current app needs that power — per-user reads/writes go
 * through the browser client under RLS — so the default server client
 * below uses the anon key, and the service-role variant exists only for
 * a future trusted server job (e.g. an outbreak aggregation cron).
 *
 * Returns null in demo mode (public env vars absent/malformed). */

if (typeof window !== "undefined") {
  throw new Error(
    "src/lib/supabase/server.js must never be imported in the browser."
  );
}

function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  return fetch(url, { ...options, signal: options.signal || controller.signal }).finally(
    () => clearTimeout(timer)
  );
}

export function getSupabaseServerClient() {
  if (!isSupabaseConfigured) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  });
}

/** True when a service-role key is present server-side (value never exposed). */
export function isServiceRoleConfigured() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

/* Admin client that bypasses RLS. Server-only, use sparingly, and only
 * when a task genuinely cannot be done as the signed-in user. */
export function getSupabaseAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!SUPABASE_URL || !serviceRoleKey) return null;
  return createClient(SUPABASE_URL, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  });
}

export { isSupabaseConfigured };
