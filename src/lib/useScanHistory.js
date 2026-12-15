"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  SCAN_QUEUE_EVENT,
  SCAN_QUEUE_KEY,
  loadCloudScans,
  mergeScans,
  readScanQueue,
} from "@/lib/scans";

/* Scan history for dashboard/reports.
 *
 * Demo mode or signed out: exactly the old behaviour — this device's
 * localStorage queue, nothing else.
 * Signed in: cloud history from PostgreSQL merged/deduped with the
 * device queue (unsynced device scans still show, marked queued), so
 * history follows the farmer across devices without hiding offline work.
 * Cloud load failures are reported via cloudError and the device queue
 * still renders — never an empty page pretending there is no history. */

export function useScanHistory() {
  const { configured, user, syncState } = useAuth();
  const [local, setLocal] = useState([]);
  const [cloud, setCloud] = useState([]);
  const [cloudState, setCloudState] = useState("idle"); // idle|loading|ready|failed
  const [cloudError, setCloudError] = useState(null);
  const [ready, setReady] = useState(false);
  const cloudRef = useRef([]);
  cloudRef.current = cloud;

  const refreshLocal = useCallback(() => {
    setLocal(readScanQueue());
    setReady(true);
  }, []);

  const refreshCloud = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!configured || !user || !supabase) {
      setCloud([]);
      setCloudState("idle");
      setCloudError(null);
      return;
    }
    setCloudState("loading");
    const result = await loadCloudScans(supabase, user.id);
    if (result.ok) {
      setCloud(result.scans);
      setCloudState("ready");
      setCloudError(null);
    } else {
      setCloudState("failed");
      setCloudError(result.error);
    }
  }, [configured, user]);

  useEffect(() => {
    refreshLocal();
    const onQueue = () => refreshLocal();
    const onStorage = (e) => {
      if (e.key === SCAN_QUEUE_KEY) refreshLocal();
    };
    window.addEventListener(SCAN_QUEUE_EVENT, onQueue);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SCAN_QUEUE_EVENT, onQueue);
      window.removeEventListener("storage", onStorage);
    };
  }, [refreshLocal]);

  /* Reload cloud history on sign-in and after each successful sync. */
  useEffect(() => {
    refreshCloud();
  }, [refreshCloud, syncState.lastSyncedAt]);

  const scans = mergeScans(local, user ? cloud : [], user?.id || null);
  const source = !configured
    ? "demo-device"
    : !user
      ? "device-signed-out"
      : cloudState === "failed"
        ? "device-cloud-failed"
        : "cloud-and-device";

  return {
    scans,
    localScans: local,
    cloudScans: cloud,
    ready,
    cloudState,
    cloudError,
    source,
    refresh: useCallback(async () => {
      refreshLocal();
      await refreshCloud();
    }, [refreshLocal, refreshCloud]),
  };
}
