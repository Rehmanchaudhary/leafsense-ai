"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { DEMO_MODE_DETAIL } from "@/lib/supabase/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

/* Dashboard account + fields panel.
 *
 * Three honest states:
 *  - Demo mode (Supabase not connected): demo notice, device-only data.
 *  - Connected but signed out: sign-in prompt; dashboard still shows
 *    this device's queue, labelled as such (protected behaviour =
 *    cloud history/fields need sign-in, local demo keeps working).
 *  - Signed in: account identity, true sync state (syncing / synced /
 *    failed + pending count, never a claimed save), manual sync, and
 *    the farmer's fields from PostgreSQL (public.fields, RLS-scoped). */

function syncBadge(syncState) {
  switch (syncState.status) {
    case "syncing":
      return <Badge variant="secondary">Syncing scans…</Badge>;
    case "synced":
      return <Badge variant="success">Cloud history synced</Badge>;
    case "failed":
      return <Badge variant="warning">Sync failed — scans queued on device</Badge>;
    default:
      return <Badge variant="outline">Cloud history</Badge>;
  }
}

export default function AccountPanel() {
  const { configured, user, loading, profileError, syncState, signOut, syncNow } =
    useAuth();
  const [fields, setFields] = useState([]);
  const [fieldsState, setFieldsState] = useState("idle"); // idle|loading|ready|failed
  const [fieldsError, setFieldsError] = useState(null);
  const [form, setForm] = useState({ name: "", crop: "", landSize: "", location: "" });
  const [savingField, setSavingField] = useState(false);

  const loadFields = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    setFieldsState("loading");
    const { data, error } = await supabase
      .from("fields")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (error) {
      setFieldsState("failed");
      setFieldsError(error.message);
    } else {
      setFields(data || []);
      setFieldsState("ready");
      setFieldsError(null);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadFields();
    else {
      setFields([]);
      setFieldsState("idle");
    }
  }, [user, loadFields]);

  const addField = async (e) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user || savingField) return;
    const name = form.name.trim();
    if (!name) {
      setFieldsError("Give the field a name first. / Khet ka naam likhein.");
      return;
    }
    const landSize = form.landSize.trim() ? Number(form.landSize) : null;
    if (landSize != null && (!Number.isFinite(landSize) || landSize <= 0)) {
      setFieldsError("Land size must be a positive number of acres.");
      return;
    }
    setSavingField(true);
    setFieldsError(null);
    const { error } = await supabase.from("fields").insert({
      user_id: user.id,
      name,
      crop: form.crop.trim() || null,
      land_size_acres: landSize,
      location: form.location.trim() || null,
    });
    setSavingField(false);
    if (error) {
      setFieldsError(`Field was not saved: ${error.message}`);
      return;
    }
    setForm({ name: "", crop: "", landSize: "", location: "" });
    loadFields();
  };

  const deleteField = async (id) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    const { error } = await supabase
      .from("fields")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) {
      setFieldsError(`Field was not deleted: ${error.message}`);
      return;
    }
    loadFields();
  };

  if (!configured) {
    return (
      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <Badge variant="warning">Accounts not connected</Badge>
          <h3 style={{ marginTop: 12 }}>Farmer account &amp; cloud history</h3>
          <p>{DEMO_MODE_DETAIL}</p>
          <div className="auth-actions">
            <Button asChild variant="outline" size="sm">
              <Link href="/auth">See account page</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <p aria-live="polite">Checking your account…</p>
        </CardContent>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <Badge variant="outline">Signed out</Badge>
          <h3 style={{ marginTop: 12 }}>Sign in for cloud history &amp; fields</h3>
          <p>
            You are viewing this device&apos;s scan queue only. Sign in to sync
            queued scans to your PostgreSQL account history and manage your
            fields — queued scans are not lost, they sync after sign-in.
            <br />
            Sign in karein taake scans aap ke account mein save hon; device par
            queued scans sign-in ke baad sync ho jayenge.
          </p>
          <div className="auth-actions">
            <Button asChild size="sm">
              <Link href="/auth?next=/dashboard">Sign in</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/auth?mode=signup&next=/dashboard">Create account</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const initial = (user.email || "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <>
      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            {syncBadge(syncState)}
            {syncState.pending > 0 && (
              <Badge variant="warning">
                {syncState.pending} scan{syncState.pending === 1 ? "" : "s"} waiting to sync
              </Badge>
            )}
          </div>
          <div className="auth-signed-in">
            <Avatar aria-hidden="true">
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <div>
              <b>{user.user_metadata?.full_name || user.email}</b>
              <div style={{ color: "var(--muted)", fontSize: 14 }}>
                {user.email} · scans save to your PostgreSQL account history
              </div>
            </div>
          </div>
          {syncState.message && (
            <p style={{ marginTop: 10 }} aria-live="polite">
              {syncState.message}
              {syncState.lastSyncedAt
                ? ` · last synced ${new Date(syncState.lastSyncedAt).toLocaleTimeString()}`
                : ""}
            </p>
          )}
          {profileError && (
            <Alert variant="warning" role="status" style={{ marginTop: 12 }}>
              <AlertTitle>Profile record notice</AlertTitle>
              <AlertDescription>
                Signed in, but the profile row could not be saved: {profileError}
              </AlertDescription>
            </Alert>
          )}
          <div className="auth-actions">
            <Button
              size="sm"
              variant="outline"
              onClick={() => syncNow()}
              disabled={syncState.status === "syncing"}
            >
              {syncState.status === "syncing" ? "Syncing…" : "Sync scans now"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
          <p style={{ fontSize: 13, marginTop: 10 }}>
            Signing out does not delete scans queued on this device; they stay
            here and sync when the same account signs in again.
          </p>
        </CardContent>
      </Card>

      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <Badge variant="success">Your fields · PostgreSQL</Badge>
          <h3 style={{ marginTop: 12 }}>My fields / Mere khet</h3>
          {fieldsState === "loading" && <p>Loading your fields…</p>}
          {fieldsState === "ready" && fields.length === 0 && (
            <p>No fields saved yet. Add your first field below — crop and land size help treatment and dosage-by-land-size guidance later.</p>
          )}
          {fields.map((field) => (
            <div className="kv" key={field.id}>
              <span>
                <b style={{ color: "var(--text)" }}>{field.name}</b>
                <br />
                <small>
                  {field.crop || "crop not set"}
                  {field.land_size_acres != null ? ` · ${field.land_size_acres} acres` : ""}
                  {field.location ? ` · ${field.location}` : ""}
                </small>
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteField(field.id)}
                aria-label={`Delete field ${field.name}`}
              >
                Delete
              </Button>
            </div>
          ))}
          {fieldsError && (
            <Alert variant="destructive" style={{ marginTop: 12 }}>
              <AlertDescription>{fieldsError}</AlertDescription>
            </Alert>
          )}
          <form onSubmit={addField} className="fields-form">
            <div>
              <label className="ui-label" htmlFor="field-name">Field name *</label>
              <Input
                id="field-name"
                placeholder="e.g. North plot"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="ui-label" htmlFor="field-crop">Crop</label>
              <Input
                id="field-crop"
                placeholder="e.g. Tomato"
                value={form.crop}
                onChange={(e) => setForm({ ...form, crop: e.target.value })}
              />
            </div>
            <div>
              <label className="ui-label" htmlFor="field-size">Land size (acres)</label>
              <Input
                id="field-size"
                type="number"
                min="0"
                step="0.1"
                placeholder="e.g. 2.5"
                value={form.landSize}
                onChange={(e) => setForm({ ...form, landSize: e.target.value })}
              />
            </div>
            <div>
              <label className="ui-label" htmlFor="field-location">Location</label>
              <Input
                id="field-location"
                placeholder="Village / area"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <Button type="submit" size="sm" disabled={savingField}>
              {savingField ? "Saving…" : "Add field"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
