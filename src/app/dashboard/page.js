"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function DashboardPage() {
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    try { setQueue(JSON.parse(localStorage.getItem("scanQueue") || "[]")); } catch { setQueue([]); }
  }, []);

  return (
    <main className="page">
      <div className="wrap">
        <span className="eyebrow">📊 Farmer dashboard</span>
        <h1>Your fields, at a glance.</h1>
        <p className="lede" style={{ marginBottom: 36 }}>
          Scan history, outbreak risk and weather in one place. Account sign-in and cloud history
          connect in the next phase; scans queued on this device already appear below.
        </p>

        <div className="grid3">
          <Card>
            <CardContent>
              <Badge variant="success">Live on this device</Badge>
              <h3 style={{ marginTop: 14 }}>Queued scans</h3>
              <div style={{ fontSize: 44, fontWeight: 850, color: "var(--lime)" }}>{queue.length}</div>
              <p>waiting to sync to your account history</p>
              <Button asChild size="sm" style={{ marginTop: 16 }}>
                <Link href="/scan">New scan</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Badge variant="warning">Placeholder · model pending</Badge>
              <h3 style={{ marginTop: 14 }}>Outbreak risk</h3>
              <div style={{ fontSize: 44, fontWeight: 850, color: "var(--amber)" }}>—</div>
              <p>
                Risk scoring activates when weather data and detection history are connected.
                No score is shown until it is computed from real inputs.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Badge variant="warning">Placeholder · API pending</Badge>
              <h3 style={{ marginTop: 14 }}>Field weather</h3>
              <div style={{ fontSize: 44, fontWeight: 850, color: "var(--amber)" }}>— °C</div>
              <p>
                Temperature, humidity and rainfall will stream from a weather API and feed the
                outbreak model. Humidity is the key driver of fungal spread.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid2" style={{ marginTop: 18 }}>
          <Card>
            <CardContent>
              <h3>Scan history</h3>
              {queue.length === 0 ? (
                <p>No scans queued yet. <Link href="/scan" style={{ color: "var(--lime)", fontWeight: 700 }}>Scan a leaf</Link> and queue it to see it here.</p>
              ) : (
                queue.map((q, i) => (
                  <div className="kv" key={i}>
                    <span>{q.name}<br /><small>{new Date(q.at).toLocaleString()}</small></span>
                    <b>{q.greenCoverage}% green · {q.status}</b>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Badge variant="outline">Illustrative layout</Badge>
              <h3 style={{ marginTop: 12 }}>Detections per week</h3>
              <p style={{ fontSize: 13.5 }}>Chart shape only — real counts replace this when history syncs.</p>
              <div className="bars" aria-hidden="true">
                {[34, 52, 44, 70, 58, 86, 64].map((h, i) => <i key={i} style={{ height: `${h}%`, opacity: 0.45 + i * 0.08 }} />)}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card style={{ marginTop: 18 }}>
          <CardContent>
            <Tabs defaultValue="alerts">
              <TabsList>
                <TabsTrigger value="alerts">Alert channels</TabsTrigger>
                <TabsTrigger value="coming">Coming with account connection</TabsTrigger>
              </TabsList>
              <TabsContent value="alerts">
                <p style={{ marginBottom: 8 }}>How outbreak warnings and crop health reports will reach the farmer.</p>
                <div className="kv"><span>✉️ AI email reports</span><b>Planned · email automation</b></div>
                <div className="kv"><span>💬 WhatsApp alerts</span><b>Planned · WhatsApp Business API</b></div>
                <div className="kv"><span>⚙️ Automation workflows</span><b>Planned · n8n webhook</b></div>
                <div className="kv"><span>🎙️ Voice summary</span><b>Available now · bottom-right button</b></div>
              </TabsContent>
              <TabsContent value="coming">
                <ul style={{ paddingLeft: 18, display: "grid", gap: 6 }}>
                  <li>Sign-in with per-farmer fields, crops and land size.</li>
                  <li>Cloud scan history with photos, diagnosis and treatment record.</li>
                  <li>Regional outbreak map built from anonymised detections.</li>
                  <li>Expert verification queue for low-confidence cases.</li>
                  <li>Outbreak alerts by WhatsApp and automation workflows.</li>
                </ul>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
