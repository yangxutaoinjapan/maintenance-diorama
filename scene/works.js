// The building site. During the planned window the whole block between the four roads, and
// the lot across the road in front, are one site behind hoarding: excavation first, then stockyards for steel, rebar and curtain
// wall, and at the end the stone and the trees for what comes next. The strips across the
// roads are street works. After topping out the site is handed over area by area: a hoarding
// goes up along the new line before the outer one comes down, so it never stands open.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function buildWorks(kit, tools, zones, panelM) {
  const { scene, toon, glow, fine, noOutline, forest, rnd, V, M } = kit, { bag, glows, paving } = tools;
  const clamp01 = (x) => Math.max(0, Math.min(1, x)), ease = (x) => x * x * (3 - 2 * x), r = rnd(91);
  const C = { yellow: toon(0xe9a820), orange: toon(0xd9672a), blue: toon(0x2f6fb0), white: toon(0xe6e6e2), dark: M.dark, track: toon(0x1b1c20), glass: toon(0x33455e), primer: toon(0xa85a46), rust: toon(0x7a4b36), steel: toon(0x8a93a0), ply: toon(0xb98f55), soil: noOutline(toon(0x6b4f38)), soil2: noOutline(toon(0x59412e)), sand: noOutline(toon(0xa79777)), plate: fine(toon(0x3f434b), 0.3), pipe: toon(0x4d7fa8), conc: toon(0xa7abb2), pane: toon(0x5d82a8), stone: toon(0xc6bdab), sack: toon(0xb39a6e), tarp: toon(0x3d6fa0), lamp: glow(0xf4f8ff), amber: glow(0xffa53a) };

  // ---------- a small rig: parts placed in the machine's own frame (x forward) ----------
  function at(B, x, z, ry = 0, y = 0.12, s = 1) {
    const X = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s)), put = (m, g) => { g.applyMatrix4(X); B.put(m, g); };
    const o = {
      put,
      box(m, x0, x1, y0, y1, z0, z1) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); put(m, g); return o; },
      cyl(m, cx, y0, cz, rt, rb, h, seg = 10) { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(cx, y0 + h / 2, cz); put(m, g); return o; },
      lie(m, x0, x1, cy, cz, rad, seg = 8, axis = "x") { const g = new THREE.CylinderGeometry(rad, rad, x1 - x0, seg); axis === "x" ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2); axis === "x" ? g.translate((x0 + x1) / 2, cy, cz) : g.translate(cz, cy, (x0 + x1) / 2); put(m, g); return o; },
      bar(m, a, b, t) { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.BoxGeometry(t, d.length(), t); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); put(m, g); return o; },
    };
    return o;
  }
  const noPit = noOutline(toon(0x1d1814));
  const wheels = (q, xs, w, rad = 0.27) => { for (const x of xs) for (const s of [-1, 1]) q.lie(C.track, s * w - 0.1, s * w + 0.1, rad, x, rad, 10, "z"); };
  const tracks = (q, l, w) => { for (const s of [-1, 1]) q.box(C.track, -l / 2, l / 2, 0, 0.42, s * w - 0.2, s * w + 0.2); };
  const lights = (q, x, w) => q.box(C.lamp, x, x + 0.04, 0.55, 0.68, -w, w);
  function dump(B, x, z, ry, load = C.soil) { const q = at(B, x, z, ry); wheels(q, [-1.3, -0.7, 1.35], 0.5); q.box(C.dark, -1.8, 1.8, 0.3, 0.5, -0.42, 0.42).box(C.blue, 1.0, 1.85, 0.42, 1.45, -0.55, 0.55).box(C.glass, 1.4, 1.87, 0.95, 1.3, -0.5, 0.5).box(C.steel, -1.85, 0.85, 0.55, 1.2, -0.6, 0.6); if (load) { const g = new THREE.SphereGeometry(0.6, 8, 5); g.scale(1.9, 0.55, 0.85); g.translate(-0.5, 1.18, 0); q.put(load, g); } lights(q, 1.85, 0.45); }
  function flatbed(B, x, z, ry, load) { const q = at(B, x, z, ry); wheels(q, [-2.3, -1.7, -1.1, 1.0, 2.2], 0.5); q.box(C.dark, -2.8, 2.6, 0.45, 0.62, -0.55, 0.55).box(C.white, 1.75, 2.65, 0.42, 1.6, -0.55, 0.55).box(C.glass, 2.2, 2.67, 1.05, 1.42, -0.5, 0.5); lights(q, 2.65, 0.45);
    if (load === "steel") for (const [zz, yy] of [[-0.35, 0.62], [0, 0.62], [0.35, 0.62], [-0.18, 0.92], [0.18, 0.92]]) q.box(C.primer, -2.8, 1.5, yy, yy + 0.27, zz - 0.13, zz + 0.13);
    if (load === "glass") for (let k = 0; k < 6; k++) q.box(C.pane, -2.6 + k * 0.66, -2.5 + k * 0.66, 0.62, 1.9, -0.5, 0.5); }
  function rebar(B, x, z, ry, n = 4) { const q = at(B, x, z, ry); q.box(C.ply, -1.4, -1.25, 0, 0.12, -0.9, 0.9).box(C.ply, 1.25, 1.4, 0, 0.12, -0.9, 0.9); for (let k = 0; k < n; k++) q.box(C.rust, -2.3, 2.3, 0.12, 0.32 + (k % 2) * 0.1, -0.85 + k * 0.46, -0.52 + k * 0.46); }
  function beams(B, x, z, ry, rows = 4, high = 2) { const q = at(B, x, z, ry); for (let j = 0; j < high; j++) { q.box(C.ply, -1.8, -1.65, j * 0.42, j * 0.42 + 0.1, -0.1, rows * 0.45).box(C.ply, 1.65, 1.8, j * 0.42, j * 0.42 + 0.1, -0.1, rows * 0.45); for (let k = 0; k < rows; k++) { const z0 = k * 0.45, y0 = j * 0.42 + 0.1; q.box(C.primer, -2.8, 2.8, y0, y0 + 0.05, z0, z0 + 0.3).box(C.primer, -2.8, 2.8, y0 + 0.25, y0 + 0.3, z0, z0 + 0.3).box(C.primer, -2.8, 2.8, y0 + 0.05, y0 + 0.25, z0 + 0.12, z0 + 0.18); } } }
  // curtain-wall units, standing in their transport frames
  function units(B, x, z, ry, n = 5) { const q = at(B, x, z, ry); q.box(C.orange, -0.1, n * 0.5, 0.02, 0.12, -0.95, -0.85).box(C.orange, -0.1, n * 0.5, 0.02, 0.12, 0.85, 0.95); for (let k = 0; k < n; k++) q.box(C.pane, k * 0.5, k * 0.5 + 0.08, 0.14, 1.75, -0.8, 0.8).box(C.steel, k * 0.5 - 0.01, k * 0.5 + 0.09, 1.75, 1.83, -0.84, 0.84).box(C.steel, k * 0.5 - 0.01, k * 0.5 + 0.09, 0.86, 0.92, -0.82, 0.82); for (const s of [-0.95, 0.95]) q.bar(C.orange, [-0.05, 0.1, s], [-0.05, 1.8, s], 0.07).bar(C.orange, [n * 0.5 - 0.1, 0.1, s], [n * 0.5 - 0.1, 1.8, s], 0.07); }
  function heap(B, x, z, a, h, m = C.soil) { const g = new THREE.ConeGeometry(1, 1, 9, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.86 + r() * 0.28; if (p.getY(i) < 0.49) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } const f = g.toNonIndexed(); f.scale(a, h, a * 0.8); f.computeVertexNormals(); f.translate(x, 0.1 + h / 2, z); B.put(m, f); }
  function pipes(B, x, z, ry, m = C.pipe) { const q = at(B, x, z, ry); for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) q.lie(m, -1.7, 1.7, 0.24 + j * 0.42, k * 0.48 + j * 0.24 - 0.7, 0.23, 8); }
  function silo(B, x, z) { const q = at(B, x, z); for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) q.bar(C.steel, [a, 0, b], [a, 1.6, b], 0.12); q.cyl(C.white, 0, 1.6, 0, 0.85, 0.3, 0.8, 14).cyl(C.white, 0, 2.4, 0, 0.85, 0.85, 3.2, 14).cyl(C.blue, 0, 4.6, 0, 0.87, 0.87, 0.35, 14).cyl(C.steel, 0, 5.6, 0, 0.2, 0.85, 0.35, 14).bar(C.steel, [0.92, 0.2, 0], [0.92, 5.6, 0], 0.08); }
  function pallets(B, x, z, n, m, hi = 0.55) { for (let k = 0; k < n; k++) { const a = x + (k % 3) * 1.15, b = z + Math.floor(k / 3) * 1.15; B.box(C.ply, a, a + 0.95, 0.12, 0.22, b, b + 0.95); B.box(m, a + 0.04, a + 0.91, 0.22, 0.22 + hi * (0.7 + (k % 2) * 0.3), b + 0.04, b + 0.91); } }
  function genset(B, x, z, ry) { at(B, x, z, ry).box(C.yellow, -0.9, 0.9, 0.12, 1.0, -0.45, 0.45).box(C.dark, -0.92, 0.92, 0.05, 0.16, -0.47, 0.47).box(C.dark, -0.6, 0.1, 0.35, 0.8, 0.45, 0.47).cyl(C.dark, 0.6, 1.0, 0, 0.06, 0.06, 0.35, 6); }
  function tank(B, x, z, ry) { at(B, x, z, ry).box(C.blue, -1.5, 1.5, 0.05, 1.15, -0.7, 0.7).box(C.steel, -1.55, 1.55, 1.1, 1.2, -0.75, 0.75).bar(C.dark, [1.5, 0.9, 0], [2.3, 0.1, 0.2], 0.12); }
  // a crawler rig with a tall leader, for the piles and the diaphragm wall
  function piler(B, x, z, ry) { const q = at(B, x, z, ry); tracks(q, 2.6, 0.75); q.box(C.orange, -1.5, 0.8, 0.45, 1.35, -0.75, 0.75).box(C.glass, 0.35, 0.85, 0.8, 1.5, -0.78, -0.2).box(C.dark, -1.75, -1.4, 0.5, 1.2, -0.7, 0.7); for (const s of [-0.22, 0.22]) q.bar(C.steel, [1.35, 0.1, s], [1.35, 11, s], 0.12); for (let k = 0; k < 12; k++) q.bar(C.steel, [1.35, 0.4 + k * 0.9, k % 2 ? -0.22 : 0.22], [1.35, 1.3 + k * 0.88, k % 2 ? 0.22 : -0.22], 0.06); q.bar(C.orange, [-0.8, 1.35, 0], [1.3, 7.6, 0], 0.12).cyl(C.dark, 1.7, 1.2, 0, 0.26, 0.26, 7.2, 10).box(C.orange, 1.3, 2.05, 8.2, 9.2, -0.38, 0.38); }

  // a shored pit with struts across, and the steel frame of a station entrance over it
  function pit(B, x, z) { B.box(noPit, x - 2.6, x + 2.6, 0.12, 0.15, z - 1.9, z + 1.9); for (const s of [-1, 1]) { B.box(C.steel, x - 2.75, x + 2.75, 0.12, 0.62, z + s * 1.95 - 0.08, z + s * 1.95 + 0.08); B.box(C.steel, x + s * 2.7 - 0.08, x + s * 2.7 + 0.08, 0.12, 0.62, z - 2, z + 2); } for (const u of [-1.3, 0, 1.3]) B.box(C.primer, x + u - 0.1, x + u + 0.1, 0.36, 0.56, z - 1.9, z + 1.9); }
  function frame(B, x, z, clad = false) { const q = at(B, x, z); for (const a of [-2.2, 0, 2.2]) for (const s of [-1.5, 1.5]) q.bar(clad ? M.champ : C.primer, [a, 0, s], [a, 2.4, s], 0.14); for (const s of [-1.5, 1.5]) q.bar(clad ? M.champ : C.primer, [-2.2, 2.4, s], [2.2, 2.4, s], 0.14); for (const a of [-2.2, 0, 2.2]) q.bar(clad ? M.champ : C.primer, [a, 2.4, -1.5], [a, 2.4, 1.5], 0.14); }

  // ---------- floodlight masts, the site's own light at night ----------
  const halos = [];
  const flood = { back: [], lf: [], lb: [], roads: [], plaza: [] };
  function mast(B, key, x, z, ry, h = 4.6) { const q = at(B, x, z, ry); q.box(C.yellow, -0.4, 0.4, 0.1, 0.6, -0.3, 0.3).cyl(C.steel, 0, 0.6, 0, 0.05, 0.07, h - 0.6, 6).box(C.dark, -0.7, 0.7, h, h + 0.08, -0.05, 0.05); for (const u of [-0.5, -0.17, 0.17, 0.5]) q.box(C.lamp, u - 0.13, u + 0.13, h + 0.08, h + 0.3, 0.02, 0.1); flood[key].push([x, h + 0.2, z]); }

  // ---------- each area: what is always there, and what changes as the tower rises ----------
  // [early, middle, late] stock swaps over at these points of the planned window
  const STAGE = [[-1, -0.5, 0.2, 0.28], [0.22, 0.31, 0.8, 0.87], [0.83, 0.92, 2, 3]], swaps = [], spins = [];
  function area(Z, key, base, stages) {
    const B = bag(); base(B); B.build(Z.works); const at0 = Math.min(4, Object.keys(flood).indexOf(key) + 1); /* the slot in which this area is cleared */ halos.push([at0, 0.55, glows(Z.works, flood[key], 4.2, 0xdfeaff, 0.55)], [at0, 0.12, glows(Z.works, flood[key].map(([x, , z]) => [x, 0.9, z]), 8, 0xc9d8f0, 0.12)]);
    stages.forEach((f, k) => { const g = new THREE.Group(), b = bag(); Z.works.add(g); f(b, g); b.build(g); swaps.push({ g, k }); });
  }
  const plates = (B, x0, x1, z0, z1) => { const ax = x1 - x0 > z1 - z0, n = Math.round((ax ? x1 - x0 : z1 - z0) / 1.5); for (let i = 0; i < n; i++) { const a = (ax ? x0 : z0) + ((ax ? x1 - x0 : z1 - z0) * i) / n, b = a + (ax ? x1 - x0 : z1 - z0) / n - 0.05; ax ? B.box(C.plate, a, b, 0.1, 0.15 + (i % 2) * 0.01, z0, z1) : B.box(C.plate, x0, x1, 0.1, 0.15 + (i % 2) * 0.01, a, b); } };
  // a machine whose upper half turns; built once, drawn as its own small group
  function slewing(parent, x, z, ry, amp, speed, f) { const g = new THREE.Group(), B = bag(); f(B); B.build(g); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); spins.push({ g, ry, amp, speed, ph: x }); }
  function digger(b, g, x, z, ry, col = C.yellow, amp = 0.9, dig = true) { const q = at(b, x, z, ry * 0.5); tracks(q, 2.1, 0.6); q.cyl(C.dark, 0, 0.4, 0, 0.4, 0.4, 0.12, 12);
    slewing(g, x, z, ry, amp, 0.35, (B) => { const u = at(B, 0, 0); u.box(col, -1.05, 0.6, 0.52, 1.15, -0.6, 0.6).box(C.dark, -1.25, -0.95, 0.55, 1.1, -0.58, 0.58).box(C.glass, 0.0, 0.66, 0.9, 1.6, 0.08, 0.6).box(col, -0.02, 0.68, 1.6, 1.68, 0.06, 0.62).bar(col, [0.5, 1.0, -0.2], [1.75, 2.35, -0.2], 0.24).bar(col, [1.75, 2.35, -0.2], [2.75, 1.25, -0.2], 0.19).bar(C.steel, [0.75, 0.8, -0.2], [1.45, 1.85, -0.2], 0.09); dig ? u.box(C.dark, 2.5, 3.0, 0.75, 1.25, -0.5, 0.1) : u.box(C.steel, 2.6, 2.85, 0.6, 1.25, -0.3, -0.1); }); }
  function mobile(b, g, x, z, ry, len, amp) { const q = at(b, x, z, ry); wheels(q, [-1.6, -0.8, 0.8, 1.6], 0.6, 0.32); q.box(C.yellow, -2.2, 2.2, 0.42, 0.8, -0.62, 0.62); for (const a of [-1.9, 1.9]) q.box(C.dark, a - 0.1, a + 0.1, 0.35, 0.5, -1.5, 1.5).box(C.dark, a - 0.25, a + 0.25, 0, 0.1, -1.75, -1.3).box(C.dark, a - 0.25, a + 0.25, 0, 0.1, 1.3, 1.75);
    slewing(g, x, z, ry, amp, 0.16, (B) => { const u = at(B, 0, 0), e = [len * 0.5, 1.3 + len * 0.84, 0], k = (f) => [-0.5 + (e[0] + 0.5) * f, 1.3 + (e[1] - 1.3) * f, 0]; u.box(C.yellow, -1.5, 0.4, 0.8, 1.4, -0.55, 0.55).box(C.glass, 0.0, 0.7, 0.9, 1.6, 0.2, 0.6).box(C.dark, -1.8, -1.3, 0.85, 1.5, -0.55, 0.55).bar(C.yellow, k(0), k(0.45), 0.42).bar(C.yellow, k(0.42), k(0.75), 0.32).bar(C.yellow, k(0.72), k(1), 0.22).bar(C.steel, [0.3, 1.2, 0], k(0.35), 0.16).bar(C.dark, e, [e[0], 3.6, 0], 0.035).box(C.orange, e[0] - 0.13, e[0] + 0.13, 3.2, 3.6, -0.13, 0.13); }); }
  // young trees waiting in their root balls
  function nursery(g, list) { const F = forest(), B = bag(); for (const [kind, x, z] of list) { F.plant(kind, x, z, 0.5, 0.42); B.cyl(C.sack, x, 0.12, z, 0.34, 0.26, 0.42, 9); } F.grow(g); B.build(g); }

  // the ground under all of it stays: compacted gravel in the block, paving across the roads
  { const B = bag(), gravel = toon(0xffffff, { map: kit.T.gravel }), G = new THREE.Group(); scene.add(G); B.tile(gravel, 6, -28, 11, -28, -16, -0.05, 0.12); B.tile(gravel, 6, -28, -14, -16, 11, -0.05, 0.12); B.tile(paving, 6, -28, 14, 23.2, 28, -0.05, 0.16); B.tile(paving, 6, 23.2, 28, -28, 14, -0.05, 0.16); B.tile(paving, 6, 23.2, 28, 23.2, 28, -0.05, 0.16); B.tile(gravel, 6, -28, 11.6, 28, 46, -0.05, 0.12); B.tile(paving, 6, 11.6, 14, 28, 46, -0.05, 0.15); B.build(G); }

  area(zones.back, "back", (B) => { plates(B, -14, 10.4, -20.4, -18); mast(B, "back", -12.4, -26.4, 0.4); mast(B, "back", 9.6, -26.4, -0.5); mast(B, "back", -1, -17, Math.PI); genset(B, 9.2, -22.6, Math.PI / 2); }, [
    (b, g) => { digger(b, g, -8.5, -23.4, 0.6); digger(b, g, 5.2, -23.6, 2.6, C.orange); heap(b, -4.2, -25.2, 2.6, 1.9); heap(b, -0.9, -25.8, 2.0, 1.4, C.soil2); heap(b, 1.6, -25.4, 1.6, 1.0); dump(b, -3.5, -19.2, 0); dump(b, 6.5, -19.2, 0); piler(b, -11.4, -21.6, 0.2); },
    (b, g) => { beams(b, -9.8, -26, 0, 5, 2); beams(b, -3.4, -26, 0, 5, 2); beams(b, 3.0, -26, 0, 5, 1); beams(b, -9.8, -22.8, 0, 4, 1); flatbed(b, -2.4, -19.2, 0, "steel"); mobile(b, g, 1.4, -22.2, 0.5, 9.5, 0.5); pipes(b, 6.6, -22.0, Math.PI / 2, C.steel); dump(b, 7.6, -19.2, 0, null); },
    (b, g) => { pallets(b, -11, -26, 9, C.stone); pallets(b, -6.6, -26, 6, C.stone, 0.4); flatbed(b, -1.4, -19.2, 0); heap(b, 7, -25, 1.9, 1.2, C.soil2); digger(b, g, 3.4, -23.4, 0.3, C.yellow, 0.6); nursery(g, [["pink", -1.8, -25.8], ["pink", -0.2, -25.4], ["pink", -1.2, -24], ["pink", 0.4, -23.8], ["pink", -12, -22.8], ["pink", -10.6, -22.4]]); },
  ]);
  area(zones.leftFront, "lf", (B) => { plates(B, -21.6, -19.2, -6, 10.4); mast(B, "lf", -26.6, 9.6, 0.6); mast(B, "lf", -15, -4.6, -2.4); }, [
    (b, g) => { piler(b, -24.6, 4.2, 0.4); digger(b, g, -16.8, 2.4, 2.2); heap(b, -25.2, -2.6, 2.3, 1.7); heap(b, -23.6, -4.2, 1.5, 1.1, C.soil2); dump(b, -20.4, 5.5, -Math.PI / 2); dump(b, -20.4, -1.6, -Math.PI / 2); pipes(b, -16.6, 8.6, 0, C.steel); },
    (b, g) => { units(b, -27, 7.6, 0, 6); units(b, -27, 5.0, 0, 6); units(b, -27, 2.4, 0, 6); units(b, -18.2, 8.6, 0, 6); flatbed(b, -20.4, 3.4, -Math.PI / 2, "glass"); mobile(b, g, -16.6, 3.6, 2.4, 10.5, 0.45); pallets(b, -27, -4.8, 9, C.tarp, 0.7); beams(b, -17, -3.4, Math.PI / 2, 4, 2); },
    (b, g) => { units(b, -27, 7.6, 0, 3); pallets(b, -27, 1.6, 9, C.stone, 0.45); pallets(b, -18, 7.4, 6, C.ply, 0.6); heap(b, -24.8, -3.2, 2.0, 1.2, C.sand); dump(b, -20.4, 2, -Math.PI / 2, C.sand); nursery(g, [["leaf", -17.6, 3.4], ["leaf", -16, 3.8], ["leaf", -17.2, 1.6], ["leaf", -15.6, 1.8]]); },
  ]);
  area(zones.leftBack, "lb", (B) => { plates(B, -21.6, -19.2, -27, -6); silo(B, -26, -25.6); silo(B, -23.9, -25.6); tank(B, -26, -22.4, Math.PI / 2); mast(B, "lb", -26.8, -7.4, 0.8); mast(B, "lb", -15, -26.4, -0.6); }, [
    (b, g) => { heap(b, -25, -17.4, 2.5, 2.0); heap(b, -24.6, -13.6, 2.1, 1.5, C.soil2); digger(b, g, -25, -10, -0.8, C.orange); rebar(b, -16.8, -23.4, Math.PI / 2); rebar(b, -16.8, -17.4, Math.PI / 2); dump(b, -20.4, -21, -Math.PI / 2); dump(b, -20.4, -12.4, -Math.PI / 2); },
    (b, g) => { rebar(b, -17.4, -23.4, Math.PI / 2, 5); rebar(b, -17.4, -17.8, Math.PI / 2, 5); rebar(b, -17.4, -12.2, Math.PI / 2, 5); heap(b, -25.4, -17.6, 1.9, 1.3, C.sand); heap(b, -25.2, -14.6, 1.8, 1.2, C.conc); pallets(b, -27, -11.4, 9, C.ply, 0.8); flatbed(b, -20.4, -14, -Math.PI / 2, "steel"); digger(b, g, -23.4, -20, 2.6, C.yellow, 0.5, false); },
    (b, g) => { pallets(b, -27, -12, 9, C.stone, 0.5); heap(b, -25.2, -16.6, 1.9, 1.2, C.soil2); for (const [x, z, s] of [[-17, -12, 0.8], [-15.9, -13.2, 0.6], [-17.2, -14, 0.55]]) { const k = new THREE.DodecahedronGeometry(s); k.scale(1.2, 0.8, 1); k.translate(x, 0.12 + s * 0.5, z); b.put(C.conc, k); } dump(b, -20.4, -18, -Math.PI / 2, C.soil2); nursery(g, [["dark", -17.4, -18], ["dark", -16, -18.4], ["red", -17, -20.2], ["red", -15.8, -20.6], ["dark", -17.4, -22.2]]); },
  ]);
  // the lot in front, over the station: dug out for its new entrances, then paved and planted as the avenue
  const plaza = { works: new THREE.Group() }; scene.add(plaza.works);
  area(plaza, "plaza", (B) => { plates(B, -26.6, 10.6, 35.8, 38.2); mast(B, "plaza", -26.4, 44.2, 2.4); mast(B, "plaza", 9.8, 44.2, -2.4); mast(B, "plaza", -8, 29.6, 0); genset(B, -26, 40.4, Math.PI / 2); tank(B, 9.6, 40.2, Math.PI / 2); }, [
    (b, g) => { for (const x of [-21, 4]) pit(b, x, 41.6); digger(b, g, -14.6, 41.8, 2.9); digger(b, g, -2.4, 41.4, 0.3, C.orange); heap(b, -12, 31.6, 2.4, 1.7); heap(b, -8.8, 32.4, 1.7, 1.2, C.soil2); dump(b, -17.6, 37, 0); dump(b, -3.4, 37, 0); dump(b, 5.2, 37, Math.PI); piler(b, -20.6, 31.8, 0.5); rebar(b, 3.4, 31.8, 0); pipes(b, 8.4, 31.2, Math.PI / 2); },
    (b, g) => { for (const x of [-21, 4]) { pit(b, x, 41.6); frame(b, x, 41.6); } rebar(b, -12.4, 31.2, 0, 5); rebar(b, -12.4, 33.6, 0, 3); beams(b, -21.4, 30.6, 0, 5, 2); mobile(b, g, -11.6, 41.8, 2.7, 8.5, 0.4); flatbed(b, -3.2, 37, 0, "steel"); pallets(b, 0.4, 30.4, 9, C.ply, 0.8); pipes(b, 7.4, 31.2, Math.PI / 2); dump(b, 6.8, 37, Math.PI, null); },
    (b, g) => { for (const x of [-21, 4]) frame(b, x, 41.6, true); pallets(b, -22.6, 30.4, 9, C.stone, 0.5); pallets(b, -17.8, 30.4, 9, C.stone, 0.4); heap(b, -10.4, 41.8, 2, 1.2, C.sand); digger(b, g, -6, 41.6, 0.5, C.yellow, 0.5); flatbed(b, -9.4, 37, 0); nursery(g, [-9.6, -7.8, -6, -4.2, -2.4, -0.6].flatMap((x) => [["gold", x, 31], ["gold", x + 0.7, 33]])); },
  ]);
  // across the roads: the pavement is up for new service pipes, fenced off with low barriers
  const barrier = (B, x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.5), ry = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, q = at(B, x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, ry, 0.16); q.box(i % 2 ? C.orange : C.white, -0.66, 0.66, 0.34, 0.5, -0.03, 0.03).box(C.orange, -0.6, -0.52, 0, 0.62, -0.04, 0.04).box(C.orange, 0.52, 0.6, 0, 0.62, -0.04, 0.04); if (i % 3 === 0) q.box(C.amber, -0.62, -0.5, 0.62, 0.74, -0.06, 0.06); } };
  const amber = [];
  area(zones.roads, "roads", (B) => {
    const trench = noOutline(toon(0x231c17)), M2 = (x0, x1, z0, z1) => B.box(trench, x0, x1, 0.15, 0.175, z0, z1);
    M2(-27, 13, 25.0, 26.4); M2(25.0, 26.4, -27, 13);
    for (const s of [24.95, 26.45]) { B.box(C.ply, -27, 13, 0.16, 0.36, s - 0.05, s + 0.05); B.box(C.ply, s - 0.05, s + 0.05, 0.16, 0.36, -27, 13); }
    for (let k = 0; k < 11; k++) { const u = -27 + k * 3.65; if (k % 4 === 2) { B.box(C.plate, u, u + 3, 0.3, 0.38, 24.8, 26.6); B.box(C.plate, 24.8, 26.6, 0.3, 0.38, u, u + 3); continue; } at(B, u + 1.75, 25.7, 0, 0).lie(C.pipe, -1.75, 1.75, 0.32, 0, 0.26, 10); at(B, 25.7, u + 1.75, 0, 0).lie(C.pipe, -1.75, 1.75, 0.32, 0, 0.26, 10, "z"); }
    barrier(B, -27.6, 23.7, 13.4, 23.7); barrier(B, -27.6, 27.6, 13.4, 27.6); barrier(B, 23.7, 13.4, 23.7, -27.6); barrier(B, 27.6, 13.4, 27.6, -27.6);
    for (const u of [-20, -8, 6]) { pallets(B, u, 26.7, 2, C.stone, 0.35); heap(B, u + 4.4, 24.3, 0.6, 0.45); }
    for (const u of [-22, -6]) { for (let i = 0; i < 3; i++) B.box(C.sack, 26.8, 27.3, 0.16, 0.6, u + i * 0.6, u + 0.5 + i * 0.6); heap(B, 24.3, u + 5, 0.6, 0.45); }
    mast(B, "roads", -14.5, 27.0, Math.PI, 3.6); mast(B, "roads", 27.0, -12.5, -Math.PI / 2, 3.6); mast(B, "roads", 24.6, 24.6, Math.PI, 3.6);
    pallets(B, 25.4, 25.4, 4, C.stone, 0.5); barrier(B, 23.6, 27.6, 27.6, 27.6); barrier(B, 27.6, 27.6, 27.6, 23.6);
    for (let u = -26; u < 13; u += 4.5) amber.push([u, 0.85, 23.7], [23.7, 0.85, u]);
  }, []);
  { const g = new THREE.Group(); zones.roads.works.add(g); const b = bag(); digger(b, g, -2.2, 27.0, 1.7, C.orange, 0.35); digger(b, g, 27.0, 1.5, -0.4, C.yellow, 0.35); b.build(g); }
  halos.push([4, 0.8, glows(zones.roads.works, amber, 1.1, 0xffa53a, 0.8)]);

  // ---------- the hoarding, in stretches, so that each area can open on its own ----------
  // up: [slot, from, to] it rises (none: there from the first day); down: the slot in which it goes
  const runs = [];
  function run(up, down, ...lines) {
    const gs = [];
    for (const [x0, z0, x1, z1] of lines) { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2)), ry = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, g = new THREE.BoxGeometry(len / n - 0.03, 1.6, 0.07); g.rotateY(ry); g.translate(x0 + (x1 - x0) * f, 0.92, z0 + (z1 - z0) * f); gs.push(g); } }
    const m = new THREE.Mesh(mergeGeometries(gs), panelM); m.castShadow = m.receiveShadow = true; scene.add(m); runs.push({ m, up, down });
  }
  const E = 27.7;
  run(null, 1, [11, -16, 11, -E], [11, -E, 7, -E], [3, -E, -14, -E]);
  run(null, 2, [-14, 11, -E, 11], [-E, 11, -E, -6]);
  run(null, 3, [-E, -6, -E, -15], [-E, -19, -E, -E], [-E, -E, -14, -E]);
  run(null, 4, [-E, 28.3, -10, 28.3], [-6, 28.3, 11.6, 28.3], [11.6, 28.3, 11.6, 45.7], [11.6, 45.7, -E, 45.7], [-E, 45.7, -E, 28.3]);
  run(0, 1, [-14, -16, 11, -16]); run(0, 2, [-14, -6, -14, 11]); run(0, 3, [-14, -16, -14, -6]);
  run(1, 3, [-14, -E, -14, -16]); run(2, 3, [-E, -6, -14, -6]);
  // three more gates, folding, with orange stripes: to the road behind, to the left street and to the lot in front
  { const gate = (Z, x0, z0, x1, z1) => { const B = bag(), n = 8; for (const [x, z] of [[x0, z0], [x1, z1]]) B.box(M.dark, x - 0.1, x + 0.1, 0.12, 2.4, z - 0.1, z + 0.1); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; at(B, x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, -Math.atan2(z1 - z0, x1 - x0) + (i % 2 ? 0.5 : -0.5)).box(i % 2 ? C.orange : C.white, -0.27, 0.27, 0.08, 1.5, -0.025, 0.025); } B.build(Z.works); }; gate(zones.back, 3, -E, 7, -E); gate(zones.leftBack, -E, -19, -E, -15); gate(plaza, -10, 28.3, -6, 28.3); }

  let time = 0;
  return {
    // q: 0..1 through the planned window
    progress(q) { for (const { g, k } of swaps) { const [a, b, c, d] = STAGE[k], e = ease(clamp01((q - a) / (b - a))) * (1 - ease(clamp01((q - c) / (d - c)))); g.visible = e > 0.01; g.scale.y = Math.max(0.01, e); } },
    // slot(k): 0..1 through overtime stage k
    apply(slot) { for (const [k, base, m] of halos) m.opacity = base * (1 - clamp01(slot(k) * 7)); // the lights go off first
      const out = ease(clamp01(slot(4) / 0.4)); plaza.works.visible = out < 0.99; plaza.works.scale.y = Math.max(0.01, 1 - out);
      for (const { m, up, down } of runs) { const e = (up === null ? 1 : ease(clamp01(slot(up) / 0.25))) * (1 - ease(clamp01((slot(down) - 0.05) / 0.35))); m.visible = e > 0.01; m.scale.y = Math.max(0.01, e); }
    },
    update(dt) { time += dt; for (const s of spins) s.g.rotation.y = s.ry + s.amp * Math.sin(time * s.speed + s.ph); },
  };
}
