"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/* Simulated greenhouse with TWO scouts sharing one infection state:
 *  - a ground rover patrolling serpentine routes between rows, and
 *  - an aerial drone flying a lawnmower tour over the rows with a
 *    visible scanning cone.
 * Whichever scout reaches an infected plant first flags it; the flag,
 * the minimap and the HUD counts all read from the same sets, so rover
 * and drone discoveries can never disagree. Everything here is a
 * screen-only simulation — no physical robot or drone is connected.
 *
 * Camera views (buttons or keys 1/2/3): rover chase, drone aerial,
 * top-down map. The camera always eases toward the active view's
 * desired position (exponential damping), so switching views is a
 * smooth flight, never a jump cut. Dragging on the canvas orbits in
 * the drone/top views; touch-action: pan-y keeps vertical page
 * scrolling working on touch devices.
 *
 * Performance: plants are InstancedMeshes (stems / leaf blobs /
 * fruit), shared geometries/materials elsewhere, pixel ratio capped
 * at 1.75, rendering pauses when the tab is hidden or the scene is
 * off-screen, prefers-reduced-motion slows the tour and starts on
 * the static top-down view, and everything is disposed on unmount. */

const COLS = 10, ROWS = 6;
const INFECTED = new Set([7, 18, 23, 34, 41, 52]);
const VIEWS = [
  { id: "rover", key: "1", label: "🤖 Rover view" },
  { id: "drone", key: "2", label: "🚁 Drone aerial" },
  { id: "top", key: "3", label: "🗺️ Top-down map" },
];
const VIEW_NAMES = { rover: "Rover view", drone: "Drone aerial view", top: "Top-down map view" };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerpAngle = (a, b, t) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
const smooth = (t) => t * t * (3 - 2 * t);

