// A rainy-night toon diorama of a 40-floor office tower going up in the middle of a
// business district. Scale: 1 unit is about 2 m (street lamp 10 m, car 4.4 m, one floor 3.4 m).
// The tower grows with progress p in [0,1] over the planned window. Past 1 the
// overtime finishes the block: the cranes and hoarding go, the forecourt is
// laid, then the rest of the site is handed over one area at a time as parks,
// and last the lighting comes on across the district. As each place is finished,
// people come out to use it. Four seasons cycle over the whole scene. This file
// holds the tower, the parks and the people; scene/district.js holds the city
// around it, scene/works.js the building site, scene/dining.js the restaurants.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildDistrict, EDGE } from "./district.js";
import { buildWorks } from "./works.js";
import { buildDining } from "./dining.js";

export function startTower({ canvas, notice, small = false, still = false, season = 0, onReady }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1a2238, 140, 360);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 1400);

  const canvasTex = (w, h, paint) => { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const repeatTex = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  scene.background = canvasTex(4, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#0a0f1e"); gr.addColorStop(0.5, "#17203a"); gr.addColorStop(0.78, "#2a3354"); gr.addColorStop(1, "#3a3a5a"); g.fillStyle = gr; g.fillRect(0, 0, 4, 512); });

  // ---------- toon helpers (same recipe as the production scene) ----------
  const gradientMap = (() => { const d = new Uint8Array([108, 108, 108, 255, 158, 158, 158, 255, 210, 210, 210, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap, ...o });
  const noOutline = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
  const fine = (m, k = 0.45) => { m.userData.outlineParameters = { thickness: 0.0032 * k }; return m; };
  const glow = (color, o = {}) => noOutline(new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o }));
  const rnd = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  function add(mesh, parent, x = 0, y = 0, z = 0) { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; (parent || scene).add(mesh); return mesh; }
  const box = (w, h, d, m, x, y, z, p, r = 0) => add(new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) / 2 - 0.001)) : new THREE.BoxGeometry(w, h, d), m), p, x, y, z);
  const cyl = (rt, rb, h, m, p, seg = 16) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m), p);
  const slab = (x0, x1, z0, z1, y, h, m, p) => box(x1 - x0, h, z1 - z0, m, (x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, p);
  // a slab whose texture keeps its real-world size (tex covers `unit` world units)
  const tslab = (x0, x1, z0, z1, y, h, tex, unit, o = {}, p) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / unit, (z1 - z0) / unit); return slab(x0, x1, z0, z1, y, h, toon(0xffffff, { map: t, ...o }), p); };
  const _up = new THREE.Vector3(0, 1, 0);
  const mark = () => scene.children.length;
  const collect = (from, g) => { scene.children.slice(from).forEach((o) => g.add(o)); scene.add(g); return g; };
  const hoardG = new THREE.Group(), officeG = new THREE.Group(), yardG = new THREE.Group();
  function barGeo(a, b, t) {
    const d = new THREE.Vector3().subVectors(b, a), g = new THREE.BoxGeometry(t, d.length(), t);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, d.clone().normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const JP = "'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif";
  const YELLOW = toon(0xf2b01e), YELLOW_F = fine(toon(0xf2b01e), 0.55), STEEL = toon(0x8a93a0), DARK = toon(0x2e333d), WHITE = toon(0xf2eee6);
  const haloTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  function halo(pos, color, size, parent) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8 })); s.position.copy(pos); s.scale.setScalar(size); (parent || scene).add(s); return s; }
  const blinkers = []; // red aviation lights: { m, h }
  function aviationLight(pos, parent, size = 2.2) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), glow(0xff2a1a)); m.position.copy(pos); (parent || scene).add(m); const h = halo(pos, 0xff3a2a, size, parent); blinkers.push({ m, h }); return m; }
  const ease = (x) => x * x * (3 - 2 * x);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const signTex = (text, w, h, bg, fg, font) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 2); });

  // ---------- the block: 56 x 56, two four-lane roads meeting at the front right ----------
  const S = 56, H = S / 2;
  const strataT = repeatTex(canvasTex(64, 512, (g, w, h) => { const bands = [["#5b6070", 0.04], ["#8a6a47", 0.26], ["#735537", 0.24], ["#5d432c", 0.26], ["#4a3423", 0.2]]; let y = 0; for (const [c, f] of bands) { g.fillStyle = c; g.fillRect(0, y, w, f * h + 1); y += f * h; } const r = rnd(4); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(20,12,6,${0.2 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, 20 + r() * (h - 20), 0.6 + r() * 2.2, 0, 7); g.fill(); } }));
  const asphaltT = repeatTex(canvasTex(512, 512, (g, w) => { const r = rnd(31); g.fillStyle = "#2a2d34"; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = 30 + r() * 40; g.fillStyle = `rgba(${v},${v + 2},${v + 8},.5)`; g.fillRect(r() * w, r() * w, 1.5, 1.5); } for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(90,110,150,.12)"; g.beginPath(); g.ellipse(r() * w, r() * w, 30 + r() * 50, 12 + r() * 20, r() * 3, 0, 7); g.fill(); } }));
  const walkT = repeatTex(canvasTex(256, 256, (g, w) => { const r = rnd(17); g.fillStyle = "#6f6a62"; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = -1; x < 8; x++) { const v = 118 + r() * 22; g.fillStyle = `rgb(${v + 10},${v + 4},${v - 6})`; g.fillRect(x * 32 + 1 + (y % 2) * 16, y * 64 + 1, 30, 62); } }));
  const lawnT = repeatTex(canvasTex(256, 256, (g, w) => { const r = rnd(23); g.fillStyle = "#3d5a3a"; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(96,134,84,.32)" : "rgba(28,46,30,.32)"; g.fillRect(r() * w, r() * w, 2, 3); } }));
  const gravelT = repeatTex(canvasTex(256, 256, (g, w) => { const r = rnd(7); g.fillStyle = "#5e554b"; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const v = 70 + r() * 70; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.beginPath(); g.arc(r() * w, r() * w, 0.6 + r() * 1.6, 0, 7); g.fill(); } }));
  // roads: front z 14..22 runs the full width, right x 14..22 the full depth
  tslab(-H, H, 14, 22, -0.05, 0.05, asphaltT, 10); tslab(14, 22, -H, 14, -0.05, 0.05, asphaltT, 10); tslab(14, 22, 22, H, -0.05, 0.05, asphaltT, 10);
  // granite pavements round the site and along the far kerbs; beyond them the street works
  for (const [x0, x1, z0, z1] of [[-H, 14, 11, 14], [11, 14, -H, 11], [-H, 14, 22, 23.2], [22, 23.2, -H, 14], [22, 23.2, 22, H], [23.2, H, 22, 23.2]]) tslab(x0, x1, z0, z1, 0, 0.16, walkT, 4);
  const kerb = toon(0xb4b6bc);
  for (const [x0, x1, z0, z1] of [[-H, 14, 13.94, 14.06], [22, H, 13.94, 14.06], [-H, 14, 21.94, 22.06], [22, H, 21.94, 22.06], [13.94, 14.06, -H, 14], [21.94, 22.06, -H, 14], [13.94, 14.06, 22, H], [21.94, 22.06, 22, H]]) slab(x0, x1, z0, z1, 0, 0.19, kerb);
  const paint = toon(0xe8e8e0), yel = toon(0xe8b54a);
  for (const [a, b] of [[-H, 13.4], [22.6, H]]) {
    for (const d of [-0.16, 0.16]) { box(b - a, 0.012, 0.12, yel, (a + b) / 2, 0.006, 18 + d); box(0.12, 0.012, b - a, yel, 18 + d, 0.006, (a + b) / 2); }
    for (const l of [16, 20]) for (let s = a + 0.6; s < b - 1.6; s += 3.2) { box(1.6, 0.012, 0.12, paint, s + 0.8, 0.006, l); box(0.12, 0.012, 1.6, paint, l, 0.006, s + 0.8); }
  }
  for (let i = 0; i < 11; i++) { const s = 14.35 + i * 0.7; box(2.6, 0.014, 0.4, paint, 12.5, 0.007, s); box(2.6, 0.014, 0.4, paint, 23.5, 0.007, s); box(0.4, 0.014, 2.6, paint, s, 0.007, 12.5); box(0.4, 0.014, 2.6, paint, s, 0.007, 23.5); }
  box(0.3, 0.012, 4, paint, 10.8, 0.006, 16); box(0.3, 0.012, 4, paint, 25.2, 0.006, 20); box(4, 0.012, 0.3, paint, 20, 0.006, 10.8); box(4, 0.012, 0.3, paint, 16, 0.006, 25.2);
  // the site: gravel x -14..11, z -16..11
  const gravelSlab = tslab(-14, 11, -16, 11, 0, 0.12, gravelT, 6);
  let m0 = mark();
  for (let i = 0; i < 5; i++) box(1.6, 0.04, 1.5, toon(0x4a4f58), -2, 0.14, 10.2 - i * 1.55, null, 0.02);
  collect(m0, yardG);

  // ---------- hoarding on all four sides, gate on the front ----------
  const panelM = toon(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#eeece6"; g.fillRect(0, 0, w, h); g.fillStyle = "#2b3a55"; g.fillRect(0, 12, w, 7); g.fillStyle = "#c9bfa6"; g.fillRect(0, 24, w, 2); g.fillStyle = "#d9d6ce"; g.fillRect(0, h * 0.88, w, h * 0.12); g.strokeStyle = "rgba(0,0,0,.05)"; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }) });
  const lamps = [];
  function hoarding(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2)), ang = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
      box(len / n - 0.03, 1.6, 0.07, panelM, x, 0.92, z, null, 0.012).rotation.y = -ang;
    }
  }
  m0 = mark();
  hoarding(-14, 11, -4, 11); hoarding(0, 11, 11, 11); hoarding(11, 11, 11, -16); // the rest of the block: scene/works.js
  for (const x of [-4, 0]) box(0.18, 2.6, 0.18, toon(0x3a3f4a), x, 1.42, 11);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.6), glow(0xffffff, { map: signTex("工事車両出入口", 512, 76, "#2b3a55", "#fff", `900 46px ${JP}`) })); s.position.set(-2, 2.5, 11.08); scene.add(s); }
  collect(m0, hoardG);
  // notice board at the street corner, facing the crossing; the text comes from the page (window.MAINTENANCE.notice)
  const noticeTex = canvasTex(1024, 1376, (g, w, h) => {
    // a Japanese site notice with a clear type hierarchy:
    // title 84 > subject 56 > body 52 > end time 50 > client / site 38
    const M = 64, fit = (text, px, weight) => { let size = px; do { g.font = `${weight} ${size}px ${JP}`; size -= 2; } while (g.measureText(text).width > w - 2 * M && size > 18); };
    g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1f5f9a"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = "#1f5f9a"; g.fillRect(0, 0, w, 176);
    g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(notice.title, 84, 900); g.fillText(notice.title, w / 2, 92);
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillStyle = "#5a6270"; g.font = `700 34px ${JP}`; g.fillText("工事件名", M, 262);
    g.fillStyle = "#14202e"; fit(notice.subject, 56, 800); g.fillText(notice.subject, M, 336);
    g.fillStyle = "#d6d0bf"; g.fillRect(M, 376, w - 2 * M, 4);
    g.fillStyle = "#111823"; notice.lines.forEach((l, i) => { fit(l, 52, 600); g.fillText(l, M, 468 + i * 80); });
    let y = 468 + notice.lines.length * 80 + 34;
    if (notice.eta) { g.fillStyle = "#fff1ee"; g.fillRect(M - 16, y - 58, w - 2 * M + 32, 84); g.fillStyle = "#c0392b"; fit(notice.eta, 50, 800); g.fillText(notice.eta, M, y); y += 96; }
    g.fillStyle = "#4a5260"; fit(notice.owner, 38, 600); g.fillText(notice.owner, M, Math.min(y, h - 200));
    g.fillStyle = "#f2c21e"; g.fillRect(0, h - 170, w, 56);
    for (let x = -60; x < w; x += 84) { g.fillStyle = "#1a1a1a"; g.beginPath(); g.moveTo(x, h - 114); g.lineTo(x + 42, h - 170); g.lineTo(x + 84, h - 170); g.lineTo(x + 42, h - 114); g.fill(); }
    g.fillStyle = "#3a4250"; g.textAlign = "center"; fit(notice.site, 38, 700); g.fillText(notice.site, w / 2, h - 50);
  });
  noticeTex.anisotropy = 16;
  const noticeMat = noOutline(new THREE.MeshBasicMaterial({ map: noticeTex, color: 0xe6e2da }));
  {
    const grp = new THREE.Group(); grp.position.set(12.5, 0.16, 12.5); grp.rotation.y = Math.PI / 4; grp.scale.setScalar(1.25); scene.add(grp);
    box(1.5, 1.9, 0.08, toon(0x2e333d), 0, 1.25, -0.03, grp, 0.03);
    box(1.58, 0.045, 0.11, STEEL, 0, 2.22, 0.025, grp, 0.018);
    box(1.58, 0.045, 0.11, STEEL, 0, 0.28, 0.025, grp, 0.018);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.83), noticeMat); face.position.set(0, 1.25, 0.02); grp.add(face);
    box(1.6, 0.08, 0.2, toon(0x2e333d), 0, 2.24, 0.04, grp);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.05), glow(0xfff4dc)); bar.position.set(0, 2.19, 0.14); grp.add(bar);
    for (const x of [-0.6, 0.6]) box(0.06, 0.4, 0.06, toon(0x3a3f4a), x, 0.2, 0, grp);
    halo(V(13.3, 2.9, 13.3), 0xfff0d8, 2.4);
  }

  // ---------- site office: three storeys of site cabins, front left ----------
  m0 = mark();
  {
    // stacked steel cabins with an open gallery and stairs on the outside, and the safety banner
    const wallM = toon(0xc3cad2), band = toon(0x2f6fb0), winLit = glow(0xc9d8e6), winDim = glow(0x4c5a70), rail = fine(toon(0xe0b03a), 0.4);
    for (let k = 0; k < 3; k++) {
      const y = 0.12 + k * 1.36;
      for (let c = 0; c < 3; c++) box(2.22, 1.3, 2.6, wallM, -12.28 + c * 2.28, y + 0.65, 7.3, null, 0.03);
      box(6.84, 0.16, 2.66, band, -10, y + 1.2, 7.3);
      for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.42), (i * 2 + k) % 5 ? winLit : winDim); w.position.set(-12.84 + i * 1.14, y + 0.76, 8.64); scene.add(w); }
      if (k) { box(7.6, 0.07, 0.95, STEEL, -9.7, y - 0.02, 9.1); for (const h of [0.32, 0.62]) box(7.6, 0.04, 0.04, rail, -9.7, y + h, 9.55); for (let i = 0; i < 6; i++) box(0.04, 0.62, 0.04, rail, -13.45 + i * 1.5, y + 0.31, 9.55); }
      if (k < 2) add(new THREE.Mesh(barGeo(V(k ? -6.2 : -8.4, y, 9.85), V(k ? -8.4 : -6.2, y + 1.36, 9.85), 0.16), STEEL)); // stairs, flight by flight
    }
    for (const x of [-13.45, -10.6, -7.7, -5.95]) box(0.09, 2.9, 0.09, STEEL, x, 1.5, 9.55);
    box(7.0, 0.12, 2.8, toon(0x5d6672), -10, 4.24, 7.3, null, 0.02);
    for (const x of [-12.4, -11.2, -8.2]) box(0.8, 0.45, 0.6, toon(0x9aa0a6), x, 4.52, 6.8, null, 0.03);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.62), glow(0xffffff, { map: signTex("安全第一　作業所", 640, 86, "#e9ece9", "#1f7a4a", `900 54px ${JP}`), color: 0xc8c8c8 })); sign.position.set(-10, 4.72, 8.5); scene.add(sign); box(4.7, 0.7, 0.05, DARK, -10, 4.72, 8.46);
    const work = new THREE.PointLight(0xdfe8ff, 9, 9, 1.5); work.position.set(-10, 3.0, 11.4); scene.add(work);
  }
  { // a cat asleep on the office step, out of the rain
    const cat = new THREE.Group(); cat.position.set(-6.2, 0.2, 9.4); cat.rotation.y = 0.4; cat.scale.setScalar(1.4); scene.add(cat);
    box(0.9, 0.05, 0.45, toon(0x8a8f98), 0, -0.04, 0, cat);
    const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), toon(0xf2a24a)), cat, 0, 0.1, 0); body.scale.set(1.4, 0.75, 1);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), toon(0xf2a24a)), cat, 0.2, 0.1, 0.05);
    for (const z of [0.0, 0.1]) add(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 4), toon(0xf2a24a)), cat, 0.22, 0.19, z);
    const tail = add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12, Math.PI), toon(0xd8863a)), cat, -0.12, 0.05, 0.08); tail.rotation.x = Math.PI / 2;
  }
  collect(m0, officeG);
  m0 = mark();
  // materials yard front right: steel beams, rebar, mixer trucks, toilets
  const beamM = toon(0xa85a46);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) box(6.0, 0.3, 0.32, beamM, 6, 0.3 + k * 0.32, 3.4 + i * 0.5, null, 0.02);
  for (let i = 0; i < 6; i++) { const r = cyl(0.06, 0.06, 5.0, toon(0x6a4a3a), null, 6); r.rotation.z = Math.PI / 2; r.position.set(6, 0.2, 6.0 + i * 0.13); }
  function mixer(x, z, ry) {
    const t = new THREE.Group(); t.position.set(x, 0.12, z); t.rotation.y = ry; scene.add(t);
    box(1.15, 0.95, 1.0, toon(0x2f6fb0), 0, 0.75, 1.55, t, 0.06); box(1.2, 0.32, 3.8, DARK, 0, 0.38, 0, t, 0.04);
    const drum = cyl(0.6, 0.42, 2.0, toon(0xe8e2d4), t, 18); drum.rotation.x = Math.PI / 2 - 0.25; drum.position.set(0, 1.12, -0.4);
    for (const zz of [-1.2, -0.4, 1.5]) for (const xx of [-0.58, 0.58]) { const w = cyl(0.3, 0.3, 0.22, toon(0x1a1b1f), t, 14); w.rotation.z = Math.PI / 2; w.position.set(xx, 0.3, zz); }
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), glow(0xfff2d0)); hl.position.set(0, 0.62, 2.06); t.add(hl);
  }
  mixer(-2, 6.6, 0); mixer(8.2, 7.6, -0.6);
  for (const x of [9.2, 9.9]) { box(0.55, 1.15, 0.55, toon(0x3a7ac0), x, 0.72, 10.0, null, 0.05); }
  collect(m0, yardG);

  // ---------- the tower: a Marunouchi-style office tower, 40 floors of 3.4 m ----------
  // a double-height lobby behind tall clear glass on a dark granite plinth, then a
  // unitized glass curtain wall from floor 1 to the top: blue-grey vision glass, dark
  // spandrel glass over each slab, slim aluminium mullions and champagne fins, one
  // continuous sky reflection over the whole shaft, and a softly glowing glass lantern.
  const FLOORS = 40, FH = 1.7, G = 2.6, PODIUM = 7, LANTERN_H = 3.4;
  const BX0 = -10, BX1 = 6, BZ0 = -13, BZ1 = 0, BW = BX1 - BX0, BD = BZ1 - BZ0, BCX = (BX0 + BX1) / 2, BCZ = (BZ0 + BZ1) / 2;
  const PX0 = BX0, PX1 = BX1, PZ0 = BZ0, PZ1 = BZ1; // the base is flush with the tower: same plan top to bottom
  const bnd = (i) => (i < PODIUM ? { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1 } : { x0: BX0, x1: BX1, z0: BZ0, z1: BZ1 });
  const floorY = (i) => 0.14 + (i === 0 ? 0 : G + (i - 1) * FH);
  const floorH = (i) => (i === 0 ? G : FH);
  const TOP_Y = floorY(FLOORS), GLASS_Y = floorY(1), GLASS_H = TOP_Y - GLASS_Y;
  const concrete = toon(0xa7abb2), coreM = toon(0x8d949b), primer = fine(toon(0xa85a46), 0.7);
  const CHAMP = toon(0xcbbd9f), DARKSTONE = toon(0x3d3b39);
  slab(PX0 - 0.6, PX1 + 0.6, PZ0 - 0.6, PZ1 + 0.6, 0, 0.24, toon(0x7d8189));
  // facade textures: 16 bays of 1.6 units (3.2 m) per 1024 px; a curtain-wall unit is half a bay
  const BAYS = 16, TEX_W = BAYS * 1.6, VISION = 0.84; // vision glass over the top 84% of a floor, spandrel below
  const facadeTex = (seed, paint) => repeatTex(canvasTex(1024, 64, (g, w, h) => paint(g, w, h, rnd(seed), w / BAYS)));
  const glassT = facadeTex(1, (g, w, h, r, cw) => { // night glass: deep blue-grey, a little lighter where it catches the sky
    const gr = g.createLinearGradient(0, 0, 0, h * VISION); gr.addColorStop(0, "#3e5474"); gr.addColorStop(1, "#24334a"); g.fillStyle = gr; g.fillRect(0, 0, w, h * VISION);
    for (let i = 0; i < BAYS * 2; i++) { g.fillStyle = `rgba(${140 + r() * 40},${165 + r() * 35},${205 + r() * 30},${0.03 + r() * 0.06})`; g.fillRect(i * cw / 2, 0, cw / 2, h * VISION); } // panes catch the sky a little differently
    g.fillStyle = "#161e2b"; g.fillRect(0, h * VISION, w, h * (1 - VISION)); // spandrel glass over the slab
    g.fillStyle = "#7d8899"; g.fillRect(0, h * VISION - 1, w, 2); // transom
    for (let i = 0; i <= BAYS * 2; i++) { const x = (i * cw) / 2; g.fillStyle = i % 2 ? "rgba(120,132,150,.7)" : "#8b96a6"; g.fillRect(x - (i % 2 ? 0.5 : 1), 0, i % 2 ? 1 : 2, h); } // mullions
  });
  const lobbyT = facadeTex(3, (g, w, h, r, cw) => {
    g.fillStyle = "#2a2c30"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < BAYS; i++) {
      const gr = g.createLinearGradient(0, h * 0.04, 0, h * 0.96); gr.addColorStop(0, "#4a6283"); gr.addColorStop(1, "#26344a"); g.fillStyle = gr; g.fillRect(i * cw + 3, h * 0.04, cw - 6, h * 0.92);
      g.fillStyle = "#c9b98f"; g.fillRect(i * cw + cw / 2 - 1, h * 0.04, 2, h * 0.92); g.fillRect(i * cw + 3, h * 0.62, cw - 6, 1);
    }
  });
  const litTex = (seed, kind) => facadeTex(seed, (g, w, h, r, cw) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    if (kind === "lobby") {
      for (let i = 0; i < BAYS; i++) { g.fillStyle = r() < 0.85 ? "#ffe2b8" : "#ffd29a"; g.fillRect(i * cw + 4, h * 0.05, cw - 8, h * 0.9); g.fillStyle = "#000"; g.fillRect(i * cw + cw / 2 - 1, h * 0.05, 2, h * 0.9); }
      return;
    }
    // offices lit behind the glass in runs of bays, as whole departments work late;
    // the light falls from the ceiling, so each window is brightest at the top
    let on = r() < 0.55, warm = r() < 0.75;
    for (let i = 0; i < BAYS; i++) {
      if (r() < 0.28) { on = r() < 0.55; warm = r() < 0.75; }
      if (!on) continue;
      const gr = g.createLinearGradient(0, 0, 0, h * VISION);
      if (warm) { gr.addColorStop(0, "rgb(214,184,138)"); gr.addColorStop(0.25, "rgb(170,140,100)"); gr.addColorStop(1, "rgb(104,82,58)"); }
      else { gr.addColorStop(0, "rgb(176,190,212)"); gr.addColorStop(0.25, "rgb(132,144,164)"); gr.addColorStop(1, "rgb(78,86,102)"); }
      g.fillStyle = gr; g.fillRect(i * cw, 2, cw, h * VISION - 3);
      g.fillStyle = "#000"; for (const x of [i * cw, i * cw + cw / 2]) g.fillRect(x - 1, 0, 2, h);
    }
  });
  const glassMat = toon(0xffffff, { map: glassT }), lobbyMat = toon(0xffffff, { map: lobbyT });
  const litGlass = [1, 2, 3, 4, 5, 6].map((s) => litTex(s * 97, "glass")), litLobby = litTex(5, "lobby");
  function faceGeo(b, h, out, full) { // the four facade planes of one floor, merged, with bay-true UVs; `full` covers the slab too
    const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, gs = [], fh = full ? h : h - 0.22, y0 = full ? 0 : 0.2;
    for (const [len, x, z, ry] of [[w, cx, b.z1 + out, 0], [w, cx, b.z0 - out, Math.PI], [d, b.x1 + out, cz, Math.PI / 2], [d, b.x0 - out, cz, -Math.PI / 2]]) {
      const g = new THREE.PlaneGeometry(len, fh); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * (len / TEX_W));
      g.rotateY(ry); g.translate(x, fh / 2 + y0, z); gs.push(g);
    }
    return mergeGeometries(gs);
  }
  const floors = [];
  for (let i = 0; i < FLOORS; i++) {
    const b = bnd(i), y = floorY(i), h = floorH(i), w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    const grp = new THREE.Group(); grp.position.y = y; scene.add(grp);
    const deck = box(w + 0.3, 0.2, d + 0.3, concrete, cx, 0.1, cz, grp);
    const geos = [], na = i < PODIUM ? 5 : 4;
    for (let a = 0; a <= na; a++) for (let c = 0; c <= 3; c++) if (a === 0 || a === na || c === 0 || c === 3) { const x = b.x0 + (w * a) / na, z = b.z0 + (d * c) / 3; geos.push(barGeo(V(x, 0, z), V(x, h, z), 0.34)); }
    for (const [p, q] of [[V(b.x0, h - 0.14, b.z0), V(b.x1, h - 0.14, b.z0)], [V(b.x0, h - 0.14, b.z1), V(b.x1, h - 0.14, b.z1)], [V(b.x0, h - 0.14, b.z0), V(b.x0, h - 0.14, b.z1)], [V(b.x1, h - 0.14, b.z0), V(b.x1, h - 0.14, b.z1)]]) geos.push(barGeo(p, q, 0.28));
    const frame = add(new THREE.Mesh(mergeGeometries(geos), primer), grp);
    const cw = i > 0; // curtain wall from floor 1 up: the glass runs past the slab edge
    const glass = add(new THREE.Mesh(faceGeo(b, h, 0.18, cw), i === 0 ? lobbyMat : glassMat), grp);
    const litMat = noOutline(new THREE.MeshBasicMaterial({ map: i === 0 ? litLobby : litGlass[i % 6], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 }));
    const lit = new THREE.Mesh(faceGeo(b, h, 0.2, cw), litMat); grp.add(lit);
    let extra = null;
    if (i === 0) { extra = new THREE.Group(); grp.add(extra); box(w + 0.6, 0.22, d + 0.6, DARKSTONE, cx, 0.11, cz, extra, 0.02); } // dark granite plinth
    if (i === 1 || i === PODIUM) { // champagne bands: over the lobby, and a sky-lobby line at floor 7
      extra = new THREE.Group(); grp.add(extra);
      box(BW + 0.7, i === 1 ? 0.34 : 0.18, BD + 0.7, toon(i === 1 ? 0xd8cdb2 : 0xcfc4a8), BCX, 0.0, BCZ, extra, 0.02);
    }
    floors.push({ grp, deck, frame, glass, lit, litMat, extra });
  }
  const coreMesh = box(4.4, 1, 3.6, coreM, BCX + 1.4, 0.5, BCZ - 0.4, null, 0.03); // lift core leads the floors
  // slim champagne fins over the curtain wall: one mesh, scaled to the glazed height
  const fins = (() => {
    const g = [], fin = (x, z, wx, wz) => { const b = new THREE.BoxGeometry(wx, 1, wz); b.translate(x, 0.5, z); g.push(b); };
    for (const [z, s] of [[BZ1, 1], [BZ0, -1]]) for (let k = 1; k < 10; k++) fin(BX0 + (BW * k) / 10, z + s * 0.3, 0.07, 0.24);
    for (const [x, s] of [[BX1, 1], [BX0, -1]]) for (let k = 1; k < 8; k++) fin(x + s * 0.3, BZ0 + (BD * k) / 8, 0.24, 0.07);
    for (const [x, z] of [[BX0, BZ0], [BX1, BZ0], [BX0, BZ1], [BX1, BZ1]]) fin(x + Math.sign(x - BCX) * 0.16, z + Math.sign(z - BCZ) * 0.16, 0.36, 0.36);
    return add(new THREE.Mesh(mergeGeometries(g), fine(toon(0xd6ccb4), 0.25)), null, 0, GLASS_Y, 0);
  })();
  // the sky in the glass: one tall additive skin per face over the curtain wall, so the
  // reflection runs unbroken from floor to floor; it slides a little as the view turns
  const REFL_W = 26;
  const reflTex = repeatTex(canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(130,160,215,.62)"); gr.addColorStop(0.3, "rgba(90,118,170,.32)"); gr.addColorStop(0.75, "rgba(60,78,120,.14)"); gr.addColorStop(1, "rgba(40,52,84,.05)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rnd(5);
    for (let i = 0; i < 8; i++) {
      const x = r() * w, ww = 14 + r() * 70, a = 0.05 + r() * 0.09, k = h * 0.5;
      g.fillStyle = `rgba(195,218,255,${a})`;
      for (const dx of [-w, 0, w]) { g.beginPath(); g.moveTo(x + dx, 0); g.lineTo(x + dx + ww, 0); g.lineTo(x + dx + ww - k, h); g.lineTo(x + dx - k, h); g.fill(); }
    }
  }));
  const reflM = noOutline(new THREE.MeshBasicMaterial({ map: reflTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.55 }));
  const refl = (() => {
    const gs = [];
    [[BW, BCX, BZ1 + 0.22, 0], [BW, BCX, BZ0 - 0.22, Math.PI], [BD, BX1 + 0.22, BCZ, Math.PI / 2], [BD, BX0 - 0.22, BCZ, -Math.PI / 2]].forEach(([len, x, z, ry], f) => {
      const g = new THREE.PlaneGeometry(len, 1), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * (len / REFL_W) + f * 0.37);
      g.rotateY(ry); g.translate(x, 0.5, z); gs.push(g);
    });
    const m = new THREE.Mesh(mergeGeometries(gs), reflM); m.position.y = GLASS_Y; scene.add(m); return m;
  })();
  // crown: a two-storey glass lantern inside the fins, champagne coping, two aviation lights
  const crown = new THREE.Group(); scene.add(crown);
  slab(BX0 + 0.2, BX1 - 0.2, BZ0 + 0.2, BZ1 - 0.2, 0, 0.2, toon(0x5d5a55), crown);
  const lanternM = glow(0xffe4bc, { transparent: true, opacity: 0 });
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(BW - 1.2, LANTERN_H - 0.6, BD - 1.2), lanternM); lantern.position.set(BCX, 0.2 + (LANTERN_H - 0.6) / 2, BCZ); crown.add(lantern);
  const skinM = noOutline(new THREE.MeshToonMaterial({ color: 0x4a5a76, gradientMap, transparent: true, opacity: 0.32, depthWrite: false }));
  for (const [len, x, z, ry] of [[BW, BCX, BZ1 + 0.18, 0], [BW, BCX, BZ0 - 0.18, Math.PI], [BD, BX1 + 0.18, BCZ, Math.PI / 2], [BD, BX0 - 0.18, BCZ, -Math.PI / 2]]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(len, LANTERN_H), skinM); pl.position.set(x, LANTERN_H / 2, z); pl.rotation.y = ry; crown.add(pl); }
  box(BW + 0.9, 0.34, BD + 0.9, CHAMP, BCX, LANTERN_H + 0.17, BCZ, crown, 0.03);
  aviationLight(V(BX0 + 0.3, LANTERN_H + 0.55, BZ0 + 0.3), crown, 2.2); aviationLight(V(BX1 - 0.3, LANTERN_H + 0.55, BZ1 - 0.3), crown, 2.2);
  const lanternHalo = halo(V(BCX, LANTERN_H * 0.5, BZ1 + 1.2), 0xffe2b8, 16, crown);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.5), glow(0xffffff, { map: canvasTex(512, 86, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c0392b"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = "#c0392b"; g.font = `900 60px ${JP}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("祝　上棟", w / 2, h / 2 + 3); }) }));
  scene.add(banner);
  // safety screen around the top three floors, light grey
  const netTex = repeatTex(canvasTex(64, 64, (g, w) => { g.fillStyle = "rgba(205,210,216,.5)"; g.fillRect(0, 0, w, w); g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 2; for (let i = 0; i <= w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }));
  const net = new THREE.Group(); net.position.set(BCX, 0, BCZ); scene.add(net);
  const NET_H = 3 * FH, NW = BW + 1.4, ND = BD + 1.4;
  for (const [w, x, z, ry] of [[NW, 0, ND / 2, 0], [NW, 0, -ND / 2, 0], [ND, NW / 2, 0, Math.PI / 2], [ND, -NW / 2, 0, Math.PI / 2]]) {
    const t = netTex.clone(); t.needsUpdate = true; t.repeat.set(w, NET_H);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, NET_H), noOutline(new THREE.MeshToonMaterial({ map: t, gradientMap, transparent: true, side: THREE.DoubleSide, depthWrite: false })));
    p.position.set(x, NET_H / 2, z); p.rotation.y = ry; net.add(p);
    for (const yy of [NET_H + 0.35, NET_H * 0.5]) { const rl = box(w, 0.12, 0.12, STEEL, x, yy, z, net); rl.rotation.y = ry; }
  }
  const deckLight = new THREE.PointLight(0xffc27a, 46, 24, 1.3); scene.add(deckLight);
  const deckHalos = [halo(V(0, 0, 0), 0xffe2b0, 3.2), halo(V(0, 0, 0), 0xffe2b0, 3.2)];
  const SPARKS = 160, sparkPos = new Float32Array(SPARKS * 3), sparkVel = new Float32Array(SPARKS * 3), sparkLife = new Float32Array(SPARKS);
  const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  scene.add(new THREE.Points(sparkGeo, noOutline(new THREE.PointsMaterial({ color: 0xffd27a, size: 0.16, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))));
  const weldHalo = halo(V(0, 0, 0), 0xbfe0ff, 2.0);
  const sr = rnd(5);

  // ---------- two tower cranes, climbing with the tower ----------
  const SEG = 2.0, MW = 1.6, FOOT_Y = 1.04;
  const MAXSEG = Math.ceil((TOP_Y + 12) / SEG) + 1;
  const segGeo = (() => { const g = [], h = MW / 2; for (const [x, z] of [[-h, -h], [h, -h], [h, h], [-h, h]]) g.push(barGeo(V(x, 0, z), V(x, SEG, z), 0.16)); const c = [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]]; for (let k = 0; k < 4; k++) { const [x0, z0] = c[k], [x1, z1] = c[k + 1]; g.push(barGeo(V(x0, 0, z0), V(x1, 0, z1), 0.1)); g.push(barGeo(V(x0, 0, z0), V(x1, SEG, z1), 0.09)); } return mergeGeometries(g); })();
  function jibGeo(len, dir) {
    const g = [], s = dir, n = Math.round(len / 1.3), hw = 0.6, h0 = 1.25, h1 = 0.5;
    for (const z of [-hw, hw]) g.push(barGeo(V(0, 0, z), V(s * len, 0, z), 0.13));
    g.push(barGeo(V(0, h0, 0), V(s * len, h1, 0), 0.13));
    for (let k = 0; k <= n; k++) { const x = (s * len * k) / n; g.push(barGeo(V(x, 0, -hw), V(x, 0, hw), 0.07)); if (k < n) { const x2 = (s * len * (k + 1)) / n, y2 = h0 - ((h0 - h1) * (k + 1)) / n; g.push(barGeo(V(x, 0, -hw), V(x2, y2, 0), 0.07)); g.push(barGeo(V(x, 0, hw), V(x2, y2, 0), 0.07)); } }
    return mergeGeometries(g);
  }
  const cableM = fine(toon(0x1e2126), 0.3), CRANE = toon(0xe6e3da), CRANE_F = fine(toon(0xe6e3da), 0.55);
  function makeCrane({ cx, cz, jl, cj, rot0, amp, phase, lift, yardSign, tieTo, flag }) {
    const c = { cx, cz, jl, rot0, amp, phase, lift, yardSign, mast: [], ties: [] };
    for (let i = 0; i < MAXSEG; i++) c.mast.push(add(new THREE.Mesh(segGeo, CRANE_F), null, cx, FOOT_Y + i * SEG, cz));
    c.foot = box(2.6, 0.9, 2.6, toon(0x7d8189), cx, 0.59, cz, null, 0.05);
    const top = (c.top = new THREE.Group()); scene.add(top); top.rotation.y = rot0;
    box(2.2, 0.7, 2.2, CRANE, 0, 0.35, 0, top, 0.06);
    box(1.3, 1.3, 1.3, WHITE, 1.2, 1.2, 1.2, top, 0.1);
    const cg = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.7), glow(0x7fa7d8)); cg.position.set(1.86, 1.3, 1.2); cg.rotation.y = Math.PI / 2; top.add(cg);
    add(new THREE.Mesh(jibGeo(jl, -1), CRANE_F), top, 0, 0.75, 0);
    add(new THREE.Mesh(jibGeo(cj, 1), CRANE_F), top, 0, 0.75, 0);
    for (let k = 0; k < 3; k++) box(0.7, 1.4, 1.5, toon(0x9aa0a8), cj - 0.6 - k * 0.78, 0.2, 0, top, 0.04);
    add(new THREE.Mesh(mergeGeometries([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => barGeo(V(a * 0.55, 0.7, b * 0.55), V(0, 5, 0), 0.13))), CRANE_F), top);
    add(new THREE.Mesh(barGeo(V(0, 5, 0), V(-jl * 0.7, 1.7, 0), 0.04), cableM), top);
    add(new THREE.Mesh(barGeo(V(0, 5, 0), V(cj, 1.4, 0), 0.04), cableM), top);
    aviationLight(V(0, 5.25, 0), top, 2.6); aviationLight(V(-jl, 1.0, 0), top, 2.2);
    if (flag) { c.flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.05), noOutline(new THREE.MeshToonMaterial({ gradientMap, side: THREE.DoubleSide, map: canvasTex(128, 76, (g, w, h) => { const cc = ["#c0392b", "#f2f2ee", "#1f5f9a", "#f2b01e", "#2f8f5a"]; for (let i = 0; i < 5; i++) { g.fillStyle = cc[i]; g.fillRect(0, (i * h) / 5, w, h / 5 + 1); } }) }))); c.flag.position.set(1.0, 5.6, 0); top.add(c.flag); }
    c.trolley = box(0.9, 0.35, 1.3, DARK, -10, 0.55, 0, top, 0.05);
    c.hookLine = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), cableM), top);
    c.hook = box(0.45, 0.45, 0.45, YELLOW, 0, 0, 0, top, 0.06);
    c.load = box(4.6, 0.34, 0.4, beamM, 0, 0, 0, top, 0.03);
    for (const k of [8, 16, 24]) { const y = floorY(k) + 0.6; c.ties.push({ t: add(new THREE.Mesh(mergeGeometries(tieTo(y)), CRANE_F)), k }); }
    return c;
  }
  const cranes = [
    makeCrane({ cx: 9.6, cz: -6.5, jl: 20, cj: 7, rot0: 0.6, amp: 0.6, phase: 0, lift: 8, yardSign: 1, flag: true, tieTo: (y) => [barGeo(V(8.8, y, -7.1), V(BX1 + 0.6, y, -7.1), 0.14), barGeo(V(8.8, y, -5.9), V(BX1 + 0.6, y, -5.9), 0.14)] }),
    makeCrane({ cx: -12.7, cz: -15.1, jl: 18, cj: 6, rot0: 2.47, amp: 0.45, phase: 2.1, lift: 2.6, yardSign: -1, tieTo: (y) => [barGeo(V(-12.1, y, -14.5), V(BX0 - 0.2, y, BZ0 - 0.6), 0.14), barGeo(V(-12.1, y, -14.1), V(BX0 - 0.6, y, BZ0 - 0.2), 0.14)] }),
  ];

  // ---------- around the site: the rest of the site (scene/works.js), handed over as parks after topping out ----------
  const TRUNK = toon(0x4e3a2c), hedgeM = toon(0x2b4a32), WOOD = toon(0x7a5a3c), GSTONE = toon(0x9a958a);
  const leafMats = { leaf: toon(0x3d6a46), dark: toon(0x2b5036), red: toon(0xa94a30), gold: toon(0xc49f3e), pink: toon(0xeab3c3) };
  function forest() { // trees collected as geometry and merged into a handful of meshes
    const L = { trunk: [], leaf: [], dark: [], red: [], gold: [], pink: [] };
    const sph = (list, x, y, z, r0, sy = 1) => { const g = new THREE.IcosahedronGeometry(r0, 1); g.scale(1, sy, 1); g.translate(x, y, z); list.push(g); };
    return {
      plant(kind, x, z, s = 1, y0 = 0.16) {
        const tr = new THREE.CylinderGeometry(0.11 * s, 0.16 * s, 2.2 * s, 6); tr.translate(x, y0 + 1.1 * s, z); L.trunk.push(tr);
        if (kind === "gold") { const c = new THREE.ConeGeometry(1.15 * s, 3.6 * s, 9); c.translate(x, y0 + 3.3 * s, z); L.gold.push(c); }
        else if (kind === "dark") { sph(L.dark, x, y0 + 2.3 * s, z, 1.25 * s, 0.55); sph(L.dark, x + 0.3 * s, y0 + 3.0 * s, z - 0.2 * s, 0.95 * s, 0.55); sph(L.dark, x - 0.2 * s, y0 + 3.6 * s, z + 0.1 * s, 0.65 * s, 0.6); }
        else { const l = L[kind]; sph(l, x, y0 + 2.9 * s, z, 1.25 * s); sph(l, x + 0.75 * s, y0 + 2.6 * s, z + 0.3 * s, 0.85 * s); sph(l, x - 0.6 * s, y0 + 2.7 * s, z - 0.35 * s, 0.9 * s); }
      },
      grow(parent) { for (const k of Object.keys(L)) if (L[k].length) { const m = new THREE.Mesh(mergeGeometries(L[k]), k === "trunk" ? TRUNK : leafMats[k]); m.castShadow = m.receiveShadow = true; (parent || scene).add(m); } },
    };
  }
  // street trees on the pavements round the site
  { const F = forest(); for (const x of [-26, -22, -18, -10, -6, 4, 8]) F.plant("gold", x, 12.4, 0.8); for (const z of [-26, -22, -18, -14, -10, -6, -2, 2, 6]) F.plant("gold", 12.4, z, 0.8); F.grow(); }

  // four zones, part of the site until topping out, each turned into a park in its own overtime slot
  function zone(cx, cz, w) {
    const Z = { works: new THREE.Group(), park: new THREE.Group(), haloM: new THREE.SpriteMaterial({ map: haloTex, color: 0xffdcaa, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }) };
    scene.add(Z.works, Z.park); Z.park.visible = false;
    Z.dust = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0x8a8274, transparent: true, depthWrite: false, opacity: 0 }));
    Z.dust.position.set(cx, 3, cz); Z.dust.scale.set(w, w * 0.45, 1); Z.dust.visible = false; scene.add(Z.dust);
    return Z;
  }
  const zBack = zone(-1.5, -22, 26), zLF = zone(-21, 2.5, 16), zLB = zone(-21, -17, 18), zRoads = zone(4, 25.6, 40);

  // ---------- the parks that replace them ----------
  const lampGlobeM = glow(0xffe2b0);
  const parkLamp = (Z, x, z, y0 = 0.22) => { const p = cyl(0.05, 0.06, 1.3, DARK, Z.park, 8); p.position.set(x, y0 + 0.65, z); const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), lampGlobeM); l.position.set(x, y0 + 1.36, z); Z.park.add(l); const h = new THREE.Sprite(Z.haloM); h.position.copy(l.position); h.scale.setScalar(2.6); Z.park.add(h); };
  const bench = (x, z, ry, parent, y0 = 0.22) => { const b = new THREE.Group(); b.position.set(x, y0, z); b.rotation.y = ry; parent.add(b); box(1.8, 0.1, 0.5, WOOD, 0, 0.46, 0, b, 0.03); for (const dx of [-0.7, 0.7]) box(0.08, 0.42, 0.42, DARK, dx, 0.21, 0, b); };
  const picnic = (x, z, parent, y0 = 0.22) => { box(1.6, 0.08, 0.8, WOOD, x, y0 + 0.72, z, parent, 0.02); for (const dz of [-0.62, 0.62]) box(1.6, 0.06, 0.3, WOOD, x, y0 + 0.42, z + dz, parent, 0.02); for (const dx of [-0.6, 0.6]) box(0.08, 0.7, 1.4, DARK, x + dx, y0 + 0.35, z, parent); };
  // behind the site: a lawn ringed with cherry trees, a wisteria pergola, picnic tables
  {
    const Z = zBack, g = Z.park, F = forest();
    tslab(-14, 11, -H, -16, 0.16, 0.06, lawnT, 6, {}, g);
    for (const [a, b, c, d] of [[-12.6, 9.6, -26.4, -25.2], [-12.6, 9.6, -19.2, -18.0], [-12.6, -11.4, -26.4, -18.0], [8.4, 9.6, -26.4, -18.0]]) tslab(a, b, c, d, 0.2, 0.03, walkT, 4, {}, g);
    for (let x = -11.2; x <= 8.4; x += 2.8) { F.plant("pink", x, -27.4, 0.75, 0.22); F.plant("pink", x + 1.4, -17.2, 0.75, 0.22); }
    for (const [x, z] of [[-9.5, -21], [7, -23]]) F.plant("pink", x, z, 0.9, 0.22);
    const pg = [], x0 = -6.5, x1 = -1.5, z0 = -23.4, z1 = -20.6, top = 0.22 + 2.2;
    for (const x of [x0, x1]) for (const z of [z0, z1]) pg.push(barGeo(V(x, 0.22, z), V(x, top, z), 0.16));
    for (const z of [z0, z1]) pg.push(barGeo(V(x0 - 0.4, top, z), V(x1 + 0.4, top, z), 0.14));
    for (let x = x0 - 0.2; x <= x1 + 0.21; x += 0.5) pg.push(barGeo(V(x, top + 0.12, z0 - 0.4), V(x, top + 0.12, z1 + 0.4), 0.08));
    add(new THREE.Mesh(mergeGeometries(pg), WOOD), g);
    box(x1 - x0 + 0.6, 0.18, z1 - z0 + 0.6, toon(0x8a6fb0), (x0 + x1) / 2, top + 0.26, (z0 + z1) / 2, g, 0.06); // wisteria
    for (const x of [x0 + 1.2, x1 - 1.2]) bench(x, -22, 0, g);
    for (const [x, z] of [[1.5, -22], [4.6, -20.4], [4.2, -24]]) picnic(x, z, g);
    for (const [x, z] of [[-11, -22], [8, -22], [-2, -25], [-2, -19]]) parkLamp(Z, x, z);
    F.grow(g);
  }
  // left front: a children's playground on a soft red surface
  {
    const Z = zLF, g = Z.park, F = forest(), y0 = 0.22, blue = toon(0x3f6fa8), yel = toon(0xe8b33a), teal = toon(0x2f8f8a);
    tslab(-H, -14, -6, 11, 0.16, 0.06, lawnT, 6, {}, g);
    slab(-26, -16.4, -3.6, 8.6, 0.2, 0.03, toon(0xb5654a), g);
    { // slide tower with a little roof, ladder at the back
      const sx = -23.5, sz = -1.2, ph = 1.9, sg = [];
      for (const dx of [-0.7, 0.7]) for (const dz of [-0.7, 0.7]) sg.push(barGeo(V(sx + dx, y0, sz + dz), V(sx + dx, y0 + ph + 1.1, sz + dz), 0.12));
      for (const dx of [-0.35, 0.35]) sg.push(barGeo(V(sx + dx, y0, sz - 1.6), V(sx + dx, y0 + ph, sz - 0.75), 0.08));
      for (let k = 1; k < 5; k++) { const f = k / 5; sg.push(barGeo(V(sx - 0.35, y0 + ph * f, sz - 1.6 + 0.85 * f), V(sx + 0.35, y0 + ph * f, sz - 1.6 + 0.85 * f), 0.06)); }
      add(new THREE.Mesh(mergeGeometries(sg), blue), g);
      box(1.6, 0.12, 1.6, yel, sx, y0 + ph, sz, g, 0.03);
      const rf = cyl(0.01, 1.3, 0.8, toon(0xc4473a), g, 4); rf.rotation.y = Math.PI / 4; rf.position.set(sx, y0 + ph + 1.5, sz);
      const sl = box(0.8, 0.07, 3.56, yel, sx, y0 + ph / 2 + 0.05, sz + 0.8 + 1.5, g, 0.03); sl.rotation.x = Math.atan2(ph, 3.0);
    }
    { // swings
      const wx = -19.4, wz = -1.2, h = 2.4, sg = [];
      for (const x of [wx - 1.8, wx + 1.8]) for (const dz of [-0.9, 0.9]) sg.push(barGeo(V(x, y0, wz + dz), V(x, y0 + h, wz), 0.1));
      sg.push(barGeo(V(wx - 1.8, y0 + h, wz), V(wx + 1.8, y0 + h, wz), 0.12));
      add(new THREE.Mesh(mergeGeometries(sg), blue), g);
      const ch = []; for (const x of [wx - 0.9, wx + 0.9]) for (const dx of [-0.22, 0.22]) ch.push(barGeo(V(x + dx, y0 + h, wz), V(x + dx, y0 + 0.55, wz), 0.03));
      add(new THREE.Mesh(mergeGeometries(ch), DARK), g);
      for (const x of [wx - 0.9, wx + 0.9]) box(0.56, 0.06, 0.26, yel, x, y0 + 0.53, wz, g, 0.02);
    }
    { // climbing frame
      const jx = -23.5, jz = 5.0, c = 0.8, jg = [];
      for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) jg.push(barGeo(V(jx + (i - 1.5) * c, y0, jz + (j - 1) * c), V(jx + (i - 1.5) * c, y0 + 1.6, jz + (j - 1) * c), 0.07));
      for (const y of [0.8, 1.6]) { for (let j = 0; j <= 2; j++) jg.push(barGeo(V(jx - 1.5 * c, y0 + y, jz + (j - 1) * c), V(jx + 1.5 * c, y0 + y, jz + (j - 1) * c), 0.06)); for (let i = 0; i <= 3; i++) jg.push(barGeo(V(jx + (i - 1.5) * c, y0 + y, jz - c), V(jx + (i - 1.5) * c, y0 + y, jz + c), 0.06)); }
      add(new THREE.Mesh(mergeGeometries(jg), teal), g);
    }
    { // sandpit
      const px = -19.2, pz = 5.0;
      for (const [w, d, x, z] of [[3, 0.18, px, pz - 1.4], [3, 0.18, px, pz + 1.4], [0.18, 3, px - 1.4, pz], [0.18, 3, px + 1.4, pz]]) box(w, 0.3, d, WOOD, x, y0 + 0.15, z, g, 0.02);
      box(2.7, 0.06, 2.7, toon(0xd9c28f), px, y0 + 0.08, pz, g);
    }
    for (const [x, z, ry] of [[-25, 9.6, 0], [-20, 9.6, 0], [-15.2, 2.5, Math.PI / 2]]) bench(x, z, ry, g);
    for (let x = -27; x <= -15; x += 3) F.plant("leaf", x, 10.4, 0.75, 0.22);
    for (let z = -5; z <= 8; z += 3.2) F.plant(z > 4 ? "pink" : "leaf", -27.2, z, 0.75, 0.22);
    for (const [x, z] of [[-26.6, -5.2], [-15, -5.2], [-15, 8.8]]) parkLamp(Z, x, z);
    F.grow(g);
  }
  // left back: a Japanese garden: an irregular pond ringed with white gravel and rocks, an arbour, stone lanterns
  {
    const Z = zLB, g = Z.park, F = forest(), y0 = 0.22, pc = V(-21, 0, -17);
    tslab(-H, -14, -H, -6, 0.16, 0.06, lawnT, 6, {}, g);
    // an irregular pond: the radius wobbles with the angle, so the shore reads as natural, not a drawn ellipse
    const shore = (a) => 1 + 0.16 * Math.sin(2 * a + 0.6) + 0.11 * Math.sin(3 * a + 1.9) + 0.07 * Math.sin(5 * a + 0.4);
    const pondShape = (rx, rz, grow) => { const pts = []; for (let k = 0; k < 64; k++) { const a = (k / 64) * Math.PI * 2, r = shore(a); pts.push(new THREE.Vector2(Math.cos(a) * (rx * r + grow), -Math.sin(a) * (rz * r + grow))); } return new THREE.Shape(pts); };
    const pondLayer = (rx, rz, grow, y, m) => { const sg = new THREE.ShapeGeometry(pondShape(rx, rz, grow), 1); sg.rotateX(-Math.PI / 2); const e = new THREE.Mesh(sg, m); e.position.set(pc.x, y, pc.z); g.add(e); };
    pondLayer(3.6, 5.2, 1.9, 0.225, toon(0xcfcabd)); pondLayer(3.6, 5.2, 0.32, 0.235, toon(0x8f8a7c)); pondLayer(3.6, 5.2, 0, 0.245, noOutline(toon(0x1e3a52)));
    { // arbour with a pyramid roof
      const ax = -16.6, az = -25, ag = [];
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) ag.push(barGeo(V(ax + dx, y0, az + dz), V(ax + dx, y0 + 2.1, az + dz), 0.14));
      add(new THREE.Mesh(mergeGeometries(ag), toon(0x4a3628)), g);
      box(2.4, 0.12, 2.4, toon(0x6b5a48), ax, y0 + 0.06, az, g, 0.02);
      const rf = cyl(0.02, 2.0, 1.2, toon(0x3a3a3c), g, 4); rf.rotation.y = Math.PI / 4; rf.position.set(ax, y0 + 2.7, az);
      box(1.6, 0.08, 0.4, WOOD, ax, y0 + 0.46, az - 0.6, g, 0.02);
    }
    for (const [x, z] of [[-25.6, -11.4], [-16.4, -11.6], [-25.4, -23], [-17.8, -21.6]]) { // stone lanterns
      const b = cyl(0.3, 0.36, 0.2, GSTONE, g, 8); b.position.set(x, y0 + 0.1, z);
      const p = cyl(0.11, 0.13, 0.8, GSTONE, g, 8); p.position.set(x, y0 + 0.6, z);
      box(0.5, 0.08, 0.5, GSTONE, x, y0 + 1.04, z, g);
      const fb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), lampGlobeM); fb.position.set(x, y0 + 1.23, z); g.add(fb);
      const cap = cyl(0.02, 0.44, 0.3, GSTONE, g, 6); cap.position.set(x, y0 + 1.53, z);
      const h = new THREE.Sprite(Z.haloM); h.position.set(x, y0 + 1.23, z); h.scale.setScalar(2.0); g.add(h);
    }
    const rk = []; for (let k = 0; k < 9; k++) { const a = k * 0.72 + 0.3, s = 0.3 + ((k * 37) % 10) / 30, r = shore(a), d = new THREE.DodecahedronGeometry(s, 0); d.scale(1, 0.7, 1); d.translate(pc.x + Math.cos(a) * (3.6 * r + 0.35), y0 + s * 0.3, pc.z + Math.sin(a) * (5.2 * r + 0.35)); rk.push(d); }
    add(new THREE.Mesh(mergeGeometries(rk), toon(0x7d7a72)), g);
    for (let k = 0; k < 6; k++) { const s = cyl(0.34, 0.36, 0.06, toon(0x8f8a7c), g, 10); s.position.set(-16.3 + (k % 2 ? 0.25 : -0.25), y0 + 0.03, -23.2 + k * 0.95); }
    for (const [x, z] of [[-27, -8.5], [-15, -8], [-27, -27], [-22, -27.2], [-15.8, -13.8], [-27.2, -19]]) F.plant("dark", x, z, 0.9, 0.22);
    for (const [x, z] of [[-26.4, -14.2], [-15.3, -19.4], [-23.6, -8.2], [-19, -27]]) F.plant("red", x, z, 0.75, 0.22);
    F.grow(g);
  }
  // across both roads: the street works become ginkgo promenades, with a flower bed and a clock at the corner
  {
    const Z = zRoads, g = Z.park, F = forest();
    tslab(-H, 14, 23.2, H, 0.16, 0.05, walkT, 4, {}, g); tslab(23.2, H, -H, 14, 0.16, 0.05, walkT, 4, {}, g); tslab(23.2, H, 23.2, H, 0.16, 0.05, walkT, 4, {}, g);
    for (let x = -26; x <= 12; x += 3.8) { F.plant("gold", x, 24.4, 0.85, 0.21); F.plant("gold", x + 1.9, 26.8, 0.85, 0.21); }
    for (let z = -26; z <= 12; z += 3.8) { F.plant("gold", 24.4, z, 0.85, 0.21); F.plant("gold", 26.8, z + 1.9, 0.85, 0.21); }
    box(42, 0.5, 0.5, hedgeM, -7, 0.46, 27.6, g, 0.08); box(0.5, 0.5, 42, hedgeM, 27.6, 0.46, -7, g, 0.08);
    for (const x of [-14.5, -3.1, 8.3]) bench(x, 25.6, 0, g, 0.21);
    for (const z of [-14.5, -3.1, 8.3]) bench(25.6, z, Math.PI / 2, g, 0.21);
    const rim = cyl(1.6, 1.6, 0.4, toon(0xcfc6b4), g, 28); rim.position.set(25.8, 0.41, 25.8);
    const fl = cyl(1.45, 1.45, 0.08, toon(0xc46a7a), g, 28); fl.position.set(25.8, 0.62, 25.8);
    const cp = cyl(0.08, 0.1, 3.2, DARK, g, 10); cp.position.set(24.2, 1.8, 24.2);
    const ck = box(0.6, 0.6, 0.6, DARK, 24.2, 3.6, 24.2, g, 0.04);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), glow(0xfff6e6)); f.position.set(24.2 + Math.sin(ry) * 0.31, 3.6, 24.2 + Math.cos(ry) * 0.31); f.rotation.y = ry; g.add(f); }
    for (const x of [-22, -10, 2]) parkLamp(Z, x, 25.6, 0.21);
    for (const z of [-20, -8, 4]) parkLamp(Z, 25.6, z, 0.21);
    F.grow(g);
  }

  // ---------- street furniture ----------
  const poleM = toon(0x5d6470);
  function streetLamp(x, z, ax, az, light) {
    const p = cyl(0.1, 0.13, 5, poleM, null, 10); p.position.set(x, 2.66, z);
    add(new THREE.Mesh(barGeo(V(x, 4.9, z), V(x + ax, 5.1, z + az), 0.08), poleM));
    box(0.6, 0.16, 0.3, DARK, x + ax, 5.06, z + az, null, 0.03);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), glow(0xfff0cc)); l.rotation.x = Math.PI / 2; l.position.set(x + ax, 4.97, z + az); scene.add(l);
    halo(V(x + ax, 4.9, z + az), 0xffd9a0, 3.4);
    if (light) { const pl = new THREE.PointLight(0xffd2a0, 30, 14, 1.4); pl.position.set(x + ax, 4.6, z + az); scene.add(pl); }
  }
  for (const x of [-24, -14, -4, 6]) streetLamp(x, 13.4, 0, 1.4, x === -4 || x === 6);
  for (const z of [-24, -14, -4, 6]) streetLamp(13.4, z, 1.4, 0, z === -4);
  for (const x of [-20, -6, 8]) streetLamp(x, 22.6, 0, -1.4, false);
  for (const z of [-20, -6, 6]) streetLamp(22.6, z, -1.4, 0, false);
  // signals at the four corners of the crossing; x-road heads show the x phase
  const signals = [];
  function signal(x, z, ry, axis) {
    const g = new THREE.Group(); g.position.set(x, 0.16, z); g.rotation.y = ry; scene.add(g);
    const p = cyl(0.1, 0.12, 5.2, poleM, g, 10); p.position.y = 2.6;
    add(new THREE.Mesh(barGeo(V(0, 4.9, 0), V(0, 4.9, 2.4), 0.09), poleM), g);
    box(0.4, 0.38, 1.3, DARK, 0, 4.9, 2.4, g, 0.04);
    const ls = [0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), glow(0x151515)); m.position.set(0.21, 4.9, 1.96 + k * 0.44); m.rotation.y = Math.PI / 2; g.add(m); return m; });
    signals.push({ ls, axis });
  }
  signal(13.6, 13.6, Math.PI / 4, "x"); signal(22.4, 22.4, (-3 * Math.PI) / 4, "x"); signal(22.4, 13.6, -Math.PI / 4, "z"); signal(13.6, 22.4, (3 * Math.PI) / 4, "z");
  // cars: four lanes on each road, to the edge of the model; they stop at the lights
  const cars = [], carCols = [0x16181c, 0xe8e6e0, 0x9aa0a8, 0x1f2a40];
  const lanes = [{ axis: "x", c: 15, d: 1 }, { axis: "x", c: 17, d: 1 }, { axis: "x", c: 19, d: -1 }, { axis: "x", c: 21, d: -1 }, { axis: "z", c: 15, d: -1 }, { axis: "z", c: 17, d: -1 }, { axis: "z", c: 19, d: 1 }, { axis: "z", c: 21, d: 1 },
    { axis: "x", c: -35, d: 1 }, { axis: "x", c: -33, d: 1 }, { axis: "x", c: -31, d: -1 }, { axis: "x", c: -29, d: -1 }]; // the road behind
  const lr = rnd(41);
  lanes.forEach((ln, li) => {
    ln.stops = ln.d > 0 ? [9.6] : [26.4]; if (ln.axis === "z") ln.stops.push(ln.d > 0 ? -40.4 : -23.6); // the crossing with the road behind
    ln.span = ln.axis === "x" ? [EDGE.x0, EDGE.x1] : [EDGE.z0, EDGE.z1]; ln.cars = [];
    for (let k = 0; k < 2; k++) {
      const g = new THREE.Group(); scene.add(g);
      box(2.2, 0.55, 1.0, toon(carCols[(li * 2 + k) % carCols.length]), 0, 0.5, 0, g, 0.14);
      box(1.2, 0.42, 0.86, toon(0x2a3348), -0.15, 0.95, 0, g, 0.12);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.8), glow(0xfff2d0)); hd.position.set(1.11, 0.56, 0); g.add(hd);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.8), glow(0xff3020)); tl.position.set(-1.11, 0.56, 0); g.add(tl);
      halo(V(1.6, 0.56, 0), 0xfff0d0, 2.4, g);
      g.rotation.y = ln.axis === "x" ? (ln.d > 0 ? 0 : Math.PI) : ln.d > 0 ? -Math.PI / 2 : Math.PI / 2;
      const car = { g, ln, pos: ln.span[0] + ((k * 0.5 + lr() * 0.3 + li * 0.13) % 1) * (ln.span[1] - ln.span[0]), v: 5.5 + lr() * 2 };
      ln.cars.push(car); cars.push(car);
    }
  });
  const placeCar = (c) => (c.ln.axis === "x" ? c.g.position.set(c.pos, 0, c.ln.c) : c.g.position.set(c.ln.c, 0, c.pos));
  cars.forEach(placeCar);
  const phaseAt = (tt) => { const c = tt % 24; return { x: c < 10 ? 0 : c < 12.5 ? 1 : 2, z: c >= 13 && c < 21 ? 0 : c >= 21 && c < 23.5 ? 1 : 2 }; };

  // ---------- overtime: first the tower's forecourt, then the site is handed over one area at a time ----------
  const fac = (name) => { const g = new THREE.Group(); g.name = name; scene.add(g); return g; };
  const plazaT = repeatTex(canvasTex(256, 256, (g, w) => { const r = rnd(21); g.fillStyle = "#8c867c"; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 160 + r() * 18; g.fillStyle = `rgb(${v + 8},${v + 2},${v - 8})`; g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62); } }));
  const darkPaveT = repeatTex(canvasTex(128, 128, (g, w) => { const r = rnd(29); g.fillStyle = "#2c2b2a"; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 50 + r() * 16; g.fillStyle = `rgb(${v},${v - 1},${v - 3})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } }));
  const waterM = noOutline(toon(0x22355a)), rimM = toon(0xcfc6b4), warmGlow = glow(0xffe2b0);
  const amen = [], bubblers = [];
  // 1: cranes and hoarding go; a granite forecourt with two reflecting pools, a drive under a lit canopy, the name stone, trees along both sides
  {
    const g = fac("forecourt"), jetM = glow(0xdfeeff, { transparent: true, opacity: 0.45 }), F = forest(), gr = rnd(83);
    tslab(-14, 11, -16, 11, 0.12, 0.06, plazaT, 6, {}, g);
    for (const [x0, x1] of [[-11.5, -5.8], [1.8, 7.5]]) {
      const z0 = 6.6, z1 = 9.6, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      slab(x0, x1, z0, z1, 0.18, 0.34, rimM, g);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.5, z1 - z0 - 0.5), waterM); w.rotation.x = -Math.PI / 2; w.position.set(cx, 0.53, cz); g.add(w);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.5, 0.04, 0.06), warmGlow); edge.position.set(cx, 0.54, z0 + 0.28); g.add(edge);
      for (let k = 0; k < 5; k++) { const x = x0 + 0.8 + (k * (x1 - x0 - 1.6)) / 4, j = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 1, 8, 1, true), jetM); j.position.set(x, 0.55, cz); g.add(j); bubblers.push({ j, ph: k * 0.9 + x0 }); }
      halo(V(cx, 0.7, z0 + 0.3), 0xffe2b0, 3.4, g);
    }
    const cy = 2.6;
    tslab(-5.2, 1.2, PZ1, 11, 0.18, 0.02, darkPaveT, 3, {}, g);
    box(6.8, 0.2, 4.6, toon(0x2f3135), -2, cy, PZ1 + 2.3, g, 0.02);
    box(7.0, 0.26, 0.12, CHAMP, -2, cy, PZ1 + 4.66, g);
    for (const x of [-5.46, 1.46]) box(0.12, 0.26, 4.7, CHAMP, x, cy, PZ1 + 2.35, g);
    const soffit = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.2), glow(0xffe6c4)); soffit.rotation.x = Math.PI / 2; soffit.position.set(-2, cy - 0.11, PZ1 + 2.3); g.add(soffit);
    for (const x of [-4.9, 0.9]) { const c = cyl(0.09, 0.09, cy, CHAMP, g, 12); c.position.set(x, cy / 2 + 0.18, PZ1 + 4.2); }
    halo(V(-2, 1.2, PZ1 + 2.6), 0xffe2b8, 9, g);
    const pl = new THREE.PointLight(0xffd8a8, 26, 12, 1.4); pl.position.set(-2, 2.0, PZ1 + 3); g.add(pl);
    box(4.2, 0.8, 0.7, DARKSTONE, -8.6, 0.58, 10.3, g, 0.04);
    const name = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.5), glow(0xffffff, { map: signTex("EXAMPLE TOWER", 512, 66, "#3d3b39", "#e6d6b0", "500 40px Georgia, serif") })); name.position.set(-8.6, 0.62, 10.66); g.add(name);
    tslab(-14, -12, -16, 5.6, 0.18, 0.06, lawnT, 6, {}, g); tslab(8.6, 11, -16, 4.8, 0.18, 0.06, lawnT, 6, {}, g);
    for (let z = -15; z <= 4.6; z += 2.5) F.plant(gr() < 0.55 ? "red" : "dark", -13, z, 0.55 + gr() * 0.2, 0.24);
    for (let z = -15; z <= 3.6; z += 2.7) F.plant("leaf", 9.8, z, 0.7, 0.24);
    F.grow(g);
    amen.push({ g, name: "拆塔吊和围挡，做好楼前广场和水景", crowd: "forecourt" });
  }
  amen.push({ zone: zBack, name: "后面的工地收工，改成樱花草坪", crowd: "back" });
  amen.push({ zone: zLF, name: "左前的工地收工，改成儿童游乐场", crowd: "lf" });
  amen.push({ zone: zLB, name: "左后的工地收工，改成日式庭园", crowd: "lb" });
  amen.push({ zone: zRoads, name: "马路对面的工地收工，改成银杏步道，楼前铺银杏大道，左侧街道改成步行街", crowd: "roads" });
  // 6: facade lighting: warm uplights at the foot of the tower, the lantern brightens, thin corner lines
  const show = { e: 0 };
  {
    const g = fac("lighting");
    show.upM = new THREE.SpriteMaterial({ map: haloTex, color: 0xffd9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 });
    const up = (x, z) => { const s = new THREE.Sprite(show.upM); s.position.set(x, 2.6, z); s.scale.set(1.5, 5.2, 1); g.add(s); };
    for (let x = PX0 + 1; x < PX1; x += 3.2) up(x, PZ1 + 0.35);
    for (let z = PZ0 + 1; z < PZ1; z += 3.2) { up(PX1 + 0.35, z); up(PX0 - 0.35, z); }
    show.lineM = glow(0xffe0b0, { transparent: true, opacity: 0 });
    for (const [x, z] of [[BX0, BZ0], [BX1, BZ0], [BX0, BZ1], [BX1, BZ1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, TOP_Y + LANTERN_H - 0.2, 0.07), show.lineM); m.position.set(x + Math.sign(x - BCX) * 0.47, (0.2 + TOP_Y + LANTERN_H) / 2, z + Math.sign(z - BCZ) * 0.47); g.add(m); }
    amen.push({ g, name: "大楼和整个街区的外观照明", fade: true });
  }
  const AMEN_N = amen.length, overtimeNames = amen.map((a) => a.name);
  function applyOvertime(o) {
    const slot = (k) => clamp01(o * AMEN_N - k), f0 = slot(0);
    for (const c of cranes) {
      if (f0 > 0) {
        const vis = c.mast.filter((m) => m.visible).length, keep = Math.round(vis * (1 - clamp01(f0 * 1.6)));
        c.mast.forEach((m, i) => (m.visible = i < keep));
        c.top.position.y = FOOT_Y + keep * SEG; c.top.visible = f0 < 0.62; c.foot.visible = f0 < 0.7;
        if (f0 >= 0.3) c.ties.forEach(({ t }) => (t.visible = false));
      } else { c.top.visible = true; c.foot.visible = true; }
    }
    const panels = hoardG.children, cut = Math.floor(panels.length * clamp01((f0 - 0.3) / 0.5));
    panels.forEach((m, i) => (m.visible = i >= cut));
    yardG.visible = f0 < 0.4; gravelSlab.visible = true;
    officeG.visible = f0 < 0.4; // the site office makes way for the forecourt
    amen.forEach((a, k) => {
      const s = slot(k);
      if (a.zone) { // the yard is cleared first, then the park grows in
        const Z = a.zone, dA = clamp01(s / 0.45), e = ease(clamp01((s - 0.45) / 0.5));
        Z.works.visible = dA < 1; Z.works.scale.set(1, Math.max(0.001, 1 - ease(dA)), 1);
        Z.dust.visible = dA > 0 && dA < 1; Z.dust.material.opacity = Math.sin(dA * Math.PI) * 0.55;
        Z.park.visible = e > 0.001; Z.park.scale.set(1, Math.max(0.001, e), 1); Z.haloM.opacity = 0.75 * e;
        crowd.gate[a.crowd] = e; crowd.gate[a.crowd + "-site"] = 1 - clamp01(dA * 3); // the crew leaves before the yard goes
        return;
      }
      const e = ease(clamp01(k === 0 ? (f0 - 0.4) / 0.6 : s / 0.7));
      a.g.visible = e > 0.001;
      if (a.fade) show.e = e; else a.g.scale.set(1, Math.max(0.001, e), 1);
      if (a.crowd) crowd.gate[a.crowd] = e;
    });
    Object.assign(crowd.gate, district.apply(slot)); works.apply(slot); dining.apply(slot);
    crowd.gate.street = ease(clamp01(f0 / 0.3)); // people on the pavements from the moment the planned end has passed
  }

  // ---------- the city around the block, the site, and the ground-floor restaurants ----------
  const kit = { scene, small, toon, glow, fine, noOutline, canvasTex, repeatTex, rnd, forest, haloTex, V, blinkers,
    T: { gravel: gravelT, asphalt: asphaltT, walk: walkT, lawn: lawnT, plaza: plazaT, strata: strataT },
    M: { hedge: hedgeM, shrub: noOutline(toon(0x35573d)), water: waterM, pole: poleM, lampHead: glow(0xfff0cc), dark: DARK, wood: WOOD, champ: CHAMP } };
  const district = buildDistrict(kit);
  const works = buildWorks(kit, district.tools, { back: zBack, leftFront: zLF, leftBack: zLB, roads: zRoads }, panelM), dining = buildDining(kit, district.tools);

  // ---------- people: once the work runs past the planned end, the finished block comes alive ----------
  // In the district some are out from the start, in the lanes and on the outer pavements.
  // Office workers come and go at the lobby, people walk the pavements and the parks, sit on the
  // benches, and children play in the playground. Each group turns up as its place is finished,
  // one by one. Umbrellas open in wet weather. All figures share a few instanced meshes.
  const crowd = (() => {
    const gate = { city: 1, under: 0, avenue: 0, mall: 0, passage: 0, "back-site": 0, "lf-site": 0, "lb-site": 0, "roads-site": 0, street: 0, forecourt: 0, back: 0, lf: 0, lb: 0, roads: 0 }, walkers = [], pr = rnd(61);
    const COATS = [0x2b3445, 0x3a3f4a, 0x5d4436, 0x8a8f98, 0x1f2a40, 0xb8ab92, 0x46553a, 0x6e2f2f, 0xd8d2c4, 0x2f4f5e];
    const KIDS = [0xf2b01e, 0xd9483a, 0x3f7fc8, 0x2f9f8a, 0xf08fb0, 0x9acd4a];
    const UMBS = [0x1a1b1f, 0xf2eee6, 0x2f4a6e, 0xc0392b, 0x3d6a46, 0xe8b54a, 0x8a6fb0, 0xbfd4e8, 0x1a1b1f, 0x2f4a6e];
    const pick = (a) => a[Math.floor(pr() * a.length)];
    // a walker follows a path of [x, z] points (a loop, or back and forth); v < 0 walks it the other way round
    function walk(where, y, pts, o = {}) {
      const loop = !!o.loop, segs = [];
      let total = 0;
      for (let i = 0; i < (loop ? pts.length : pts.length - 1); i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, bz - az);
        segs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, len, at: total }); total += len;
      }
      const n = o.n || 1;
      for (let k = 0; k < n; k++) {
        const kid = !!o.kid, v = (o.v || (kid ? 1.1 : 0.62)) * (0.85 + pr() * 0.3) * (o.both && k % 2 ? -1 : 1);
        walkers.push({ where, y, segs, total, loop, s: ((k + pr() * 0.6) / n) * total * (loop ? 1 : 2), v, kid, size: kid ? 0.58 + pr() * 0.06 : 0.88 + pr() * 0.1,
          coat: kid ? pick(KIDS) : pick(COATS), umb: pick(UMBS), wetAt: kid ? 9 : pr(), th: pr() * 0.6, ph: pr() * 6.28, x: 0, z: 0, head: 0 });
      }
    }
    // someone sitting (a bench, a picnic table) or standing still, facing `head` (0 faces +z)
    function stay(where, y, x, z, head, o = {}) {
      walkers.push({ where, y, x, z, head, v: 0, sit: !!o.sit, kid: !!o.kid, size: o.kid ? 0.58 : 0.88 + pr() * 0.1, coat: o.kid ? pick(KIDS) : pick(COATS), umb: pick(UMBS), wetAt: o.sit && o.dry ? 9 : pr(), th: pr() * 0.6, ph: pr() * 6.28 });
    }
    const ring = (cx, cz, rx, rz, n, f = () => 1) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, r = f(a); return [cx + Math.cos(a) * rx(r), cz + Math.sin(a) * rz(r)]; });
    // pavements round the site and along the far kerbs
    walk("street", 0.16, [[-27, 11.7], [11.6, 11.7], [11.7, -27]], { n: 4, both: true });
    walk("street", 0.16, [[-27, 13.0], [12.9, 13.0], [13.0, -27]], { n: 4, both: true });
    walk("street", 0.16, [[-27, 22.3], [13.4, 22.3]], { n: 2 });
    walk("street", 0.16, [[22.3, 13.4], [22.3, -27]], { n: 2 });
    // the forecourt: in and out of the lobby, between the pools, along both sides of the tower
    walk("forecourt", 0.18, [[-1.4, 0.9], [-1.4, 10.4], [10.4, 10.4]], { n: 3 });
    walk("forecourt", 0.18, [[-2.8, 0.9], [-2.8, 5.3], [-11.3, 5.3], [-11.3, -14.6]], { n: 2 });
    walk("forecourt", 0.18, [[-0.2, 0.9], [-0.2, 5.3], [7.9, 5.3], [7.9, -14.6]], { n: 2 });
    walk("forecourt", 0.18, [[-13.5, 11.4], [-4.4, 11.4], [-4.4, 1.0]], { n: 2 });
    stay("forecourt", 0.18, -9.2, 6.0, Math.PI / 2); stay("forecourt", 0.18, -8.5, 6.0, -Math.PI / 2); // two colleagues talking by the pool
    // behind the site: round the cherry lawn, on the benches under the wisteria, at the picnic tables
    walk("back", 0.22, [[-12, -25.8], [9, -25.8], [9, -18.6], [-12, -18.6]], { n: 5, loop: true, both: true });
    stay("back", 0.22, -5.3, -22, 0, { sit: true, dry: true }); stay("back", 0.22, -2.7, -22, 0, { sit: true, dry: true });
    stay("back", 0.22, 1.5, -22.62, 0, { sit: true }); stay("back", 0.22, 1.5, -21.38, Math.PI, { sit: true }); stay("back", 0.22, 4.6, -21.02, 0, { sit: true });
    // the playground: children running round the sandpit and the climbing frame, parents on the benches
    walk("lf", 0.23, ring(-19.2, 5.0, () => 2.1, () => 2.1, 12), { n: 3, loop: true, kid: true });
    walk("lf", 0.23, ring(-23.5, 5.0, () => 1.9, () => 1.9, 12), { n: 2, loop: true, kid: true, v: -1.0 });
    walk("lf", 0.23, [[-22.3, 1.3], [-18.0, 0.6]], { n: 2, kid: true, v: 1.3 });
    stay("lf", 0.22, -25, 9.6, Math.PI, { sit: true }); stay("lf", 0.22, -20, 9.6, Math.PI, { sit: true }); stay("lf", 0.22, -15.2, 2.5, -Math.PI / 2, { sit: true });
    stay("lf", 0.23, -17.2, 3.0, -2.4);
    // the Japanese garden: a slow walk on the gravel round the pond, someone resting in the arbour
    const shore = (a) => 1 + 0.16 * Math.sin(2 * a + 0.6) + 0.11 * Math.sin(3 * a + 1.9) + 0.07 * Math.sin(5 * a + 0.4);
    walk("lb", 0.22, ring(-21, -17, (r) => 3.6 * r + 1.1, (r) => 5.2 * r + 1.1, 40, shore), { n: 3, loop: true, v: 0.42, both: true });
    stay("lb", 0.22, -16.6, -25.6, 0, { sit: true, dry: true });
    // across both roads: up and down the ginkgo promenades, on the benches facing the street
    walk("roads", 0.21, [[-27, 24.95], [23.7, 24.95], [23.7, 23.7], [24.95, 23.7], [24.95, -27]], { n: 6, both: true });
    for (const x of [-14.5, 8.3]) stay("roads", 0.21, x, 25.6, Math.PI, { sit: true });
    stay("roads", 0.21, 25.6, -3.1, -Math.PI / 2, { sit: true });

    // the district: office workers on the outer pavements from the start; the avenue, the
    // pedestrian street, the through-block walk and the concourse as each one opens
    const few = small ? 0.5 : 1, nn = (n) => Math.max(1, Math.round(n * few));
    walk("city", 0.16, [[-54, -37], [12, -37]], { n: nn(4), both: true }); walk("city", 0.16, [[29, 12.4], [54, 12.4]], { n: nn(3), both: true }); walk("city", 0.16, [[24, 23.6], [54, 23.6]], { n: nn(3), both: true }); walk("city", 0.16, [[-54, 12.4], [-37, 12.4], [-37, -26]], { n: nn(3), both: true });
    walk("avenue", 0.2, [[-4.4, 45], [-4.4, 23.6]], { n: nn(6), both: true }); walk("avenue", 0.2, [[0.6, 45], [0.6, 23.6]], { n: nn(6), both: true }); walk("avenue", 0.16, [[-21, 40], [-21, 45], [-5, 45], [-5, 30]], { n: nn(3), both: true });
    walk("mall", 0.17, [[-32.6, -27], [-32.6, 13]], { n: nn(6), both: true }); walk("mall", 0.17, [[-31.3, 45], [-31.3, 23], [-31.3, 13], [-31.3, -27]], { n: nn(7), both: true });
    for (let k = 0; k < 10; k += small ? 3 : 1) { const z = -23.6 + k * 3.6; stay("mall", 0.14, -35, z - 0.72, 0, { sit: true, dry: true }); if (k % 2) stay("mall", 0.14, -35, z + 0.72, Math.PI, { sit: true, dry: true }); }
    walk("passage", 0.18, [[-7.2, -52], [-7.2, -37], [8, -37]], { n: 2 });
    walk("under", -3.44, [[-42, 44.4], [42, 44.4]], { n: nn(16), both: true }); walk("under", -3.44, [[-42, 42.6], [42, 42.6]], { n: nn(8), both: true }); for (let k = 0; k < nn(12); k++) stay("under", -5.69, -36 + k * 6.3, 44.3, Math.PI);
    // the crew: helmets and high-visibility vests, in every part of the site
    walk("back-site", 0.14, [[-13, -17.4], [9.6, -17.4]], { n: nn(3), both: true }); walk("back-site", 0.14, [[-12, -21.2], [8, -21.2]], { n: nn(3), both: true }); stay("back-site", 0.12, -6.2, -21.3, -1.2); stay("back-site", 0.12, 3.2, -20.9, 2.2); stay("back-site", 0.12, 3.9, -20.7, -1.9);
    walk("lf-site", 0.14, [[-22.3, 10], [-22.3, -5]], { n: nn(3), both: true }); walk("lf-site", 0.14, [[-18.6, -5], [-18.6, 6.6]], { n: nn(2), both: true }); stay("lf-site", 0.12, -23.2, 8.8, -1.4); stay("lf-site", 0.12, -22.9, 6.2, -1.9); stay("lf-site", 0.12, -15.4, 6.2, 2.6);
    walk("lb-site", 0.14, [[-22.3, -26], [-22.3, -7]], { n: nn(3), both: true }); walk("lb-site", 0.14, [[-18.6, -7], [-18.6, -26]], { n: nn(2), both: true }); stay("lb-site", 0.12, -15.2, -20.4, -1.2); stay("lb-site", 0.12, -15.2, -14.8, -1.7);
    walk("roads-site", 0.14, [[-25, 34.8], [10, 34.8]], { n: nn(4), both: true }); walk("roads-site", 0.14, [[-25, 39], [8, 39]], { n: nn(3), both: true }); stay("roads-site", 0.12, -17.2, 41.2, -1.5); stay("roads-site", 0.12, 0.6, 42.6, 1.4); stay("roads-site", 0.12, 0.3, 40.8, 1.8);
    walk("roads-site", 0.17, [[-26, 24.35], [12, 24.35]], { n: nn(4), both: true }); walk("roads-site", 0.17, [[24.35, 12], [24.35, -26]], { n: nn(4), both: true }); stay("roads-site", 0.17, -4.6, 24.2, 0); stay("roads-site", 0.17, 24.2, 4.4, Math.PI / 2);
    // guests on the terraces and along the restaurants once they open
    walk("forecourt", 0.2, [[6.9, -14.2], [-10.9, -14.2]], { n: nn(3), both: true });
    for (const [x, z] of [[-20.2, -37.7], [-11.2, -37.7], [6.2, -37.7]]) { stay("passage", 0.12, x - 0.62, z, Math.PI / 2, { sit: true, dry: true }); stay("passage", 0.12, x + 0.62, z, -Math.PI / 2, { sit: true, dry: true }); }
    walk("mall", 0.17, [[-37.3, -25], [-37.3, 11]], { n: nn(4), both: true }); walk("mall", 0.17, [[28.4, -25], [28.4, 11]], { n: nn(4), both: true }); for (const z of [-22.8, -2.4, 9]) { stay("mall", 0.12, 28.58, z, Math.PI / 2, { sit: true, dry: true }); stay("mall", 0.12, 29.82, z, -Math.PI / 2, { sit: true, dry: true }); }
    const VESTS = [0xe8772a, 0xc8d24a, 0xe8772a, 0x3f6fa8];
    walkers.forEach((w, i) => { if (/-site$/.test(w.where)) { w.crew = true; w.wetAt = 9; w.coat = VESTS[i % 4]; w.v *= 0.8; } });
    for (const w of walkers) if (w.where === "under") w.wetAt = 9; // no umbrellas indoors

    const N = walkers.length, inst = (m) => { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; scene.add(m); return m; };
    const mat = (c, o) => noOutline(toon(c, o));
    const legG = new THREE.BoxGeometry(0.09, 0.42, 0.1); legG.translate(0, -0.21, 0);
    const parts = {
      legs: inst(new THREE.InstancedMesh(legG, mat(0x23262d), N * 2)),
      body: inst(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.155, 0.44, 8), mat(0xffffff), N)),
      head: inst(new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), mat(0xffffff), N)),
      umb: inst(new THREE.InstancedMesh(new THREE.ConeGeometry(0.46, 0.2, 10), mat(0xffffff, { side: THREE.DoubleSide }), N)),
      stick: inst(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), mat(0x1a1b1f), N)),
    };
    const col = new THREE.Color();
    walkers.forEach((w, i) => { parts.body.setColorAt(i, col.setHex(w.coat)); parts.umb.setColorAt(i, col.setHex(w.umb)); parts.head.setColorAt(i, col.setHex(w.crew ? (i % 3 ? 0xf2c21e : 0xf4f2ea) : 0xe6c3a0)); });
    const B = new THREE.Matrix4(), M = new THREE.Matrix4(), L = new THREE.Matrix4(), R = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SV = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
    const BODY = T(0, 0.64, 0), HEAD = T(0, 0.97, 0), UMB = T(0.05, 1.32, 0.06), STICK = T(0.08, 1.08, 0.05);
    function place(w) { // position and heading along the path
      let u = w.s, dir = Math.sign(w.v) || 1;
      if (w.loop) u = ((u % w.total) + w.total) % w.total;
      else { u = ((u % (2 * w.total)) + 2 * w.total) % (2 * w.total); if (u > w.total) { u = 2 * w.total - u; dir = -dir; } }
      let sg = w.segs[0]; for (const s of w.segs) if (u >= s.at) sg = s;
      const d = Math.min(sg.len, u - sg.at);
      w.x = sg.ax + sg.dx * d; w.z = sg.az + sg.dz * d; w.head = Math.atan2(sg.dx * dir, sg.dz * dir);
    }
    let wet = 0;
    return {
      gate,
      setWet(x) { wet = x; },
      update(dt) {
        walkers.forEach((w, i) => {
          const g = gate[w.where], here = ease(clamp01((g - w.th) / 0.4));
          if (here <= 0.001) { parts.body.setMatrixAt(i, ZERO); parts.head.setMatrixAt(i, ZERO); parts.umb.setMatrixAt(i, ZERO); parts.stick.setMatrixAt(i, ZERO); parts.legs.setMatrixAt(2 * i, ZERO); parts.legs.setMatrixAt(2 * i + 1, ZERO); return; }
          let swing = 0, bob = 0;
          if (w.v) { w.s += w.v * dt; place(w); const stride = w.kid ? 0.55 : 0.75, a = w.ph + (w.s / stride) * Math.PI; swing = Math.sin(a) * (w.kid ? 0.7 : 0.45); bob = Math.abs(Math.cos(a)) * (w.kid ? 0.05 : 0.025); }
          else if (!w.sit) swing = 0.06 * Math.sin(w.ph + performance.now() * 0.0007); // weight shifting from foot to foot
          P.set(w.x, w.y + bob + (w.sit ? 0.52 - 0.42 * w.size : 0), w.z); Q.setFromAxisAngle(Y, w.head); SV.setScalar(w.size * here); // seated: hips on the seat
          B.compose(P, Q, SV);
          parts.body.setMatrixAt(i, M.multiplyMatrices(B, BODY)); parts.head.setMatrixAt(i, M.multiplyMatrices(B, HEAD));
          const open = wet > w.wetAt;
          parts.umb.setMatrixAt(i, open ? M.multiplyMatrices(B, UMB) : ZERO); parts.stick.setMatrixAt(i, open ? M.multiplyMatrices(B, STICK) : ZERO);
          for (const k of [0, 1]) {
            const side = k ? 1 : -1;
            L.makeRotationX(w.sit ? -Math.PI / 2 + 0.15 : swing * side); R.makeTranslation(0.065 * side, 0.42, 0);
            parts.legs.setMatrixAt(2 * i + k, M.multiplyMatrices(B, R.multiply(L)));
          }
        });
        for (const m of Object.values(parts)) m.instanceMatrix.needsUpdate = true;
      },
    };
  })();


  // ---------- rain ----------
  const RAIN = small ? 3500 : 7000, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN * 6), rainCol = new Float32Array(RAIN * 6), rainSpeed = new Float32Array(RAIN), rr = rnd(9);
  let rainTop = 30;
  const SKY_X = 50, SKY_Z = 42; // half extents of the rain, petals, leaves and snow
  for (let i = 0; i < RAIN; i++) { const x = (rr() * 2 - 1) * SKY_X, y = rr() * rainTop, z = (rr() * 2 - 1) * SKY_Z, b = 0.55 + rr() * 0.45, len = 0.3 + rr() * 0.4; rainPos.set([x, y, z, x + 0.08, y - len, z + 0.03], i * 6); rainSpeed[i] = 16 + rr() * 6; rainCol.set([0, 0, 0, 0.74 * b, 0.82 * b, b], i * 6); }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3)); rainGeo.setAttribute("color", new THREE.BufferAttribute(rainCol, 3));
  const rainMat = noOutline(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(new THREE.LineSegments(rainGeo, rainMat));

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0x6b7fb0, 0x1a1a24, 0.9); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x9bb0ff, 0.5); moon.position.set(-45, 80, 34); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -92, right: 84, top: 92, bottom: -62, near: 1, far: 280 }); moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.04;
  scene.add(moon);
  const fillL = new THREE.DirectionalLight(0xa9b8e8, 0.55); fillL.position.set(40, 16, 52); scene.add(fillL);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 0.7); rim.position.set(-14, 34, -52); scene.add(rim);

  // ---------- stage: dark floor, far city lights ----------
  {
    const floorTex = canvasTex(512, 512, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(60,70,104,0.6)"); gr.addColorStop(0.3, "rgba(40,48,78,0.38)"); gr.addColorStop(1, "rgba(26,34,56,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
    const fl = new THREE.Mesh(new THREE.CircleGeometry(200, 64), noOutline(new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false, fog: false }))); fl.rotation.x = -Math.PI / 2; fl.position.y = -EDGE.depth - 1.1; scene.add(fl);
  }
  const dot = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.75, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, 7); g.fill(); });
  const bokeh = [], br = rnd(77), bcols = [0xffb870, 0xffd9a0, 0x8fb4ff, 0xff6a5a, 0xa8c8ff, 0xffe8c0];
  for (let i = 0; i < 70; i++) { const a = Math.PI * (0.85 + br() * 1.3), d = 140 + br() * 110; const m = new THREE.SpriteMaterial({ map: dot, color: bcols[i % 6], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }); const sp = new THREE.Sprite(m), sz = 2.4 + br() * 6; sp.scale.set(sz, sz, 1); sp.position.set(Math.cos(a) * d, -10 + br() * 60, Math.sin(a) * d); scene.add(sp); bokeh.push({ m, base: 0.06 + br() * 0.14, ph: br() * 6.28, sp: 0.15 + br() * 0.5 }); }

  // ---------- four seasons ----------
  // Each season holds for SEASON seconds and hands over to the next in FADE:
  // fog and sky light, the trees' colours, petals, falling leaves or snow.
  const SEASON = 40, FADE = 8, SEASONS = ["spring", "summer", "autumn", "winter"];
  function seasonWeights(time) {
    const i = Math.floor(time / SEASON) % 4, local = time % SEASON, w = [0, 0, 0, 0];
    const f = Math.max(0, (local - (SEASON - FADE)) / FADE), k = f * f * (3 - 2 * f);
    w[i] = 1 - k; w[(i + 1) % 4] = k;
    return w;
  }
  const flakeTex = (paint) => canvasTex(64, 64, paint);
  const petalTex = flakeTex((g) => { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(32, 32, 14, 24, 0.5, 0, 7); g.fill(); g.clearRect(28, 4, 8, 10); });
  const mapleTex = flakeTex((g) => { g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 12 : 28; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); });
  const snowTex = flakeTex((g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const FLAKE_TOP = 26;
  function flakes(count, tex, size, colors, seed) {
    const r = rnd(seed), pos = new Float32Array(count * 3), col = new Float32Array(count * 3), ph = new Float32Array(count), c = new THREE.Color();
    for (let i = 0; i < count; i++) { pos.set([(r() * 2 - 1) * SKY_X, r() * FLAKE_TOP, (r() * 2 - 1) * SKY_Z], i * 3); c.setHex(colors[Math.floor(r() * colors.length)]); col.set([c.r, c.g, c.b], i * 3); ph[i] = r() * 6.28; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = noOutline(new THREE.PointsMaterial({ map: tex, size, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, alphaTest: 0.05 }));
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    return { pos, ph, m, g, count, r };
  }
  const petals = flakes(small ? 800 : 1800, petalTex, 0.75, [0xffc8dc, 0xffb0cc, 0xfff0f4], 51);
  const leaves = flakes(small ? 700 : 1600, mapleTex, 0.85, [0xe8482a, 0xf2922a, 0xd8b02a, 0xb83a1e], 52);
  const snow = flakes(small ? 2200 : 5200, snowTex, 0.5, [0xffffff, 0xeef4ff], 53);
  function drift(f, dt, fall, sway, spin) {
    for (let i = 0; i < f.count; i++) {
      const k = i * 3; f.ph[i] += dt * spin;
      f.pos[k] += (Math.sin(f.ph[i]) * sway + 0.25 * sway) * dt; f.pos[k + 1] -= fall * dt * (0.7 + (i % 7) * 0.06); f.pos[k + 2] += Math.cos(f.ph[i] * 0.7) * sway * 0.6 * dt;
      if (f.pos[k + 1] < 0.1) { f.pos[k] = (f.r() * 2 - 1) * SKY_X; f.pos[k + 1] = FLAKE_TOP * (0.7 + f.r() * 0.3); f.pos[k + 2] = (f.r() * 2 - 1) * SKY_Z; }
      if (f.pos[k] > SKY_X) f.pos[k] = -SKY_X;
    }
    f.g.attributes.position.needsUpdate = true;
  }
  const C = (h) => new THREE.Color(h);
  const seasonFog = { spring: C(0x2c2640), summer: C(0x1a2238), autumn: C(0x2c2430), winter: C(0x323a50) };
  const seasonSky = { spring: C(0x8a7fb0), summer: C(0x6b7fb0), autumn: C(0x9a7f80), winter: C(0x9fb0d8) };
  // green crowns, the cherries and the ginkgo each turn in their own way
  const foliage = [
    [leafMats.leaf, { spring: C(0x6aa84a), summer: C(0x3d6a46), autumn: C(0xc4702e), winter: C(0x4a5a4e) }],
    [leafMats.pink, { spring: C(0xeab3c3), summer: C(0x4f8a4a), autumn: C(0xc0583a), winter: C(0x6a5a58) }],
    [leafMats.gold, { spring: C(0x9ab84a), summer: C(0x5f8a3e), autumn: C(0xe0b83a), winter: C(0x7a6a50) }],
  ];
  const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
  const mixS = (w, table, out) => { out.setRGB(0, 0, 0); SEASONS.forEach((k, i) => out.add(tmpC2.copy(table[k]).multiplyScalar(w[i]))); return out; };
  function applySeasons(dt) {
    const w = seasonWeights(t), [sp, su, au, wi] = w;
    scene.fog.color.copy(mixS(w, seasonFog, tmpC));
    hemi.color.copy(mixS(w, seasonSky, tmpC)); hemi.intensity = 0.9 + wi * 0.45;
    for (const [m, table] of foliage) mixS(w, table, m.color);
    rainMat.opacity = 0.22 * (su + sp * 0.35 + au * 0.25);
    petals.m.opacity = sp * 0.95; leaves.m.opacity = au * 0.95; snow.m.opacity = wi * 0.9;
    crowd.setWet(su + wi * 0.85 + sp * 0.4 + au * 0.35); // umbrellas: nearly all in the summer rain and the snow, some in spring and autumn
    const live = reduced ? 0.15 : 1;
    if (sp > 0.01) drift(petals, dt * live, 1.2, 1.4, 1.4);
    if (au > 0.01) drift(leaves, dt * live, 1.8, 1.8, 2.2);
    if (wi > 0.01) drift(snow, dt * live, 1.6, 0.5, 0.8);
  }

  // ---------- rendering ----------
  const outline = new OutlineEffect(renderer, { defaultThickness: 0.0032, defaultColor: [0.045, 0.05, 0.1], defaultAlpha: 0.85 });
  class ToonPass extends Pass { constructor() { super(); this.needsSwap = false; } render(r, w, read) { r.setRenderTarget(read); r.clear(); r.render(scene, camera); outline.renderOutline(scene, camera); } }
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { samples: small ? 2 : 4, type: THREE.HalfFloatType }));
  composer.addPass(new ToonPass());
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.45, 0.95);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.06; controls.enablePan = false;
  controls.maxPolarAngle = 1.45; controls.minPolarAngle = 0.2;
  controls.autoRotate = !reduced && !still; controls.autoRotateSpeed = 0.25;
  let idle;
  controls.addEventListener("start", () => { controls.autoRotate = false; clearTimeout(idle); });
  controls.addEventListener("end", () => { clearTimeout(idle); idle = setTimeout(() => { controls.autoRotate = !reduced && !still; }, 6000); });

  // ---------- state: progress and framing ----------
  let p = 0, shown = 0, layout = "desktop", t = season + 1, last = performance.now();
  const HOME = V(0.23, 0.5, 1).normalize(), HOME_AZ = Math.atan2(HOME.x, HOME.z), SWAY = 0.5; // a little low, like a skyline
  camera.position.set(30, 60, 120); controls.target.set(0, 10, 0);
  const builtTop = (x) => { const q = Math.min(1, x), n = q * FLOORS, i = Math.floor(n); return Math.min(TOP_Y, floorY(Math.min(FLOORS, i)) + (n - i) * floorH(Math.min(FLOORS - 1, i))); };
  const craneTop = (q, lift) => Math.max(lift + 12, builtTop(q) + lift);
  const sceneTop = (q) => Math.max(craneTop(q, cranes[0].lift) + 6, q >= 0.999 ? TOP_Y + LANTERN_H + 8 : 0);
  // camera fit: the front edge of the model at the foot of the frame, the crane or the lantern at the top
  function fitFor(q) {
    const h = sceneTop(q) + 3, portrait = camera.aspect < 0.9, tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const sn = HOME.y, cs = Math.hypot(HOME.x, HOME.z), top = Math.max(h - (q >= 0.999 ? 6 : 3), 40);
    // each point as [height in the picture, distance towards the camera], seen from HOME
    const hi = [top * cs + 6.5 * sn, top * sn - 6.5 * cs], lo = [-EDGE.depth * 0.9 * cs - EDGE.z1 * sn, EDGE.z1 * cs - EDGE.depth * sn];
    const mHi = portrait ? 0.62 : 0.82, mLo = portrait ? 0.8 : 1.02; // how much of the half frame each may use; the top leaves room for the header
    let dist = (hi[0] - lo[0] + hi[1] * tv * mHi + lo[1] * tv * mLo) / (tv * (mHi + mLo));
    if (portrait) { // upright screens frame the block and let the district run off both sides
      const block = Math.max((((h + 6.2) / 2) * 1.08) / tv, (S * 0.5) / (tv * camera.aspect)) + S * 0.2;
      dist = Math.max(Math.min(dist, block * 1.12), block);
    }
    return { ty: (hi[0] - (dist - hi[1]) * tv * mHi) / cs, dist, cx: 0, cz: 0 };
  }
  let fit = fitFor(p);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h);
    camera.aspect = w / h; camera.fov = w / h < 1 ? 46 : 30;
    if (layout === "desktop" && w / h > 1.25) camera.setViewOffset(w, h, -w * 0.13, 0, w, h);
    else if (w / h < 0.9) camera.setViewOffset(w, h, 0, h * 0.16, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix(); district.setFov(camera.fov);
  }
  new ResizeObserver(resize).observe(canvas); resize();

  const _v = new THREE.Vector3();
  let workB = bnd(0);
  function applyProgress(x) {
    const q = Math.min(1, x), n = q * FLOORS, done = Math.floor(n), frac = n - done;
    const topped = q >= 0.999;
    for (let i = 0; i < FLOORS; i++) {
      const f = floors[i], placed = i < done || (i === done && frac > 0.02);
      f.grp.visible = placed;
      if (!placed) continue;
      const age = topped ? 99 : done - 1 - i;
      f.frame.scale.y = i === done ? Math.max(0.05, Math.min(1, frac * 1.3)) : 1;
      f.deck.visible = i < done;
      f.glass.visible = age >= 2; // glazing climbs a few floors behind the frame, lights behind that
      if (f.extra) f.extra.visible = i === 0 || i < done;
      f.lit.visible = age >= 4;
      f.litMat.opacity = age >= 4 ? Math.min(1, 0.35 + (age - 4) * 0.1) * (topped ? 1 : 0.9) : 0;
    }
    const workY = builtTop(q), wi = Math.min(FLOORS - 1, done);
    workB = bnd(wi);
    coreMesh.scale.y = Math.max(0.3, workY + (topped ? 1.6 : 1.2)); coreMesh.position.y = coreMesh.scale.y / 2 + 0.14;
    net.visible = !topped && q > 0.05; net.position.y = Math.max(0.14, workY - NET_H + 0.8);
    const sx = (workB.x1 - workB.x0 + 1.4) / NW, sz = (workB.z1 - workB.z0 + 1.4) / ND; net.scale.set(sx, 1, sz);
    const glazed = topped ? GLASS_H : Math.max(0, floorY(Math.max(1, done - 2)) - GLASS_Y); // the curtain wall trails the frame by two floors
    const finH = topped ? GLASS_H + LANTERN_H : glazed;
    fins.visible = finH > 0.05; fins.scale.y = Math.max(0.001, finH);
    refl.visible = glazed > 0.05; refl.scale.y = Math.max(0.001, glazed); reflTex.repeat.y = Math.max(0.001, glazed) / GLASS_H;
    crown.visible = topped; crown.position.y = TOP_Y;
    banner.visible = topped && x <= 1.0001; banner.position.set(BCX, TOP_Y - FH * 1.6, BZ1 + 0.64);
    cranes[0].flag.visible = topped;
    deckLight.position.set(BCX, workY + 1.6, workB.z1 - 1.5); deckLight.intensity = topped ? 0 : 46;
    deckHalos.forEach((s, k) => { s.position.set(k ? workB.x1 - 0.5 : workB.x0 + 0.5, workY + 1.4, workB.z1 - 0.4); s.visible = !topped; });
    weldHalo.visible = !topped;
    for (const c of cranes) {
      const nseg = Math.ceil((craneTop(q, c.lift) - FOOT_Y) / SEG);
      c.mast.forEach((m, i) => (m.visible = i < nseg));
      c.top.position.set(c.cx, FOOT_Y + nseg * SEG, c.cz);
      c.ties.forEach(({ t: tt, k }) => (tt.visible = k < done - 1));
    }
    rainTop = Math.max(30, sceneTop(q) + 6);
    works.progress(q);
    applyOvertime(Math.max(0, x - 1));
  }
  applyProgress(shown);

  function frame(now) {
    // never negative: a frame time from before start-up would wind the clock back
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt;
    const live = reduced ? 0.15 : 1;
    if (Math.abs(p - shown) > 1e-4) { shown += (p - shown) * Math.min(1, dt * 3); if (Math.abs(p - shown) < 1e-4) shown = p; applyProgress(shown); }
    const want = fitFor(shown), k2 = Math.min(1, dt * 2);
    fit.ty += (want.ty - fit.ty) * k2; fit.dist += (want.dist - fit.dist) * k2; fit.cx += (want.cx - fit.cx) * k2; fit.cz += (want.cz - fit.cz) * k2;
    _v.set(fit.cx, fit.ty, fit.cz); controls.target.lerp(_v, k2);
    const off = camera.position.clone().sub(controls.target), cur = off.length(), goal = fit.dist;
    if (Math.abs(cur - goal) > 0.01) camera.position.copy(controls.target).add(off.multiplyScalar(1 + (goal / cur - 1) * Math.min(1, dt * 2.5)));
    controls.minDistance = fit.dist * 0.4; controls.maxDistance = fit.dist * 1.35;
    scene.fog.near = fit.dist * 0.8; scene.fog.far = fit.dist * 2.4;
    // rain
    for (let i = 0; i < RAIN; i++) { const k = i * 6, dy = rainSpeed[i] * dt * live; rainPos[k + 1] -= dy; rainPos[k + 4] -= dy; rainPos[k] += dy * 0.12; rainPos[k + 3] += dy * 0.12; if (rainPos[k + 4] < 0) { const y = rainTop * (0.6 + rr() * 0.4), x = (rr() * 2 - 1) * SKY_X, z = (rr() * 2 - 1) * SKY_Z; rainPos[k] = x; rainPos[k + 1] = y; rainPos[k + 2] = z; rainPos[k + 3] = x + 0.08; rainPos[k + 4] = y - 0.5; rainPos[k + 5] = z + 0.03; } }
    rainGeo.attributes.position.needsUpdate = true;
    lamps.forEach((b) => b.m.material.color.setHex(Math.sin(t * 3 - b.ph) > 0 ? 0xff3020 : 0x3a0a08));
    const blink = Math.sin(t * 2.2) > 0.2;
    blinkers.forEach(({ m, h }) => { m.material.color.setHex(blink ? 0xff2a1a : 0x3a0a08); h.visible = blink; });
    // signals and traffic
    const ph = phaseAt(t), cc = [0x2aff8a, 0xffc02a, 0xff3a3a];
    signals.forEach(({ ls, axis }) => { const st = ph[axis]; ls.forEach((m, k) => m.material.color.setHex(k === st ? cc[k] : 0x151515)); });
    for (const ln of lanes) {
      const go = ph[ln.axis] === 0, d = ln.d, [s0, s1] = ln.span, order = ln.cars.slice().sort((a, b) => d * (b.pos - a.pos));
      order.forEach((c, i) => {
        let np = c.pos + d * c.v * dt * live;
        for (const stop of ln.stops) { const rel = d * (c.pos - stop); if (!go && rel <= 0 && rel > -10) np = d > 0 ? Math.min(np, stop) : Math.max(np, stop); }
        if (i > 0) { const lead = order[i - 1].pos; if (d * (lead - c.pos) > 0) np = d > 0 ? Math.min(np, lead - 3) : Math.max(np, lead + 3); }
        if (np > s1 + 2 && d > 0) np = s0 - 2; else if (np < s0 - 2 && d < 0) np = s1 + 2;
        c.pos = np;
        placeCar(c); c.g.visible = c.pos > s0 + 1.1 && c.pos < s1 - 1.1;
      });
    }
    // cranes slew between the tower and the yard; trolley runs; hook goes down to its pick
    const workY = builtTop(shown), topped = shown >= 0.999;
    for (const c of cranes) {
      const sw = Math.sin(((t * 0.05 + c.phase / 6.283) % 1) * Math.PI * 2);
      c.top.rotation.y = c.rot0 + sw * c.amp;
      const tx = -c.jl * 0.42 - (1 - Math.abs(sw)) * c.jl * 0.33; c.trolley.position.x = tx;
      const yardness = clamp01(sw * c.yardSign), target = workY + 2.4 + (2.6 - (workY + 2.4)) * yardness;
      const drop = Math.max(1.6, Math.min(c.top.position.y - 1.5, c.top.position.y + 0.5 - target));
      c.hookLine.scale.y = drop; c.hookLine.position.set(tx, 0.5 - drop / 2, 0);
      c.hook.position.set(tx, 0.5 - drop - 0.25, 0); c.load.position.set(tx, 0.5 - drop - 0.8, 0); c.load.rotation.y = Math.sin(t * 0.6 + c.phase) * 0.3;
      c.load.visible = !topped;
    }
    if (cranes[0].flag) cranes[0].flag.rotation.y = Math.sin(t * 2.4) * 0.25;
    // welding sparks on the working floor
    if (!topped) {
      const sp = [[workB.x0, workB.z1], [(workB.x0 + workB.x1) / 2, workB.z1], [workB.x1, (workB.z0 + workB.z1) / 2], [workB.x0, workB.z0]][Math.floor(t * 0.4) % 4], burst = Math.sin(t * 9) > 0.3, y = workY + 0.35;
      weldHalo.position.set(sp[0], y, sp[1]); weldHalo.material.opacity = burst ? 0.9 : 0.15;
      for (let i = 0; i < SPARKS; i++) {
        sparkLife[i] -= dt;
        if (sparkLife[i] <= 0 && burst) { sparkLife[i] = 0.4 + sr() * 0.5; sparkPos.set([sp[0], y, sp[1]], i * 3); sparkVel.set([(sr() - 0.5) * 3.6, 0.8 + sr() * 2.2, (sr() - 0.5) * 3.6], i * 3); }
        if (sparkLife[i] > 0) { sparkVel[i * 3 + 1] -= 9 * dt; for (let a = 0; a < 3; a++) sparkPos[i * 3 + a] += sparkVel[i * 3 + a] * dt; } else sparkPos[i * 3 + 1] = -100;
      }
    } else for (let i = 0; i < SPARKS; i++) sparkPos[i * 3 + 1] = -100;
    sparkGeo.attributes.position.needsUpdate = true;
    crowd.update(dt * live);
    works.update(dt * live); district.update(dt * live, controls.getAzimuthalAngle());
    reflTex.offset.x = controls.getAzimuthalAngle() * 0.22; // the reflection slides as the view turns, as real glass does
    if (amen[0].g.visible) bubblers.forEach(({ j, ph: q }) => { const hh = 0.35 + 0.2 * Math.sin(t * 2.6 + q); j.scale.y = hh; j.position.y = 0.53 + hh / 2; });
    // lantern and facade lighting: warm, steady, a slow breath at most
    const lit = shown >= 0.999 ? 0.42 + 0.4 * show.e : 0;
    lanternM.opacity = lit * (0.94 + 0.06 * Math.sin(t * 0.8)); lanternHalo.material.opacity = lit * 0.35;
    show.upM.opacity = 0.55 * show.e; show.lineM.opacity = 0.7 * show.e;
    noticeMat.color.setScalar(Math.sin(t * 37) > 0.99 || t % 13 > 12.9 ? 0.72 : 0.9); // light box: steady with the odd stutter
    applySeasons(dt);
    if (controls.autoRotate) { const az = controls.getAzimuthalAngle(); if (az > HOME_AZ + SWAY && controls.autoRotateSpeed < 0) controls.autoRotateSpeed = 0.25; if (az < HOME_AZ - SWAY && controls.autoRotateSpeed > 0) controls.autoRotateSpeed = -0.25; }
    controls.update();
    for (const b of bokeh) b.m.opacity = b.base * (0.7 + 0.3 * Math.sin(t * b.sp + b.ph));
    composer.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  {
    const f = fitFor(shown); fit = { ...f }; controls.target.set(f.cx, f.ty, f.cz);
    camera.position.copy(controls.target).addScaledVector(HOME, f.dist);
  }
  onReady && onReady();
  return {
    setProgress(q) { p = Math.max(0, Math.min(2, q)); },
    snapProgress(q) { p = shown = Math.max(0, Math.min(2, q)); applyProgress(shown); const f = fitFor(shown); fit = { ...f }; controls.target.set(f.cx, f.ty, f.cz); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, f.dist); },
    setLayout(l) { layout = l; resize(); },
    home() { camera.position.copy(controls.target).addScaledVector(HOME, fit.dist); },
    floors: FLOORS,
    overtimeNames,
  };
}
