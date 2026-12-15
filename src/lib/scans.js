"use client";

/* Scan history: on-device queue + optional Supabase (PostgreSQL) sync.
 *
 * The on-device queue (localStorage "scanQueue", written by /scan) is
 * the offline source of truth and keeps working exactly as before when
 * Supabase is not connected or nobody is signed in. A queue item is:
 *
 *   {
 *     clientId: string,             // stable id, dedupe/sync key
 *     name: string,                 // photo file name
 *     at: string,                   // ISO timestamp of the scan
 *     greenCoverage: number,        // % green leaf in frame
 *     discolouredCoverage: number|null, // severity signal (% yellow/brown)
 *     brightness: number|null,      // 0-255 photo-quality signal
 *     status: string,               // human-readable sync/queue state
 *     diagnosis: { label, confidence } | null,  // accepted diagnosis only
 *     outcome: string,              // scan phase: done|rejected|blocked|...
 *     modelVersion: string|null,
 *     syncStatus: "queued"|"synced"|"failed",
 *     syncedUserId: string|null,    // account this item synced to
 *     ownerUserId: string|null,     // account signed in when queued
 *     cloudId: string|null,         // public.scans.id once synced
 *     syncedAt: string|null,
 *     syncError: string|null,
 *   }
 *
 * Older queue items (written before accounts existed) may lack the
 * sync fields; they are treated as queued and sync on first sign-in.
 * Items synced to (or queued under) a different account are never
 * copied into another account on a shared device.
 *
 * Honesty rules: an item is only marked "synced" after Supabase
 * confirms the upsert; failures keep it queued on the device with the
 * error recorded. Nothing here claims a save that did not happen. */

export const SCAN_QUEUE_KEY = "scanQueue";
export const SCAN_QUEUE_EVENT = "scanQueueUpdated";
const MAX_LOCAL_SCANS = 50;