export default function GreenhouseScene({ height = 460 }) {
  const mountRef = useRef(null);
  const viewRef = useRef("drone");
  const [view, setViewState] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "top"
      : "drone"
  );
  const [hud, setHud] = useState({
    scanned: 0, flagged: 0, roverCell: 0, droneCell: 0, flaggedCells: [],
    altitude: 0, speed: 0, battery: 100, status: "Aerial scan tour", lastFlagBy: null,
  });

  const setView = (v) => { viewRef.current = v; setViewState(v); };
  useEffect(() => { viewRef.current = view; }, [view]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speedFactor = reduced ? 0.22 : 1;

    const W = mount.clientWidth || 800, H = height;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07170d);
    scene.fog = new THREE.Fog(0x07170d, 24, 48);
    const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 120);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.style.cursor = "grab";
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xbfffc9, 0.55));
    const sun = new THREE.DirectionalLight(0xfff3c4, 2.1);
    sun.position.set(8, 14, 6); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -13; sun.shadow.camera.right = 13;
    sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11;
    scene.add(sun);
    const glow = new THREE.PointLight(0xa3e635, 14, 9);
    scene.add(glow);
    const droneGlow = new THREE.PointLight(0x22d3ee, 10, 8);
    scene.add(droneGlow);

    /* ---------- greenhouse shell ---------- */
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 18),
      new THREE.MeshStandardMaterial({ color: 0x1a2b18, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const rowMat = new THREE.MeshStandardMaterial({ color: 0x2e2118, roughness: 1 });
    const bedGeo = new THREE.BoxGeometry(15.6, 0.22, 1.15);
    for (let r = 0; r < ROWS; r++) {
      const bed = new THREE.Mesh(bedGeo, rowMat);
      bed.position.set(0, 0.11, (r - (ROWS - 1) / 2) * 2.1);
      bed.receiveShadow = true; scene.add(bed);
    }
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x9fd8b4, metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.85 });
    const archGeo = new THREE.TorusGeometry(7.6, 0.045, 8, 40, Math.PI);
    for (let i = 0; i < 7; i++) {
      const arch = new THREE.Mesh(archGeo, frameMat);
      arch.position.set(-9 + i * 3, 0, 0);
      arch.rotation.y = Math.PI / 2;
      scene.add(arch);
    }
    const purlinGeo = new THREE.CylinderGeometry(0.035, 0.035, 18.4, 6);
    for (const a of [0.35, 0.9, Math.PI / 2, Math.PI - 0.9, Math.PI - 0.35]) {
      const purlin = new THREE.Mesh(purlinGeo, frameMat);
      purlin.rotation.z = Math.PI / 2;
      purlin.position.set(0, Math.sin(a) * 7.6, Math.cos(a) * 7.6);
      scene.add(purlin);
    }
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(7.6, 7.6, 18.4, 32, 1, true, 0, Math.PI),
      new THREE.MeshPhysicalMaterial({ color: 0xbfffd9, transparent: true, opacity: 0.06, side: THREE.DoubleSide, roughness: 0.15 })
    );
    glass.rotation.z = Math.PI / 2; glass.rotation.y = Math.PI / 2;
    scene.add(glass);

    /* Drone landing / charging pad (simulation base station) */
    const PAD = new THREE.Vector3(-8.4, 0, -6.3);
    const padDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 36),
      new THREE.MeshStandardMaterial({ color: 0x12291a, roughness: 0.9 })
    );
    padDisc.rotation.x = -Math.PI / 2; padDisc.position.set(PAD.x, 0.02, PAD.z);
    padDisc.receiveShadow = true; scene.add(padDisc);
    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.0, 36),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    padRing.rotation.x = -Math.PI / 2; padRing.position.set(PAD.x, 0.035, PAD.z);
    scene.add(padRing);
    const padMarkMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
    for (const [w, d, ox, oz] of [[0.12, 0.72, -0.26, 0], [0.12, 0.72, 0.26, 0], [0.52, 0.12, 0, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), padMarkMat);
      bar.position.set(PAD.x + ox, 0.04, PAD.z + oz);
      scene.add(bar);
    }

    /* ---------- plants (instanced) ---------- */
    const plantPos = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        plantPos.push({ x: (c - (COLS - 1) / 2) * 1.55, z: (r - (ROWS - 1) / 2) * 2.1, idx: r * COLS + c });

    const dummy = new THREE.Object3D();
    const stemMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.035, 0.05, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: 0x2f6b33, roughness: 0.9 }),
      plantPos.length
    );
    plantPos.forEach((p, i) => {
      dummy.position.set(p.x, 0.82, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); stemMesh.setMatrixAt(i, dummy.matrix);
    });
    scene.add(stemMesh);

    const BLOBS_PER = 4;
    const blobMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),
      plantPos.length * BLOBS_PER
    );
    blobMesh.castShadow = true;
    const blobs = []; // {plant, x, y, z, s, phase}
    const healthyA = new THREE.Color(0x3fae4a), healthyB = new THREE.Color(0x65c24e);
    const sickColor = new THREE.Color(0xd97706);
    plantPos.forEach((p) => {
      for (let b = 0; b < BLOBS_PER; b++) {
        const blob = {
          plant: p.idx,
          x: p.x + (Math.random() - 0.5) * 0.55,
          y: 1.25 + b * 0.22,
          z: p.z + (Math.random() - 0.5) * 0.55,
          s: 0.3 + Math.random() * 0.18,
          phase: Math.random() * Math.PI * 2,
        };
        blobs.push(blob);
        blobMesh.setColorAt(blobs.length - 1, b % 2 ? healthyA : healthyB);
      }
    });
    if (blobMesh.instanceColor) blobMesh.instanceColor.needsUpdate = true;
    scene.add(blobMesh);

    const FRUIT_PER = 3;
    const fruitMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.07, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xe23b2e, roughness: 0.4 }),
      plantPos.length * FRUIT_PER
    );
    let fi = 0;
    plantPos.forEach((p) => {
      for (let f = 0; f < FRUIT_PER; f++, fi++) {
        dummy.position.set(p.x + (Math.random() - 0.5) * 0.8, 1.15 + Math.random() * 0.6, p.z + (Math.random() - 0.5) * 0.8);
        dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
        dummy.updateMatrix(); fruitMesh.setMatrixAt(fi, dummy.matrix);
      }
    });
    scene.add(fruitMesh);

    /* Flag markers: pulsing ring + floating diamond, shown on discovery */
    const markerRingGeo = new THREE.RingGeometry(0.42, 0.55, 28);
    const markerRingMat = new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const markerGemGeo = new THREE.OctahedronGeometry(0.17);
    const markerGemMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 1.6, roughness: 0.3 });
    const markers = plantPos.map((p) => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(markerRingGeo, markerRingMat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.26; g.add(ring);
      const gem = new THREE.Mesh(markerGemGeo, markerGemMat);
      gem.position.y = 2.25; g.add(gem);
      g.position.set(p.x, 0, p.z);
      g.visible = false;
      scene.add(g);
      return { group: g, ring, gem, phase: Math.random() * Math.PI * 2 };
    });

    /* ---------- shared scout state (single source of truth) ---------- */
    const scannedCells = new Set();
    const flaggedCells = new Set();
    let lastFlagBy = null;
    const flagPlant = (idx, by) => {
      if (flaggedCells.has(idx)) return;
      flaggedCells.add(idx);
      lastFlagBy = by;
      for (let b = 0; b < BLOBS_PER; b++) blobMesh.setColorAt(idx * BLOBS_PER + b, sickColor);
      if (blobMesh.instanceColor) blobMesh.instanceColor.needsUpdate = true;
      markers[idx].group.visible = true;
    };
    const scanAt = (x, z, radius, by) => {
      for (const p of plantPos) {
        if (Math.hypot(p.x - x, p.z - z) < radius) {
          scannedCells.add(p.idx);
          if (INFECTED.has(p.idx)) flagPlant(p.idx, by);
        }
      }
    };

    /* ---------- rover ---------- */
    const rover = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe8f5e9, metalness: 0.35, roughness: 0.35 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x3f6212, emissiveIntensity: 0.7, roughness: 0.4 });
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.78), bodyMat);
    rBody.position.y = 0.52; rBody.castShadow = true; rover.add(rBody);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.1, 0.8), accentMat);
    stripe.position.y = 0.42; rover.add(stripe);
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 18);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x14251a, roughness: 0.9 });
    const wheels = [];
    for (const [wx, wz] of [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.x = Math.PI / 2; w.position.set(wx, 0.24, wz); w.castShadow = true;
      rover.add(w); wheels.push(w);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), bodyMat);
    mast.position.set(0.32, 1.15, 0); rover.add(mast);
    const head = new THREE.Group();
    const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.3), bodyMat);
    headBox.castShadow = true; head.add(headBox);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0x0b1f2a, emissive: 0x22d3ee, emissiveIntensity: 1.4, roughness: 0.2 }));
    lens.rotation.z = Math.PI / 2; lens.position.x = 0.26; head.add(lens);
    head.position.set(0.32, 1.68, 0); rover.add(head);
    const roverCone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.4, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    roverCone.rotation.z = Math.PI / 2.6; roverCone.position.set(1.25, 1.05, 0); rover.add(roverCone);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 2 }));
    beacon.position.set(-0.42, 0.85, 0); rover.add(beacon);
    scene.add(rover);

    const roverPath = [];
    for (let r = 0; r < ROWS; r++) {
      const z = (r - (ROWS - 1) / 2) * 2.1 + 1.05;
      if (r % 2 === 0) roverPath.push(new THREE.Vector3(-8.2, 0, z), new THREE.Vector3(8.2, 0, z));
      else roverPath.push(new THREE.Vector3(8.2, 0, z), new THREE.Vector3(-8.2, 0, z));
    }
    const roverCurve = new THREE.CatmullRomCurve3(roverPath, true, "catmullrom", 0.08);
    const roverLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(roverCurve.getPoints(220)),
      new THREE.LineBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.35 })
    );
    roverLine.position.y = 0.06; scene.add(roverLine);

    /* ---------- drone (built from primitives) ---------- */
    const drone = new THREE.Group();
    drone.rotation.order = "YXZ";
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xf2f7ee, metalness: 0.3, roughness: 0.32 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1c2b20, metalness: 0.55, roughness: 0.45 });
    const droneAccent = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.9, roughness: 0.4 });

    const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.72), shellMat);
    dBody.castShadow = true; drone.add(dBody);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), shellMat);
    canopy.scale.set(1.15, 0.42, 0.82); canopy.position.y = 0.13; canopy.castShadow = true; drone.add(canopy);
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.56), carbonMat);
    belly.position.y = -0.15; drone.add(belly);
    const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.74), droneAccent);
    noseStripe.position.x = 0.46; drone.add(noseStripe);
    // GPS mast + top strobe
    const gps = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.22, 10), carbonMat);
    gps.position.set(-0.18, 0.32, 0); drone.add(gps);
    const strobeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2 });
    const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), strobeMat);
    strobe.position.set(-0.18, 0.47, 0); drone.add(strobe);
    // rear antennas
    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), carbonMat);
      ant.position.set(-0.52, -0.12, 0.18 * s); ant.rotation.z = 0.7; ant.rotation.x = 0.35 * s;
      drone.add(ant);
    }

    const rotors = [];
    const armGeo = new THREE.BoxGeometry(0.92, 0.09, 0.13);
    const motorGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.16, 14);
    const bladeGeo = new THREE.BoxGeometry(0.84, 0.015, 0.075);
    const blurGeo = new THREE.CircleGeometry(0.44, 28);
    const guardGeo = new THREE.TorusGeometry(0.46, 0.018, 8, 32);
    const ledGreen = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x65a30d, emissiveIntensity: 2.2 });
    const ledRed = new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 2.2 });
    const ledGeo = new THREE.SphereGeometry(0.045, 10, 10);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const arm = new THREE.Mesh(armGeo, carbonMat);
      arm.position.set(0.34 * sx, 0.05, 0.34 * sz);
      arm.rotation.y = -Math.atan2(sz, sx);
      arm.castShadow = true; drone.add(arm);
      const motor = new THREE.Mesh(motorGeo, carbonMat);
      motor.position.set(0.64 * sx, 0.1, 0.64 * sz); motor.castShadow = true; drone.add(motor);
      const rotor = new THREE.Group();
      rotor.position.set(0.64 * sx, 0.21, 0.64 * sz);
      const blade1 = new THREE.Mesh(bladeGeo, carbonMat); rotor.add(blade1);
      const blade2 = new THREE.Mesh(bladeGeo, carbonMat); blade2.rotation.y = Math.PI / 2; rotor.add(blade2);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), droneAccent);
      rotor.add(hub);
      drone.add(rotor);
      rotors.push({ group: rotor, dir: sx * sz > 0 ? 1 : -1 });
      const blur = new THREE.Mesh(blurGeo, new THREE.MeshBasicMaterial({
        color: 0xd9f99d, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false,
      }));
      blur.rotation.x = -Math.PI / 2; blur.position.copy(rotor.position); drone.add(blur);
      const guard = new THREE.Mesh(guardGeo, carbonMat);
      guard.rotation.x = Math.PI / 2; guard.position.set(0.64 * sx, 0.17, 0.64 * sz); drone.add(guard);
      const led = new THREE.Mesh(ledGeo, sx > 0 ? ledGreen : ledRed);
      led.position.set(0.64 * sx, -0.02, 0.64 * sz); drone.add(led);
    }

    // Camera gimbal under the nose
    const gimbal = new THREE.Group();
    gimbal.position.set(0.34, -0.22, 0);
    const gimbalBall = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), carbonMat);
    gimbal.add(gimbalBall);
    const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), shellMat);
    camBox.position.set(0.05, -0.06, 0); gimbal.add(camBox);
    const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.1, 16),
      new THREE.MeshStandardMaterial({ color: 0x0b1f2a, emissive: 0x22d3ee, emissiveIntensity: 1.8, roughness: 0.2 }));
    camLens.rotation.z = Math.PI / 2 - 0.9; camLens.position.set(0.14, -0.12, 0); gimbal.add(camLens);
    drone.add(gimbal);

    // Landing skids
    const skidGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8);
    const legGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8);
    for (const s of [-1, 1]) {
      const skid = new THREE.Mesh(skidGeo, carbonMat);
      skid.rotation.z = Math.PI / 2; skid.position.set(0, -0.48, 0.34 * s); drone.add(skid);
      for (const lx of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(legGeo, carbonMat);
        leg.position.set(lx, -0.3, 0.3 * s); leg.rotation.x = 0.28 * s; drone.add(leg);
      }
    }
    scene.add(drone);

    /* Scanning cone + ground footprint (scene space, follows drone) */
    const CONE_RADIUS = 1.55;
    const scanCone = new THREE.Mesh(
      new THREE.ConeGeometry(CONE_RADIUS, 1, 36, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee, transparent: true, opacity: 0.13, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    scene.add(scanCone);
    const scanBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 1, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc, transparent: true, opacity: 0.16, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    scene.add(scanBeam);
    const footprint = new THREE.Mesh(
      new THREE.CircleGeometry(CONE_RADIUS, 36),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.13, depthWrite: false })
    );
    footprint.rotation.x = -Math.PI / 2; scene.add(footprint);
    const footprintRing = new THREE.Mesh(
      new THREE.RingGeometry(CONE_RADIUS - 0.09, CONE_RADIUS, 40),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    footprintRing.rotation.x = -Math.PI / 2; scene.add(footprintRing);
    const cellHighlight = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 2.1),
      new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.16, depthWrite: false })
    );
    cellHighlight.rotation.x = -Math.PI / 2; scene.add(cellHighlight);
    const sweepBar = new THREE.Mesh(
      new THREE.BoxGeometry(CONE_RADIUS * 2, 0.015, 0.07),
      new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.75, depthWrite: false })
    );
    scene.add(sweepBar);

    /* Drone tour: closed lawnmower over every row, altitude varies */
    const dronePath = [];
    for (let r = 0; r < ROWS; r++) {
      const z = (r - (ROWS - 1) / 2) * 2.1;
      const alt = 4.5 + (r % 3) * 0.45;
      if (r % 2 === 0) dronePath.push(new THREE.Vector3(-7.5, alt, z), new THREE.Vector3(0, alt + 0.35, z), new THREE.Vector3(7.5, alt, z));
      else dronePath.push(new THREE.Vector3(7.5, alt, z), new THREE.Vector3(0, alt + 0.35, z), new THREE.Vector3(-7.5, alt, z));
    }
    const droneCurve = new THREE.CatmullRomCurve3(dronePath, true, "catmullrom", 0.12);
    const droneLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(droneCurve.getPoints(260)),
      new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.28 })
    );
    scene.add(droneLine);

    /* ---------- interaction: drag orbit + keys 1/2/3 ---------- */
    let orbitYaw = 0, orbitPitch = 0;
    let dragging = false, lastPX = 0, lastPY = 0;
    const el = renderer.domElement;
    const onPointerDown = (e) => {
      dragging = true; lastPX = e.clientX; lastPY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onPointerMove = (e) => {
      if (!dragging) return;
      orbitYaw -= (e.clientX - lastPX) * 0.005;
      orbitPitch = clamp(orbitPitch + (e.clientY - lastPY) * 0.004, -0.55, 0.9);
      lastPX = e.clientX; lastPY = e.clientY;
    };
    const onPointerUp = () => { dragging = false; el.style.cursor = "grab"; };
    const onDblClick = () => { orbitYaw = 0; orbitPitch = 0; };
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("dblclick", onDblClick);

    let sceneVisible = true;
    const onKey = (e) => {
      if (!sceneVisible || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      const found = VIEWS.find((v) => v.key === e.key);
      if (found) setView(found.id);
    };
    window.addEventListener("keydown", onKey);

    /* ---------- simulation state ---------- */
    const clock = new THREE.Clock();
    let raf = null, running = false, simTime = 0, hudTimer = 0;
    let roverU = 0, droneU = 0.02;
    let droneYaw = 0, prevDroneYaw = 0, bank = 0;
    let battery = 100, phase = "tour", phaseT = 0;
    let phaseFrom = new THREE.Vector3(), phaseYawFrom = 0;
    let rotorSpeed = 1, scanFade = 1, speedSmooth = 0;
    const dronePos = droneCurve.getPointAt(droneU);
    const prevDronePos = dronePos.clone();
    const roverPos = new THREE.Vector3(), roverTan = new THREE.Vector3(1, 0, 0);
    const droneTan = new THREE.Vector3(1, 0, 0);
    const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
    const camTarget = new THREE.Vector3(0, 1, 0);
    let status = "Aerial scan tour";

    const cellOf = (x, z) => {
      const col = clamp(Math.round(x / 1.55 + (COLS - 1) / 2), 0, COLS - 1);
      const row = clamp(Math.round(z / 2.1 + (ROWS - 1) / 2), 0, ROWS - 1);
      return row * COLS + col;
    };

    /* Place camera at the default view immediately (no swoop-in) */
    drone.position.copy(dronePos);
    if (viewRef.current === "top") {
      camera.position.set(0, 18.5, 6.5); camTarget.set(0, 0, 0);
    } else {
      camera.position.set(dronePos.x - 7.5, dronePos.y + 3.1, dronePos.z + 2.5);
      camTarget.set(dronePos.x + 2, 1.2, dronePos.z);
    }
    camera.lookAt(camTarget);

    const startPhase = (next) => {
      phase = next; phaseT = 0;
      phaseFrom.copy(drone.position); phaseYawFrom = droneYaw;
    };

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (dt <= 0) return;
      simTime += dt;
      const t = simTime;

      /* --- rover --- */
      roverU = (roverU + dt * 0.02 * speedFactor) % 1;
      roverCurve.getPointAt(roverU, roverPos);
      roverCurve.getTangentAt(roverU, roverTan);
      rover.position.set(roverPos.x, Math.sin(t * 9) * 0.012, roverPos.z);
      rover.rotation.y = Math.atan2(-roverTan.z, roverTan.x);
      wheels.forEach((w) => { w.rotation.y += dt * 5.5 * speedFactor; });
      head.rotation.y = Math.sin(t * 1.6) * 0.55;
      roverCone.material.opacity = 0.11 + Math.sin(t * 5) * 0.06;
      beacon.material.emissiveIntensity = 1.4 + Math.sin(t * 6) * 1.2;
      glow.position.set(roverPos.x, 1.8, roverPos.z);
      scanAt(roverPos.x, roverPos.z, 2.1, "rover");

      /* --- drone flight state machine --- */
      phaseT += dt;
      let targetYaw = droneYaw, scanning = false;
      if (phase === "tour") {
        status = "Aerial scan tour";
        droneU = (droneU + dt * 0.0165 * speedFactor) % 1;
        droneCurve.getPointAt(droneU, dronePos);
        droneCurve.getTangentAt(droneU, droneTan);
        dronePos.y += Math.sin(t * 2.2) * (reduced ? 0.02 : 0.07); // hover bob
        targetYaw = Math.atan2(-droneTan.z, droneTan.x);
        scanning = true;
        battery -= dt * 0.85 * speedFactor;
        if (battery <= 22) startPhase("return");
      } else if (phase === "return") {
        status = "Battery low — returning to base";
        const dur = 3.4, k = smooth(clamp(phaseT / dur, 0, 1));
        tmpA.set(PAD.x, 3.4, PAD.z);
        dronePos.lerpVectors(phaseFrom, tmpA, k);
        dronePos.y += Math.sin(k * Math.PI) * 0.8;
        targetYaw = Math.atan2(-(PAD.z - phaseFrom.z), PAD.x - phaseFrom.x);
        battery -= dt * 0.5;
        if (phaseT >= dur) startPhase("land");
      } else if (phase === "land") {
        status = "Landing on charging pad";
        const dur = 1.8, k = smooth(clamp(phaseT / dur, 0, 1));
        dronePos.set(PAD.x, THREE.MathUtils.lerp(phaseFrom.y, 0.52, k), PAD.z);
        targetYaw = Math.PI / 2;
        battery -= dt * 0.3;
        if (phaseT >= dur) startPhase("charge");
      } else if (phase === "charge") {
        status = "Charging on pad (simulated)";
        dronePos.set(PAD.x, 0.52, PAD.z);
        targetYaw = Math.PI / 2;
        battery = Math.min(100, battery + dt * 7);
        if (battery >= 100) startPhase("takeoff");
      } else if (phase === "takeoff") {
        status = "Taking off — resuming tour";
        const dur = 1.8, k = smooth(clamp(phaseT / dur, 0, 1));
        dronePos.set(PAD.x, THREE.MathUtils.lerp(0.52, 3.6, k), PAD.z);
        targetYaw = Math.PI / 2;
        battery -= dt * 0.6;
        if (phaseT >= dur) startPhase("resume");
      } else if (phase === "resume") {
        status = "Rejoining scan tour";
        const dur = 2.6, k = smooth(clamp(phaseT / dur, 0, 1));
        droneCurve.getPointAt(droneU, tmpA);
        dronePos.lerpVectors(phaseFrom, tmpA, k);
        droneCurve.getTangentAt(droneU, droneTan);
        targetYaw = Math.atan2(-droneTan.z, droneTan.x);
        battery -= dt * 0.7;
        if (phaseT >= dur) startPhase("tour");
      }
      battery = clamp(battery, 0, 100);

      /* yaw + banking from turn rate, forward pitch from speed */
      prevDroneYaw = droneYaw;
      droneYaw = lerpAngle(droneYaw, targetYaw, 1 - Math.exp(-dt * 2.6));
      let yawRate = dt > 0 ? (droneYaw - prevDroneYaw) / dt : 0;
      if (yawRate > Math.PI / dt) yawRate -= (Math.PI * 2) / dt;
      if (yawRate < -Math.PI / dt) yawRate += (Math.PI * 2) / dt;
      const targetBank = phase === "tour" || phase === "return" || phase === "resume"
        ? clamp(yawRate * 0.55, -0.55, 0.55) : 0;
      bank += (targetBank - bank) * (1 - Math.exp(-dt * 3.5));

      const instSpeed = dt > 0 ? dronePos.distanceTo(prevDronePos) / dt : 0;
      speedSmooth += (instSpeed - speedSmooth) * (1 - Math.exp(-dt * 4));
      prevDronePos.copy(dronePos);

      drone.position.copy(dronePos);
      drone.rotation.y = droneYaw;
      drone.rotation.x = bank;
      drone.rotation.z = phase === "charge" || phase === "land"
        ? 0
        : -clamp(speedSmooth * 0.045, 0, 0.16); // nose-down cruise pitch

      /* rotors, LEDs, gimbal */
      const rotorTarget = phase === "charge" ? 0.06 : 1;
      rotorSpeed += (rotorTarget - rotorSpeed) * (1 - Math.exp(-dt * 1.8));
      rotors.forEach((r) => { r.group.rotation.y += dt * 55 * rotorSpeed * r.dir * (reduced ? 0.5 : 1); });
      const blink = Math.sin(t * 7) > 0.55 ? 3.2 : 0.25;
      strobeMat.emissiveIntensity = blink;
      ledGreen.emissiveIntensity = phase === "charge" ? 0.6 + Math.sin(t * 4) * 0.5 : 2.2;
      ledRed.emissiveIntensity = battery <= 25 && phase !== "charge" ? blink : 2.2;
      gimbal.rotation.z = -0.25 + Math.sin(t * 0.9) * 0.14;
      gimbal.rotation.y = Math.sin(t * 0.6) * 0.3;
      droneGlow.position.set(dronePos.x, dronePos.y - 0.4, dronePos.z);
      padRing.material.opacity = phase === "charge" ? 0.45 + Math.sin(t * 5) * 0.35 : 0.7;

      /* scanning cone + footprint */
      scanFade += ((scanning ? 1 : 0) - scanFade) * (1 - Math.exp(-dt * 3));
      const alt = Math.max(dronePos.y - 0.3, 0.1);
      const pulse = reduced ? 1 : 0.85 + Math.sin(t * 5) * 0.15;
      for (const coneMesh of [scanCone, scanBeam]) {
        coneMesh.visible = scanFade > 0.02;
        coneMesh.position.set(dronePos.x, alt / 2 + 0.05, dronePos.z);
        coneMesh.scale.set(1, alt, 1);
      }
      scanCone.material.opacity = 0.13 * scanFade * pulse;
      scanBeam.material.opacity = 0.16 * scanFade * pulse;
      footprint.visible = footprintRing.visible = cellHighlight.visible = sweepBar.visible = scanFade > 0.02;
      footprint.position.set(dronePos.x, 0.24, dronePos.z);
      footprint.material.opacity = 0.13 * scanFade;
      footprintRing.position.set(dronePos.x, 0.25, dronePos.z);
      footprintRing.material.opacity = 0.85 * scanFade * pulse;
      const cell = cellOf(dronePos.x, dronePos.z);
      const cellCol = cell % COLS, cellRow = Math.floor(cell / COLS);
      cellHighlight.position.set((cellCol - (COLS - 1) / 2) * 1.55, 0.235, (cellRow - (ROWS - 1) / 2) * 2.1);
      cellHighlight.material.opacity = 0.16 * scanFade;
      sweepBar.position.set(dronePos.x, 0.26, dronePos.z);
      sweepBar.rotation.y = t * (reduced ? 0.6 : 2.4);
      sweepBar.material.opacity = 0.75 * scanFade;
      if (scanning) scanAt(dronePos.x, dronePos.z, CONE_RADIUS + 0.25, "drone");

      /* plants sway + flagged markers pulse */
      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        dummy.position.set(
          b.x + Math.sin(t * 1.3 + b.phase) * 0.03,
          b.y + (flaggedCells.has(b.plant) ? Math.abs(Math.sin(t * 3 + b.phase)) * 0.05 : 0),
          b.z
        );
        dummy.rotation.set(0, b.phase, Math.sin(t * 1.1 + b.phase) * 0.05);
        dummy.scale.setScalar(b.s);
        dummy.updateMatrix();
        blobMesh.setMatrixAt(i, dummy.matrix);
      }
      blobMesh.instanceMatrix.needsUpdate = true;
      for (const idx of flaggedCells) {
        const m = markers[idx];
        const s = 1 + Math.sin(t * 4 + m.phase) * (reduced ? 0.05 : 0.22);
        m.ring.scale.setScalar(s);
        m.gem.rotation.y = t * 2.2 + m.phase;
        m.gem.position.y = 2.25 + Math.sin(t * 3 + m.phase) * 0.09;
      }

      /* --- camera: ease toward the active view (smooth transitions) --- */
      const v = viewRef.current;
      if (v === "rover") {
        tmpA.set(roverPos.x - roverTan.x * 5.4, 2.7, roverPos.z - roverTan.z * 5.4);
        tmpB.set(roverPos.x + roverTan.x * 3.2, 0.9, roverPos.z + roverTan.z * 3.2);
      } else if (v === "drone") {
        const back = 7.6, ang = droneYaw + orbitYaw;
        tmpA.set(
          dronePos.x - Math.cos(ang) * back,
          dronePos.y + 3.1 + orbitPitch * 4,
          dronePos.z + Math.sin(ang) * back
        );
        tmpB.set(dronePos.x + Math.cos(droneYaw) * 1.6, 1.1, dronePos.z - Math.sin(droneYaw) * 1.6);
      } else {
        const dist = 6.5 + orbitPitch * 3;
        tmpA.set(Math.sin(orbitYaw) * dist, 18.5, Math.cos(orbitYaw) * dist);
        tmpB.set(0, 0, 0);
      }
      const camK = 1 - Math.exp(-dt * (reduced ? 1.1 : 2.3));
      const tgtK = 1 - Math.exp(-dt * (reduced ? 1.4 : 3.2));
      camera.position.lerp(tmpA, camK);
      camTarget.lerp(tmpB, tgtK);
      camera.lookAt(camTarget);

      /* --- HUD (throttled) --- */
      hudTimer += dt;
      if (hudTimer > 0.25) {
        hudTimer = 0;
        setHud({
          scanned: scannedCells.size,
          flagged: flaggedCells.size,
          roverCell: cellOf(roverPos.x, roverPos.z),
          droneCell: cellOf(dronePos.x, dronePos.z),
          flaggedCells: [...flaggedCells],
          altitude: dronePos.y,
          speed: speedSmooth,
          battery: Math.round(battery),
          status,
          lastFlagBy,
        });
      }
      renderer.render(scene, camera);
    };

    const start = () => {
      if (running) return;
      running = true;
      clock.getDelta(); // swallow the paused gap so nothing jumps
      raf = requestAnimationFrame(animate);
    };
    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    };
    const updateRunning = () => {
      if (sceneVisible && !document.hidden) start(); else stop();
    };
    const io = new IntersectionObserver(
      (entries) => { sceneVisible = entries[0].isIntersecting; updateRunning(); },
      { threshold: 0.04 }
    );
    io.observe(mount);
    const onVisibility = () => updateRunning();
    document.addEventListener("visibilitychange", onVisibility);
    start();

    const ro = new ResizeObserver(() => {
      const w = mount.clientWidth;
      if (!w) return;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    });
    ro.observe(mount);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("dblclick", onDblClick);
      scene.traverse((obj) => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((m) => m.dispose?.());
      });
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
  }, [height]);

  const batteryLow = hud.battery <= 25;

  return (
    <div className="scene-card">
      <div className="scene-hud">
        <span className="chip">🚁🤖 Drone + rover · <b>simulation</b></span>
        <span className="chip warn">Flagged plants <b>{hud.flagged}/{INFECTED.size}</b></span>
        {hud.lastFlagBy && (
          <span className="chip">Last found by <b>{hud.lastFlagBy === "drone" ? "🚁 drone" : "🤖 rover"}</b></span>
        )}
      </div>

      <div className="scene-telemetry" aria-label="Drone telemetry (simulation)">
        <div className="telemetry-title">🚁 Drone telemetry · Simulation</div>
        <div className="telemetry-grid">
          <span>View</span><b>{VIEW_NAMES[view]}</b>
          <span>Altitude</span><b>{hud.altitude.toFixed(1)} m</b>
          <span>Speed</span><b>{hud.speed.toFixed(1)} m/s</b>
          <span>Plants scanned</span><b>{hud.scanned}/{COLS * ROWS}</b>
          <span>Infected found</span><b>{hud.flagged}/{INFECTED.size}</b>
          <span>Status</span><b>{hud.status}</b>
        </div>
        <div className="telemetry-battery">
          <span>Battery {hud.battery}%{batteryLow ? " · low" : ""}</span>
          <div className="battery-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={hud.battery} aria-label="Simulated drone battery">
            <i className={batteryLow ? "low" : ""} style={{ width: `${hud.battery}%` }} />
          </div>
          <small>Simulated drain · auto return-to-base at 22%, recharges on pad</small>
        </div>
      </div>

      <div ref={mountRef} style={{ height }} />

      <div className="scene-foot">
        <div className="scene-controls">
          <div className="view-switcher" role="group" aria-label="Camera view">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={view === v.id ? "on" : ""}
                aria-pressed={view === v.id}
                onClick={() => setView(v.id)}
              >
                {v.label} <kbd>{v.key}</kbd>
              </button>
            ))}
          </div>
          <span className="scene-hint">Drag scene to orbit (drone/top) · double-click resets · keys 1/2/3 switch view</span>
        </div>
        <div className="minimap-wrap">
          <span className="chip">Live infection map · simulation</span>
          <div className="minimap" aria-label="Greenhouse infection map">
            {Array.from({ length: COLS * ROWS }, (_, i) => (
              <i
                key={i}
                className={
                  i === hud.roverCell ? "rover"
                  : i === hud.droneCell ? "drone"
                  : hud.flaggedCells.includes(i) ? "hit" : ""
                }
              />
            ))}
          </div>
          <span className="minimap-legend">
            <i className="rover" /> rover <i className="drone" /> drone <i className="hit" /> flagged
          </span>
        </div>
      </div>
    </div>
  );
}
