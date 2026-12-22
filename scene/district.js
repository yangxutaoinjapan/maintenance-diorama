// The business district round the tower.
// The original 56 x 56 block stays as it is in the middle; this file adds the city it
// belongs to: a full street grid, neighbours that share one 31 m street wall with towers
// set back above it, a pedestrian street, a ginkgo avenue on the tower's axis, and the
// underground concourse and railway, seen where the model is cut along the front.
// 1 unit is about 2 m. Everything is merged by material, so the whole district is a
// few dozen meshes. `kit` carries the helpers and materials of scene/tower.js.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const EDGE = { x0: -56, x1: 56, z0: -54, z1: 46, depth: 8.2 };
const EAVE = 15.5; // the 31 m (100 shaku) cornice line shared by every block

export function buildDistrict(kit) {
  const { scene, small, toon, glow, fine, noOutline, canvasTex, repeatTex, rnd, forest, haloTex, V, T, M, blinkers } = kit;
  const root = new THREE.Group(); root.name = "district"; scene.add(root);
  const clamp01 = (x) => Math.max(0, Math.min(1, x)), ease = (x) => x * x * (3 - 2 * x);

  // ---------- collecting geometry by material ----------
  const bag = () => { const m = new Map(); return {
    put(mat, g) { if (!m.has(mat)) m.set(mat, []); m.get(mat).push(g.index ? g.toNonIndexed() : g); },
    box(mat, x0, x1, y0, y1, z0, z1) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); this.put(mat, g); },
    cyl(mat, x, y0, z, rt, rb, h, seg = 10) { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y0 + h / 2, z); this.put(mat, g); },
    // a ground slab whose texture keeps its real-world size
    tile(mat, unit, x0, x1, z0, z1, y0, y1) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), p = g.attributes.position, uv = g.attributes.uv; g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / unit, p.getZ(i) / unit); this.put(mat, g); },
    build(parent, shadow = true) { const out = []; for (const [mat, l] of m) { const me = new THREE.Mesh(mergeGeometries(l), mat); me.castShadow = shadow && !mat.isMeshBasicMaterial; me.receiveShadow = shadow; parent.add(me); out.push(me); } return out; },
  }; };
  const ground = bag(), city = bag(), roofB = bag();
  // soft light pools and lamp glows: one Points object per group instead of a sprite each
  // (a point's size is in screen terms, so it follows the camera's field of view: setFov)
  const glowMs = [];
  function glows(parent, list, size, color, opacity) { const g = new THREE.BufferGeometry().setFromPoints(list.map((p) => V(...p))); const m = noOutline(new THREE.PointsMaterial({ map: haloTex, size, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glowMs.push([m, size]); const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); return m; }

  // ---------- materials: one restrained family for the whole district ----------
  const stoneA = toon(0xb9ad98), stoneB = toon(0x9d978c), stoneC = toon(0x83796c), darkStone = toon(0x35343a), roofM = toon(0x3c4049), louvre = toon(0x59606c), trim = fine(toon(0xcfc4a8), 0.4), silver = fine(toon(0xaab4c2), 0.25), bronze = fine(toon(0x8d765c), 0.25), paleFin = fine(toon(0xd2cab6), 0.25);
  const BAYS = 16, ROWS = 8, BAY = 1.6, FLOOR = 1.75; // one facade tile covers 25.6 x 14 units
  const TK = small ? 0.5 : 1; // half-size facade textures on phones
  const facade = (seed, paint) => repeatTex(canvasTex(1024 * TK, 512 * TK, (g) => { g.scale(TK, TK); paint(g, 1024, 512, rnd(seed), 1024 / BAYS, 512 / ROWS); }));
  // glass: calm blue-grey or bronze panes, spandrel at each slab
  const glassMap = (a, b, sp, seed) => facade(seed, (g, w, h, r, bw, fh) => { for (let f = 0; f < ROWS; f++) { const y = f * fh, gr = g.createLinearGradient(0, y, 0, y + fh); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, y, w, fh); for (let i = 0; i < BAYS * 2; i++) { g.fillStyle = `rgba(190,210,240,${r() * 0.07})`; g.fillRect((i * bw) / 2, y, bw / 2, fh); } g.fillStyle = sp; g.fillRect(0, y + fh * 0.82, w, fh * 0.18); } for (let i = 0; i <= BAYS * 2; i++) { g.fillStyle = "rgba(150,165,188,.5)"; g.fillRect((i * bw) / 2 - 1, 0, 2, h); } });
  // lit offices: few, in runs, brightest at the ceiling, so the neighbours stay quieter than the new tower
  const litMap = (seed, share) => facade(seed, (g, w, h, r, bw, fh) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); for (let f = 0; f < ROWS; f++) { let on = r() < share, warm = r() < 0.8; for (let i = 0; i < BAYS; i++) { if (r() < 0.3) { on = r() < share; warm = r() < 0.8; } if (!on) continue; const y = f * fh, gr = g.createLinearGradient(0, y, 0, y + fh * 0.82); if (warm) { gr.addColorStop(0, "#d8b98a"); gr.addColorStop(1, "#5c4932"); } else { gr.addColorStop(0, "#a9b7cc"); gr.addColorStop(1, "#46505f"); } g.fillStyle = gr; g.fillRect(i * bw + 3, y + 2, bw - 6, fh * 0.8 - 2); g.fillStyle = "#000"; g.fillRect(i * bw + bw / 2 - 1, y, 2, fh); } } });
  // stone: between the piers the glass runs from floor to floor behind a dark spandrel, so the wall reads as tall strips
  const stoneMap = (stone, seed) => facade(seed, (g, w, h, r, bw, fh) => { g.fillStyle = stone; g.fillRect(0, 0, w, h); for (let i = 0; i < BAYS; i++) { g.fillStyle = "#1b2230"; g.fillRect(i * bw + 9, 0, bw - 18, h); for (let f = 0; f < ROWS; f++) { const y = f * fh, gr = g.createLinearGradient(0, y, 0, y + fh * 0.78); gr.addColorStop(0, "#3d5170"); gr.addColorStop(1, "#253247"); g.fillStyle = gr; g.fillRect(i * bw + 9, y, bw - 18, fh * 0.78); g.fillStyle = "rgba(170,182,200,.45)"; g.fillRect(i * bw + 9, y + fh * 0.78, bw - 18, 2); } g.fillStyle = "rgba(150,162,182,.55)"; g.fillRect(i * bw + bw / 2 - 1, 0, 2, h); } });
  const stoneLit = (seed, share) => facade(seed, (g, w, h, r, bw, fh) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); for (let f = 0; f < ROWS; f++) { let on = r() < share, warm = r() < 0.85; for (let i = 0; i < BAYS; i++) { if (r() < 0.34) { on = r() < share; warm = r() < 0.85; } if (!on) continue; const y = f * fh, gr = g.createLinearGradient(0, y, 0, y + fh * 0.78); if (warm) { gr.addColorStop(0, "#dfbd8c"); gr.addColorStop(1, "#5a462e"); } else { gr.addColorStop(0, "#a9b7cc"); gr.addColorStop(1, "#434d5c"); } g.fillStyle = gr; g.fillRect(i * bw + 9, y + 1, bw - 18, fh * 0.78 - 1); g.fillStyle = "#000"; g.fillRect(i * bw + bw / 2 - 1, y, 2, fh); } } });
  const skin = (map, em, k) => toon(0xffffff, { map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: k });
  const SKIN = {
    blue: skin(glassMap("#4a6284", "#2a3b55", "#1b2433", 11), litMap(12, 0.3), 0.62),
    bronze: skin(glassMap("#6a5f58", "#3b3634", "#262225", 13), litMap(14, 0.28), 0.62),
    grid: skin(stoneMap("#a59b89", 15), stoneLit(16, 0.24), 0.62),
    hotel: skin(stoneMap("#8d8478", 17), stoneLit(18, 0.34), 0.66),
  };
  const BASE = { a: skin(stoneMap("#b9ad98", 21), stoneLit(22, 0.24), 0.6), b: skin(stoneMap("#9d978c", 23), stoneLit(24, 0.2), 0.6), c: skin(stoneMap("#83796c", 25), stoneLit(26, 0.24), 0.6) };
  const BASE_STONE = { a: stoneA, b: stoneB, c: stoneC };
  // ground-floor shops: warm windows with displays and dark fascia, no signs
  const shopM = glow(0xffffff, { map: repeatTex(canvasTex(1024, 128, (g, w, h) => { const r = rnd(31), n = 8, bw = w / n; g.fillStyle = "#15161b"; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const c = [["#d9b88a", "#7a5a38"], ["#cfae86", "#6b4f36"], ["#c9b79a", "#665848"], ["#b9a07c", "#5c4632"]][Math.floor(r() * 4)], gr = g.createLinearGradient(0, 22, 0, h); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(i * bw + 8, 22, bw - 16, h - 28); g.fillStyle = "rgba(30,20,14,.6)"; for (let k = 0; k < 5; k++) { const x = i * bw + 14 + r() * (bw - 40), hh = 14 + r() * 40; g.fillRect(x, h - 8 - hh, 7 + r() * 10, hh); } g.fillStyle = "#15161b"; g.fillRect(i * bw + bw * 0.5 - 1.5, 22, 3, h - 28); } })) });
  const corniceM = glow(0xffdfae, { transparent: true, opacity: 0.12 }), crownM = glow(0xffe6c2, { transparent: true, opacity: 0.1 });

  // ---------- plans and walls ----------
  function plan(x0, x1, z0, z1, r = 0, seg = 4, bow = 0) { // rectangle, optionally rounded (seg 1 = chamfered) or bowed on the long street side
    const pts = [], corner = (cx, cz, a0) => { if (!r) { pts.push([cx, cz]); return; } for (let k = 0; k <= seg; k++) { const a = a0 + (k / seg) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
    corner(x1 - r, z1 - r, 0);
    if (bow) for (let k = 1; k < 10; k++) { const f = k / 10; pts.push([x1 - r + (x0 + r - (x1 - r)) * f, z1 + Math.sin(f * Math.PI) * bow]); }
    corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI); corner(x1 - r, z0 + r, Math.PI * 1.5);
    return pts;
  }
  const inset = (pts, d) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length; let wx = 0, wz = 0; for (const p of pts) { wx = Math.max(wx, Math.abs(p[0] - cx)); wz = Math.max(wz, Math.abs(p[1] - cz)); } return pts.map(([x, z]) => [cx + (x - cx) * (1 - d / wx), cz + (z - cz) * (1 - d / wz)]); };
  function walls(pts, y0, y1, { uw = BAYS * BAY, vh = ROWS * FLOOR, u0 = 0, v0 = 0 } = {}) { // outward faces round a closed plan, texture running on round the corners
    const P = [], N = [], U = []; let s = 0;
    for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], l = Math.hypot(bx - ax, bz - az), n = [(bz - az) / l, 0, -(bx - ax) / l]; if (l < 1e-4) continue;
      const a = u0 + s / uw, b = u0 + (s + l) / uw, lo = v0, hi = v0 + (y1 - y0) / vh;
      P.push(ax, y0, az, bx, y1, bz, bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz); for (let k = 0; k < 6; k++) N.push(...n); U.push(a, lo, b, hi, b, lo, a, lo, a, hi, b, hi); s += l; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); return g;
  }
  function cap(pts, y) { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
  const ring = (B, mat, pts, y0, y1, out = 0) => { const p = out ? inset(pts, -out) : pts; B.put(mat, walls(p, y0, y1)); B.put(mat, cap(p, y1)); };
  // points every `step` along the outline, with the outward normal
  function along(pts, step, f) { for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], l = Math.hypot(bx - ax, bz - az); if (l < step * 0.6) { if (l > 0.3) f(ax, az, (bz - az) / l, -(bx - ax) / l); continue; } const n = Math.round(l / step); for (let k = 0; k < n; k++) f(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, (bz - az) / l, -(bx - ax) / l); } }
  const post = (B, mat, x, z, nx, nz, w, d, y0, y1, out = 0) => { const g = new THREE.BoxGeometry(w, y1 - y0, d); g.rotateY(Math.atan2(nx, nz)); g.translate(x + nx * out, (y0 + y1) / 2, z + nz * out); B.put(mat, g); };

  // ---------- ground: full street grid ----------
  const { asphalt, walk, lawn, plaza } = T;
  const asphM = toon(0xffffff, { map: asphalt }), walkM = toon(0xffffff, { map: walk }), lawnM = toon(0xffffff, { map: lawn }), plazaM = toon(0xffffff, { map: plaza });
  const { x0: X0, x1: X1, z0: Z0, z1: Z1, depth: DP } = EDGE;
  for (const [a, b, c, d] of [[X0, -36, 14, 22], [28, X1, 14, 22], [14, 22, Z0, -36], [14, 22, 28, Z1], [X0, X1, -36, -28]]) ground.tile(asphM, 10, a, b, c, d, -0.06, 0);
  ground.tile(asphM, 10, -36, -28, 14, 22, -0.06, 0);
  // blocks: granite right up to the buildings
  const PLOTS = [[X0, -36, Z0, -36], [-28, 14, Z0, -36], [22, X1, Z0, -36], [X0, -36, -28, 14], [28, X1, -28, 14], [X0, -36, 22, Z1], [28, X1, 22, Z1], [22, 28, 28, Z1]];
  for (const [a, b, c, d] of PLOTS) ground.tile(plazaM, 6, a, b, c, d, -0.06, 0.16);
  const kerbM = toon(0xb4b6bc), paintM = toon(0xe8e8e0), yelM = toon(0xe8b54a);
  for (const [a, b, c, d] of [[X0, -36, 13.94, 14.06], [28, X1, 13.94, 14.06], [X0, -36, 21.94, 22.06], [28, X1, 21.94, 22.06], [13.94, 14.06, Z0, -36], [21.94, 22.06, Z0, -36], [13.94, 14.06, 28, Z1], [21.94, 22.06, 28, Z1], [X0, 14, -36.06, -35.94], [22, X1, -36.06, -35.94], [X0, 14, -28.06, -27.94], [22, X1, -28.06, -27.94], [-36.06, -35.94, Z0, 14], [-36.06, -35.94, 22, Z1], [-28.06, -27.94, Z0, -36], [-28.06, -27.94, -28, 14], [-28.06, -27.94, 28, Z1]]) ground.box(kerbM, a, b, 0, 0.19, c, d);
  const P2 = (a, b, c, d, m = paintM) => ground.box(m, a, b, 0.001, 0.013, c, d);
  for (const dd of [-0.16, 0.16]) { for (const [a, b] of [[X0, -28.6], [28, X1]]) P2(a, b, 18 + dd - 0.06, 18 + dd + 0.06, yelM); P2(X0, 13.4, -32 + dd - 0.06, -32 + dd + 0.06, yelM); P2(22.6, X1, -32 + dd - 0.06, -32 + dd + 0.06, yelM); for (const [a, b] of [[Z0, -36.6], [28, Z1]]) P2(18 + dd - 0.06, 18 + dd + 0.06, a, b, yelM); }
  for (const l of [-34, -30]) for (let s = X0 + 1; s < X1 - 2; s += 3.2) if (s < 10 || s > 25) P2(s, s + 1.6, l - 0.06, l + 0.06);
  for (const l of [16, 20]) { for (const [a, b] of [[X0 + 1, -29], [28.6, X1 - 2]]) for (let s = a; s < b; s += 3.2) P2(s, s + 1.6, l - 0.06, l + 0.06); for (const [a, b] of [[Z0 + 1, -41], [28.6, Z1 - 2]]) for (let s = a; s < b; s += 3.2) P2(l - 0.06, l + 0.06, s, s + 1.6); }
  for (let i = 0; i < 11; i++) { const s = 14.35 + i * 0.7; P2(s - 0.2, s + 0.2, -39, -36.6); P2(s - 0.2, s + 0.2, -27.4, -25); const q = -35.6 + i * 0.7; P2(11.2, 13.6, q - 0.2, q + 0.2); P2(22.4, 24.8, q - 0.2, q + 0.2); P2(q - 0.2, q + 0.2, 11.4, 13.6); P2(q - 0.2, q + 0.2, 22.4, 24.6); }

  // ---------- the cut through the ground: concourse and railway under the front edge ----------
  const strataM = toon(0xffffff, { map: T.strata }), edgeC = toon(0x565b66), conc = toon(0x8f949c), ZC = Z1 - 5;
  { const sd = (g) => { const p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 4, 1 + p.getY(i) / DP); return g; };
    const bx = (a, b, y0, y1, c, d) => { const g = new THREE.BoxGeometry(b - a, y1 - y0, d - c); g.translate((a + b) / 2, (y0 + y1) / 2, (c + d) / 2); ground.put(strataM, sd(g)); };
    bx(X0, X1, -DP, -0.07, Z0, ZC); bx(X0, -44, -DP, -0.07, ZC, Z1); bx(44, X1, -DP, -0.07, ZC, Z1); bx(-44, 44, -DP, -7.2, ZC, Z1);
    ground.box(edgeC, -44, 44, -1.0, -0.07, ZC, Z1); ground.box(edgeC, -44, 44, -3.9, -3.5, ZC, Z1); ground.box(edgeC, -44.05, 44.05, -7.25, -6.95, ZC, Z1 + 0.05);
    ground.box(toon(0x111214), X0 - 0.5, X1 + 0.5, -DP - 1.0, -DP - 0.86, Z0 - 0.5, Z1 + 0.5); ground.box(toon(0x4e3020), X0 - 0.4, X1 + 0.4, -DP - 0.86, -DP, Z0 - 0.4, Z1 + 0.4); ground.box(toon(0xc9a45a), X0 - 0.06, X1 + 0.06, -DP, -DP + 0.05, Z0 - 0.06, Z1 + 0.06); }
  const under = new THREE.Group(); root.add(under);
  const shopWall = glow(0xffffff, { map: repeatTex(canvasTex(1024, 64, (g, w, h) => { const r = rnd(33); g.fillStyle = "#8d7a60"; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = i * 128; g.fillStyle = ["#caa878", "#b79a72", "#c4b290", "#a98a62"][i % 4]; g.fillRect(x + 6, 14, 116, 50); g.fillStyle = "#4a3a2a"; g.fillRect(x + 6, 6, 116, 8); g.fillStyle = "rgba(50,34,20,.55)"; for (let k = 0; k < 6; k++) g.fillRect(x + 10 + r() * 100, 40 - r() * 14, 5 + r() * 9, 30); } })), color: 0x3a3a3a });
  const platWall = glow(0x2f3a4a), ceilL = glow(0xfff0d8), floorB1 = glow(0xffffff), floorB2 = glow(0x4a5260);
  { const B = bag(); const wall = (mat, y0, y1, uw) => { const g = new THREE.PlaneGeometry(88, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (88 / uw)); g.translate(0, (y0 + y1) / 2, ZC + 0.05); B.put(mat, g); };
    wall(shopWall, -3.5, -1.0, 40); wall(platWall, -6.95, -3.9, 40);
    B.box(floorB1, -44, 44, -3.5, -3.44, ZC, Z1); B.box(floorB2, -44, 44, -6.95, -5.7, Z1 - 2.1, Z1 - 0.02); // platform in front, track behind it
    for (const [y, z] of [[-1.06, ZC + 1.6], [-1.06, Z1 - 1.0], [-3.96, Z1 - 1.0]]) B.box(ceilL, -43.6, 43.6, y - 0.05, y, z - 0.07, z + 0.07);
    for (let x = -42; x <= 42; x += 6) { B.box(conc, x - 0.2, x + 0.2, -3.5, -1.0, Z1 - 1.3, Z1 - 0.9); B.box(conc, x - 0.2, x + 0.2, -5.7, -3.9, Z1 - 1.3, Z1 - 0.9); }
    B.box(yelM, -44, 44, -5.7, -5.68, Z1 - 2.0, Z1 - 1.8); B.build(under, false); }
  // the train: six silver cars with one quiet stripe, instanced; a car is hidden once it is inside the solid ground
  const trainParts = [], CARS = 6, carAt = new THREE.Matrix4();
  { const B = bag(), body = noOutline(toon(0xc3cad3, { emissive: 0x6a7078, emissiveIntensity: 0.18 })), stripe = noOutline(toon(0x2f6b5a, { emissive: 0x2f6b5a, emissiveIntensity: 0.4 })), win = glow(0xe9d3a8);
    B.box(body, -4.9, 4.9, -6.6, -4.6, ZC + 0.6, ZC + 2.4); B.box(stripe, -4.9, 4.9, -5.95, -5.78, ZC + 0.6, ZC + 2.42); for (let i = 0; i < 6; i++) B.box(win, -4.4 + i * 1.55, -3.3 + i * 1.55, -5.55, -4.95, ZC + 2.4, ZC + 2.43);
    const tmp = new THREE.Group(); for (const me of B.build(tmp, false)) { const im = new THREE.InstancedMesh(me.geometry, me.material, CARS); im.frustumCulled = false; im.castShadow = im.receiveShadow = false; under.add(im); trainParts.push(im); } }
  function placeTrain(x) { for (let k = 0; k < CARS; k++) { const cx = x + (k - (CARS - 1) / 2) * 10; if (Math.abs(cx) > 50) carAt.makeScale(0, 0, 0); else carAt.makeTranslation(cx, 0, 0); for (const im of trainParts) im.setMatrixAt(k, carAt); } for (const im of trainParts) im.instanceMatrix.needsUpdate = true; }

  // ---------- neighbours ----------
  const towers = []; // each shaft can duck to its podium when it stands between the camera and the site
  const treeF = forest(), washPts = [], lampPts = [];
  function podium(x0, x1, z0, z1, tone, h = EAVE, seed = 0) {
    const p = plan(x0, x1, z0, z1, 0.9, 1), st = BASE_STONE[tone], G0 = 2.7;
    city.put(shopM, walls(inset(p, 0.35), 0.5, G0, { uw: 25.6, vh: 2.2, u0: seed * 0.125 })); // shops behind the piers
    ring(city, darkStone, p, 0.1, 0.5, 0.05);
    city.put(BASE[tone], walls(p, G0, h - 1.0, { u0: seed / 16, v0: 0 }));
    along(p, 3.2, (x, z, nx, nz) => { post(city, st, x, z, nx, nz, 0.62, 0.42, 0.5, h - 1.0, 0.1); if (nz > 0.5 || nx * x < 0) washPts.push([x + nx * 0.7, 3.4, z + nz * 0.7]); }); // giant-order piers
    ring(city, st, p, G0 - 0.12, G0 + 0.3, 0.28); ring(city, st, p, h - 1.0, h, 0.12); ring(city, trim, p, h - 0.22, h, 0.42);
    city.put(corniceM, walls(inset(p, -0.3), h - 0.42, h - 0.24));
    city.put(roofM, cap(p, h + 0.02));
    // roof garden along the edge
    const q = inset(p, 1.0); along(q, 3.4, (x, z) => { const sh = new THREE.IcosahedronGeometry(0.62, 0); sh.scale(1, 0.8, 1); sh.translate(x, h + 0.75, z); roofB.put(M.shrub, sh); }); ring(city, M.hedge, inset(p, 0.75), h, h + 0.32); city.put(roofM, cap(inset(p, 1.5), h + 0.34));
    return p;
  }
  function shaft(name, pts, h, kind, o = {}) {
    const g = new THREE.Group(), B = bag(), y0 = EAVE, n = Math.round((h - y0) / FLOOR), top = y0 + n * FLOOR, S = SKIN[kind]; g.name = name; root.add(g);
    B.put(S, walls(pts, 0, top - y0, { u0: (o.seed || 0) / 16, v0: ((o.seed || 0) * 3) / 8 }));
    const step = small ? 3.2 : 1.6;
    if (o.fin) along(pts, step, (x, z, nx, nz) => post(B, o.fin, x, z, nx, nz, 0.09, 0.34, 0, top - y0 + (o.crown || 1.4), 0.12));
    if (o.piers) along(pts, 3.2, (x, z, nx, nz) => post(B, o.piers, x, z, nx, nz, 0.5, 0.4, 0, top - y0 + 0.9, 0.08));
    if (o.bands) for (let k = 1; k <= n; k += small ? 2 : 1) B.put(o.bands, walls(inset(pts, -0.24), k * FLOOR - 0.24, k * FLOOR));
    const T0 = top - y0, cr = o.crown || 1.4;
    ring(B, roofM, inset(pts, 0.3), T0, T0 + 0.1);
    const scr = inset(pts, 0.25); B.put(louvre, walls(scr, T0, T0 + cr)); B.put(crownM, walls(inset(pts, 0.1), T0 + cr - 0.3, T0 + cr - 0.05));
    ring(B, louvre, inset(pts, 2.6), T0, T0 + cr + 1.1); // plant room inside the screen
    for (const me of B.build(g)) me.receiveShadow = me.material !== crownM;
    g.position.y = y0; const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    if (h > 30) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), glow(0xff2a1a)); m.position.set(cx, T0 + cr + 1.4, cz); g.add(m); const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xff3a2a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.7 })); hs.position.copy(m.position); hs.scale.setScalar(1.8); g.add(hs); blinkers.push({ m, h: hs }); }
    towers.push({ g, az: Math.atan2(cx, cz), k: 1, name, h: top });
  }
  // back row: low right behind the site, rising to about 90 m at the corners, so the new tower stands clear
  podium(-25.5, -8, -51.5, -38.5, "a", EAVE, 1); shaft("N1", plan(-23.6, -9.8, -50, -40.2, 1.6, 1), 33, "blue", { fin: paleFin, crown: 2.2, seed: 1 });
  podium(-4.5, 11.5, -51.5, -38.5, "b", EAVE, 4); shaft("N2", plan(-2.6, 9.6, -50, -40.2, 3, 6), 38, "blue", { bands: silver, crown: 1.6, seed: 7 });
  podium(-53.5, -38.5, -51.5, -38.5, "c", EAVE, 7); shaft("NW", plan(-51.6, -40.4, -49.8, -40.2, 0), 45, "bronze", { fin: bronze, crown: 1.8, seed: 3 });
  podium(24.5, 53.5, -51.5, -38.5, "a", EAVE, 2); shaft("NE", plan(27, 45, -50, -40.4, 0), 41, "grid", { piers: stoneA, seed: 5 });
  // left and right of the site
  podium(-53.5, -38.5, -25.5, -9, "b", EAVE, 5); shaft("W1", plan(-51.4, -40.6, -23.6, -11, 0), 36, "grid", { piers: stoneB, seed: 9 });
  podium(-53.5, -38.5, -5, 11.5, "c", EAVE, 3); // a street-wall building with a roof garden only
  podium(30.5, 53.5, -25.5, -9.5, "b", EAVE, 6); shaft("E1", plan(33, 51.5, -23.8, -12.5, 1.2, 3, 1.6), 42, "hotel", { bands: bronze, crown: 2.0, seed: 2 });
  podium(30.5, 53.5, -5, 11.5, "a", EAVE, 0); shaft("E2", plan(33, 51, -3, 9.4, 1.4, 1), 25, "bronze", { fin: bronze, seed: 11 });

  // front left: a low glass concert hall under a deep flat roof
  { const p = plan(-53, -39, 25, 43, 1.2, 4), warm = glow(0x8f7350); city.put(warm, walls(inset(p, 0.8), 0.4, 5.6)); ring(city, darkStone, p, 0.1, 0.4); along(inset(p, 0.3), 1.6, (x, z, nx, nz) => post(city, paleFin, x, z, nx, nz, 0.12, 0.5, 0.4, 5.8)); ring(city, stoneB, p, 5.8, 6.5, 1.2); ring(city, lawnM, inset(p, 0.6), 6.5, 6.62); const h = plan(-49.5, -42.5, 28, 37, 1, 3); city.put(louvre, walls(h, 6.5, 9)); city.put(roofM, cap(h, 9)); city.put(corniceM, walls(inset(p, -1.22), 5.95, 6.1)); for (let z = 27; z < 43; z += 3) treeF.plant("leaf", -37.4, z, 0.6); }
  // front right: a brick museum of the Meiji kind, stone-banded, slate roof, round a small garden
  { const brick = skin(repeatTex(canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#8a4535"; g.fillRect(0, 0, w, h); const r = rnd(41); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,14,8" : "200,120,90"},${r() * 0.16})`; g.fillRect(Math.floor(r() * 64) * 8, Math.floor(r() * 64) * 4, 7, 3); } g.fillStyle = "#cdbfa6"; for (const y of [0, 118, 128, 246]) g.fillRect(0, y, w, 8); for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) { const x = i * 64 + 18, y = f * 128 + 30; g.fillStyle = "#cdbfa6"; g.fillRect(x - 5, y - 7, 38, 82); g.fillStyle = "#1e2430"; g.fillRect(x, y, 28, 70); g.fillStyle = "#cdbfa6"; g.fillRect(x + 13, y, 2, 70); } })), repeatTex(canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); const r = rnd(42); for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) if (r() < 0.72) { g.fillStyle = "#c99f68"; g.fillRect(i * 64 + 18, f * 128 + 30, 28, 70); g.fillStyle = "#000"; g.fillRect(i * 64 + 31, f * 128 + 30, 2, 70); } })), 0.62), slate = toon(0x39414d);
    const wing = (x0, x1, z0, z1) => { const p = plan(x0, x1, z0, z1); city.put(brick, walls(p, 0.4, 5.4, { uw: 12.8, vh: 5 })); ring(city, stoneB, p, 0.1, 0.42, 0.12); ring(city, stoneA, p, 5.4, 5.8, 0.25); const ax = x1 - x0 > z1 - z0, sp = ax ? z1 - z0 : x1 - x0, len = ax ? x1 - x0 : z1 - z0; const s = new THREE.Shape([[-sp / 2, 0], [sp / 2, 0], [sp / 2 - 1.1, 1.9], [-sp / 2 + 1.1, 1.9]].map(([a, b]) => new THREE.Vector2(a, b))), rg = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); rg.translate(0, 0, -len / 2); if (ax) rg.rotateY(Math.PI / 2); rg.translate((x0 + x1) / 2, 5.8, (z0 + z1) / 2); city.put(slate, rg); const m = 2.6; for (let u = m; u < len - 1; u += 3.2) for (const s2 of [-1, 1]) { const cx = ax ? x0 + u : (x0 + x1) / 2 + s2 * (sp / 2 - 0.55), cz = ax ? (z0 + z1) / 2 + s2 * (sp / 2 - 0.55) : z0 + u; city.box(stoneA, cx - 0.45, cx + 0.45, 5.9, 7.2, cz - 0.45, cz + 0.45); } };
    wing(32, 53, 25.5, 31); wing(32, 37.5, 31, 43); wing(47.5, 53, 31, 43);
    city.cyl(stoneA, 34.7, 5.8, 28.2, 1.7, 1.9, 2.6, 12); city.cyl(slate, 34.7, 8.4, 28.2, 0.1, 2.1, 2.6, 12); // corner turret
    ground.tile(lawnM, 6, 38.4, 46.6, 32, 43, 0.16, 0.24); for (const [x, z] of [[40, 34], [45, 34], [40, 41], [45, 41]]) treeF.plant("leaf", x, z, 0.75, 0.2); city.cyl(stoneB, 42.5, 0.2, 37.6, 1.5, 1.6, 0.4, 20); city.cyl(M.water, 42.5, 0.58, 37.6, 1.3, 1.3, 0.05, 20); }

  // ---------- pavement trees and lamps ----------
  function lamp(x, z, h = 4) { city.cyl(M.pole, x, 0.16, z, 0.07, 0.1, h, 6); city.box(M.lampHead, x - 0.2, x + 0.2, h + 0.1, h + 0.26, z - 0.2, z + 0.2); lampPts.push([x, h, z]); }
  const D = small ? 1.6 : 1;
  for (let x = -54; x < X1 - 1; x += 4.2 * D) { if (Math.abs(x + 32) < 4.6 || Math.abs(x - 18) < 5.4) continue; treeF.plant("gold", x, -37.3, 0.72); if (x < -36 || x > 28) { treeF.plant("gold", x, 12.7, 0.72); treeF.plant("gold", x, 23.3, 0.72); treeF.plant("gold", x, -26.7, 0.72); } }
  for (let z = -52; z < Z1 - 1; z += 4.2 * D) { if (Math.abs(z + 32) < 5 || (z > 10 && z < 26) || (z > -28 && z < 28)) continue; treeF.plant("gold", 12.7, z, 0.72); treeF.plant("gold", 23.3, z, 0.72); }
  for (const x of [-50, -40, -22, -10, 2, 30, 40, 50]) { lamp(x, -36.9); }
  for (const x of [-50, -41, 32, 42, 52]) { lamp(x, 13.4); lamp(x, 22.7); }
  for (const z of [-46, 34, 42]) { lamp(13.4, z); lamp(22.7, z); }

  // ---------- what changes after topping out ----------
  const paleM = toon(0xffffff, { map: repeatTex(canvasTex(256, 256, (g, w) => { const r = rnd(61); g.fillStyle = "#a79f90"; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 196 + r() * 20; g.fillStyle = `rgb(${v + 6},${v},${v - 14})`; g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62); } })) }), bandM = toon(0x6a6660);
  const phase = (name) => { const g = new THREE.Group(); g.name = name; root.add(g); return g; };
  // before: the lot in front is a bus and taxi yard, the left street an ordinary back street
  const yard = phase("yard"), backStreet = phase("backstreet"), avenue = phase("avenue"), mall = phase("mall"), passage = phase("passage"), station = phase("station");
  const van = (B, x, z, len, h, col, axis = "x") => { const w = 1.05, a = len / 2, f = (m, u0, u1, y0, y1, v0, v1) => (axis === "x" ? B.box(m, x + u0, x + u1, y0, y1, z + v0, z + v1) : B.box(m, x + v0, x + v1, y0, y1, z + u0, z + u1)); f(col, -a, a, 0.3, h, -w / 2, w / 2); f(M.dark, -a + 0.15, a - 0.15, h * 0.55, h * 0.82, -w / 2 - 0.02, w / 2 + 0.02); f(M.dark, -a + 0.4, a - 0.4, 0.05, 0.4, -w / 2 + 0.05, w / 2 - 0.05); f(M.lampHead, a - 0.02, a + 0.03, 0.5, 0.68, -w / 2 + 0.1, w / 2 - 0.1); };
  { const B = bag(), bus = toon(0xd8dbe0), taxi = toon(0x25304a); B.tile(asphM, 10, -28, 14, 28, Z1, -0.05, 0.05); for (let i = 0; i < 7; i++) for (const z of [30.2, 39.8]) B.box(paintM, -24 + i * 5.4, -23.85 + i * 5.4, 0.05, 0.065, z, z + 4); van(B, -20, 33.5, 5.4, 1.6, bus); van(B, -9.5, 42, 5.4, 1.6, bus); van(B, 0.6, 33.5, 5.4, 1.6, bus); for (const [x, z] of [[-1, 42], [3.6, 42], [8, 42], [8, 33.5]]) van(B, x, z, 2.2, 0.95, taxi); B.box(conc, -26, 12, 0.05, 0.25, 36.2, 37.6); for (let x = -24; x < 12; x += 5) B.cyl(M.pole, x, 0.2, 36.9, 0.05, 0.05, 2, 6); B.box(louvre, -25, 11, 2.2, 2.32, 36.1, 37.7); B.build(yard); }
  { const B = bag(); for (const [a, b] of [[Z0, -36], [-28, 14], [22, Z1]]) { B.tile(asphM, 10, -36, -28, a, b, -0.05, 0.02); B.box(paintM, -32.06, -31.94, 0.02, 0.03, a + 0.6, b - 0.6); } van(B, -34.8, -20, 3, 1.5, toon(0xb8bcc2), "z"); van(B, -29.2, 2, 3, 1.5, toon(0x46566a), "z"); B.build(backStreet); }
  // slot 5: a ginkgo avenue on the tower's axis, four rows deep, from the station front to the lobby
  { const B = bag(), F = forest(); B.tile(plazaM, 6, -28, 14, 28, Z1, -0.05, 0.16); B.tile(paleM, 3, -8, 4, 28, Z1, 0.1, 0.2); for (const x of [-7.6, 3.4]) B.box(bandM, x, x + 0.2, 0.19, 0.206, 28, Z1); for (const x of [-8.15, 4.15]) B.box(trim, x - 0.1, x + 0.1, 0.16, 0.24, 28, Z1);
    for (const x of [-13.2, -9.8, 5.8, 9.2]) for (let z = 29.6; z < Z1 - 0.6; z += 2.9) F.plant("gold", x, z, 0.92, 0.18);
    for (const [a, b] of [[-26.5, -15.5], [10.8, 13]]) { B.tile(lawnM, 6, a, b, 29.5, 35, 0.16, 0.24); B.tile(lawnM, 6, a, b, 40, 44.6, 0.16, 0.24); }
    for (const x of [-7.2, 3.2]) for (const z of [31, 36.5, 42]) { B.box(M.dark, x - 0.2, x + 0.2, 0.2, 0.62, z - 0.9, z + 0.9); B.box(M.wood, x - 0.26, x + 0.26, 0.6, 0.7, z - 1, z + 1); }
    for (const x of [-8.6, 4.6]) for (let z = 30; z < Z1; z += 4) { B.box(darkStone, x - 0.12, x + 0.12, 0.16, 0.75, z - 0.12, z + 0.12); B.box(M.lampHead, x - 0.1, x + 0.1, 0.75, 0.86, z - 0.1, z + 0.1); }
    B.build(avenue); F.grow(avenue); }
  // slot 5: the left street closes to cars: granite, shade trees, cafe tables along the shops
  { const B = bag(), F = forest(), par = [toon(0xd9d0bd), toon(0x8a4a3a), toon(0x3c5a4c)], stripe = paleM;
    for (const [a, b] of [[Z0, -36], [-28, 14], [22, Z1]]) { B.tile(plazaM, 6, -36, -28, a, b, -0.05, 0.14); B.tile(stripe, 3, -33.4, -30.6, a, b, 0.1, 0.17); }
    for (let z = -25.5; z < 13; z += small ? 5.4 : 3.6) { F.plant("leaf", -34.6, z, 0.72, 0.14); F.plant("leaf", -29.4, z + 1.2, 0.72, 0.14); }
    for (const z of [24.5, 29, 33.5, 38, 42.5]) { F.plant("leaf", -34.6, z, 0.72, 0.14); F.plant("leaf", -29.4, z, 0.72, 0.14); }
    let k = 0; for (let z = -23.6; z < 12; z += 3.6, k++) { const x = -35.0; B.cyl(M.dark, x, 0.14, z, 0.04, 0.04, 1.5, 6); B.cyl(par[k % 3], x, 1.45, z, 0.03, 0.95, 0.42, 8); B.cyl(M.wood, x, 0.62, z, 0.42, 0.42, 0.05, 10); for (const s of [-1, 1]) B.box(M.dark, x - 0.14, x + 0.14, 0.14, 0.5, z + s * 0.72 - 0.14, z + s * 0.72 + 0.14); }
    B.build(mall); F.grow(mall); }
  // slot 2: the gap between the two back buildings opens as a through-block walk
  { const B = bag(), F = forest(); B.tile(paleM, 4, -7.6, -5.0, Z0, -36, 0.1, 0.18); for (const z of [-50, -46.5, -43, -39.5]) { B.box(darkStone, -6.6, -6.0, 0.16, 0.5, z - 0.6, z + 0.6); F.plant("red", -6.3, z, 0.45, 0.4); } B.build(passage); F.grow(passage); }
  // slot 1: two glass station entrances reach the concourse below
  { const B = bag(), gl = toon(0x9fc0d8, { transparent: true, opacity: 0.32 }), lit = glow(0xffe2b4);
    for (const x of [-21, 11.9]) { const w = x < 0 ? 2.4 : 1.7, z0 = 36.2, z1 = 39.4; noOutline(gl); B.box(gl, x - w, x + w, 0.2, 2.5, z0, z1); B.box(M.champ, x - w - 0.35, x + w + 0.35, 2.5, 2.7, z0 - 0.35, z1 + 0.35); B.box(lit, x - w + 0.2, x + w - 0.2, 2.42, 2.48, z0 + 0.2, z1 - 0.2); B.box(darkStone, x - w + 0.3, x + w - 0.3, 0.18, 0.22, z0 + 0.3, z1 - 0.3); for (const dx of [-w, w]) for (const z of [z0, z1]) B.box(M.champ, x + dx - 0.07, x + dx + 0.07, 0.16, 2.5, z - 0.07, z + 0.07); }
    B.build(station); glows(station, [[-21, 1.6, 37.8], [11.9, 1.6, 37.8]], 6, 0xffe0b0, 0.5); }

  ground.build(root); city.build(root); roofB.build(root, false); treeF.grow(root);
  glows(root, lampPts, 3.0, 0xffd9a0, 0.6);
  const mallG = glows(mall, Array.from({ length: 10 }, (_, k) => [-34.9, 1.2, -23.6 + k * 3.6]), 2.6, 0xffcf90, 0.5);
  const avG = glows(avenue, [-8.6, 4.6].flatMap((x) => [30, 34, 38, 42].map((z) => [x, 0.85, z])), 1.8, 0xffdca4, 0.7);

  // slot 6: warm uplights at the foot of the street walls, so the stone glows from below
  const washG = glows(root, washPts, 5.5, 0xffc98a, 0);
  let clock = 0; // the train's own time
  return {
    // for scene/shops.js: the same merging, glows and paving
    tools: { bag, glows, paving: plazaM, paleStone: paleM },
    setFov(fov) { const k = 1 / Math.tan((fov * Math.PI) / 360); for (const [m, size] of glowMs) m.size = size * k; },
    // slot(k): 0..1 through overtime stage k
    // returns how far each new place is open, for the people in it
    apply(slot) {
      const s0 = ease(clamp01((slot(0) - 0.35) / 0.5)), s1 = ease(clamp01((slot(1) - 0.45) / 0.5)), s4 = slot(4), out = clamp01(s4 / 0.35), s4e = ease(clamp01((s4 - 0.35) / 0.6)), s5 = ease(clamp01(slot(5) / 0.7));
      station.visible = s0 > 0.001; station.scale.y = Math.max(0.001, s0);
      shopWall.color.setHex(0xffffff).multiplyScalar(0.1 + 0.62 * s0); floorB1.color.setHex(0xb39a74).multiplyScalar(0.12 + 0.5 * s0); ceilL.color.setHex(0xfff0d8).multiplyScalar(0.35 + 0.5 * s0);
      passage.visible = s1 > 0.001; passage.scale.y = Math.max(0.001, s1);
      yard.visible = backStreet.visible = out < 1; yard.scale.y = backStreet.scale.y = Math.max(0.05, 1 - ease(out));
      avenue.visible = mall.visible = s4e > 0.001; avenue.scale.y = mall.scale.y = Math.max(0.001, s4e); mallG.opacity = 0.5 * s4e; avG.opacity = 0.7 * s4e;
      corniceM.opacity = 0.12 + 0.68 * s5; crownM.opacity = 0.1 + 0.75 * s5; washG.opacity = 0.42 * s5;
      return { under: s0, avenue: s4e, mall: s4e, passage: s1 };
    },
    // towers between the camera and the site duck to their podium, so the site is never hidden
    update(dt, azimuth) {
      for (const b of towers) { let d = Math.abs(azimuth - b.az) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; const want = clamp01((d - 0.5) / 0.3); b.k += (want - b.k) * Math.min(1, dt * 3); const e = ease(clamp01(b.k)); b.g.visible = e > 0.01; b.g.scale.y = Math.max(0.01, e); }
      clock += dt; const c = clock % 26, u = c < 7 ? -1 + (1 - Math.pow(1 - c / 7, 2)) : c < 14 ? 0 : c < 21 ? Math.pow((c - 14) / 7, 2) : 2; placeTrain(u * 84); // in, a stop at the platform, and out again
    },
  };
}