export function newClientId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function readScanQueue() {
  try {
    const list = JSON.parse(localStorage.getItem(SCAN_QUEUE_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeScanQueue(list) {
  try {
    localStorage.setItem(
      SCAN_QUEUE_KEY,
      JSON.stringify(list.slice(0, MAX_LOCAL_SCANS))
    );
  } catch {
    /* storage unavailable — caller surfaces queue state honestly */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SCAN_QUEUE_EVENT));
  }
}

/** Add one scan to the on-device queue. Returns the stored item. */
export function queueScan(item) {
  const stored = {
    clientId: item.clientId || newClientId(),
    discolouredCoverage: null,
    brightness: null,
    syncStatus: "queued",
    syncedUserId: null,
    ownerUserId: null,
    cloudId: null,
    syncedAt: null,
    syncError: null,
    ...item,
    status: item.status || "queued-offline",
  };
  const list = readScanQueue();
  list.unshift(stored);
  writeScanQueue(list);
  return stored;
}

function dedupeKey(item) {
  if (item?.clientId) return `id:${item.clientId}`;
  return `legacy:${item?.at || ""}|${item?.name || ""}|${item?.diagnosis?.label || ""}`;
}

/** Map a queue item to a public.scans row (see supabase/schema.sql). */
export function scanToRow(item, userId) {
  return {
    user_id: userId,
    client_id: item.clientId,
    name: item.name || "Leaf scan",
    scanned_at: item.at || new Date().toISOString(),
    green_coverage:
      typeof item.greenCoverage === "number" ? item.greenCoverage : null,
    discoloured_coverage:
      typeof item.discolouredCoverage === "number"
        ? item.discolouredCoverage
        : null,
    brightness: typeof item.brightness === "number" ? item.brightness : null,
    status: item.status || "queued-offline",
    outcome: item.outcome || null,
    diagnosis_label: item.diagnosis?.label || null,
    diagnosis_confidence:
      typeof item.diagnosis?.confidence === "number"
        ? item.diagnosis.confidence
        : null,
    model_version: item.modelVersion || null,
    source: "device-queue",
  };
}

/** Map a public.scans row back to the queue-item shape the UI renders. */
export function rowToScan(row) {
  return {
    clientId: row.client_id,
    cloudId: row.id,
    fieldId: row.field_id || null,
    name: row.name || "Leaf scan",
    at: row.scanned_at,
    greenCoverage: row.green_coverage,
    discolouredCoverage: row.discoloured_coverage,
    brightness: row.brightness,
    status: "synced to account",
    outcome: row.outcome || null,
    diagnosis: row.diagnosis_label
      ? {
          label: row.diagnosis_label,
          confidence:
            row.diagnosis_confidence == null
              ? null
              : Number(row.diagnosis_confidence),
        }
      : null,
    modelVersion: row.model_version || null,
    syncStatus: "synced",
    syncedUserId: row.user_id,
    ownerUserId: row.user_id,
    syncedAt: row.updated_at || row.created_at || null,
    syncError: null,
    source: "cloud",
  };
}

function belongsToOtherAccount(item, userId) {
  const owner = item.syncedUserId || item.ownerUserId;
  return Boolean(owner && userId && owner !== userId);
}

/**
 * Merge device queue + cloud history for display, deduped by clientId.
 * A local item that has not synced yet wins over its cloud copy (it is
 * the newer state); otherwise the cloud row wins. When signed in,
 * another account's device items are hidden; signed out, the full
 * device queue shows exactly as it did before accounts.
 */
export function mergeScans(local, cloud, userId = null) {
  const byKey = new Map();
  for (const item of cloud || []) byKey.set(dedupeKey(item), item);
  for (const item of local || []) {
    if (userId && belongsToOtherAccount(item, userId)) continue;
    const key = dedupeKey(item);
    const existing = byKey.get(key);
    if (!existing || item.syncStatus !== "synced") {
      byKey.set(key, { source: "device", ...item });
    }
  }
  return [...byKey.values()].sort(
    (a, b) => new Date(b.at || 0) - new Date(a.at || 0)
  );
}

let syncInFlight = null;

/**
 * Push every queued/failed device scan to PostgreSQL for this user.
 * Idempotent: upserts on (user_id, client_id), so re-running after a
 * reconnect or sign-in never duplicates rows. Resolves with
 * { ok, synced, pending, error } and never throws.
 */
export function syncScanQueue(supabase, userId) {
  if (!supabase || !userId) {
    return Promise.resolve({ ok: false, synced: 0, pending: 0, error: "not-signed-in" });
  }
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const list = readScanQueue();
    let changed = false;
    for (const item of list) {
      if (!item.clientId) {
        item.clientId = newClientId();
        changed = true;
      }
    }
    if (changed) writeScanQueue(list);

    const pending = list.filter(
      (item) =>
        !belongsToOtherAccount(item, userId) &&
        !(item.syncStatus === "synced" && item.syncedUserId === userId)
    );
    if (pending.length === 0) {
      return { ok: true, synced: 0, pending: 0, error: null };
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return {
        ok: false,
        synced: 0,
        pending: pending.length,
        error: "offline — scans stay queued on this device",
      };
    }

    const rows = pending.map((item) => ({
      ...scanToRow(item, userId),
      status: "synced to account",
    }));
    const { data, error } = await supabase
      .from("scans")
      .upsert(rows, { onConflict: "user_id,client_id" })
      .select("id, client_id");

    const now = new Date().toISOString();
    if (error) {
      const message = error.message || "Cloud sync failed";
      for (const item of pending) {
        item.syncStatus = "failed";
        item.syncError = message;
        item.status = "sync failed — queued on device";
      }
      writeScanQueue(list);
      return { ok: false, synced: 0, pending: pending.length, error: message };
    }

    const cloudIds = new Map((data || []).map((r) => [r.client_id, r.id]));
    let synced = 0;
    for (const item of pending) {
      if (!cloudIds.has(item.clientId)) continue;
      item.syncStatus = "synced";
      item.syncedUserId = userId;
      item.ownerUserId = item.ownerUserId || userId;
      item.cloudId = cloudIds.get(item.clientId);
      item.syncedAt = now;
      item.syncError = null;
      item.status = "synced to account";
      synced++;
    }
    writeScanQueue(list);
    return {
      ok: synced === pending.length,
      synced,
      pending: pending.length - synced,
      error:
        synced === pending.length
          ? null
          : "Some scans were not confirmed by the server and stay queued",
    };
  })()
    .catch((err) => ({
      ok: false,
      synced: 0,
      pending: readScanQueue().filter((i) => i.syncStatus !== "synced").length,
      error: err?.message || "Cloud sync failed — scans stay queued on this device",
    }))
    .finally(() => {
      syncInFlight = null;
    });

  return syncInFlight;
}

/** Load this user's cloud scan history (newest first). Never throws. */
export async function loadCloudScans(supabase, userId, limit = 200) {
  if (!supabase || !userId) return { ok: false, scans: [], error: "not-signed-in" };
  const { data, error } = await supabase
    .from("scans")
    .select("*")
    .eq("user_id", userId)
    .order("scanned_at", { ascending: false })
    .limit(limit);
  if (error) {
    return { ok: false, scans: [], error: error.message || "Could not load cloud history" };
  }
  return { ok: true, scans: (data || []).map(rowToScan), error: null };
}

/** Count device scans still waiting to sync for this user (or anyone). */
export function pendingScanCount(userId = null) {
  return readScanQueue().filter(
    (item) =>
      !(item.syncStatus === "synced" && (!userId || item.syncedUserId === userId)) &&
      !(userId && belongsToOtherAccount(item, userId))
  ).length;
}
