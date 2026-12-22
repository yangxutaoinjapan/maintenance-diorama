// Restaurants and convenience stores, the way a business district has them: on the ground
// floors of the tower and of the office buildings around it. None stands on its own. Each
// front is one bay wide between the stone piers, in the same dark frame, with a plain word
// for what it serves and no brand. They open after topping out, with the place they face.
import * as THREE from "three";

export function buildDining(kit, tools) {
  const { scene, small, glow, toon, canvasTex, rnd, M } = kit, { bag, glows } = tools, K = small ? 0.5 : 1, JP = "'Hiragino Sans','Noto Sans JP','IPAGothic','Yu Gothic',sans-serif";
  const clamp01 = (x) => Math.max(0, Math.min(1, x)), ease = (x) => x * x * (3 - 2 * x);
  // kind: [name, letters, name colour, light at the ceiling, light at the floor, short curtain]
  const KIND = {
    conv: ["コンビニ", 40, "#eef4f2", "#e4ecee", "#9fb0b6"], sushi: ["鮨", 52, "#efe6d2", "#e6c48e", "#96703f", "#e9e3d4"], soba: ["そば", 46, "#efe6d2", "#e2ba80", "#8f6839", "#2f3f63"], bistro: ["BISTRO", 38, "#e6cc90", "#e4b676", "#8c5f34"],
    cafe: ["CAFE", 42, "#f4e8cc", "#e8c494", "#98714a"], yakiniku: ["焼肉", 48, "#ffc27a", "#dc9850", "#7c4823"], wine: ["WINE BAR", 32, "#e8c8b0", "#cf9a62", "#5e3524"], bakery: ["BAKERY", 36, "#f4e2bc", "#ecc890", "#a27a48"],
  }, KINDS = Object.keys(KIND);
  const tex = canvasTex(1024 * K, 768 * K, (g) => {
    g.scale(K, K); const r = rnd(87); g.textAlign = "center"; g.textBaseline = "middle";
    KINDS.forEach((k, i) => {
      const [name, px, ink, top, foot, cloth] = KIND[k]; g.save(); g.translate((i % 4) * 256, Math.floor(i / 4) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
      g.fillStyle = "#17181c"; g.fillRect(0, 0, 256, 256); g.fillStyle = ink; g.font = `${/^[A-Z]/.test(name) ? 600 : 800} ${px}px ${JP}`; g.fillText(name, 128, 34);
      const gr = g.createLinearGradient(0, 66, 0, 250); gr.addColorStop(0, top); gr.addColorStop(1, foot); g.fillStyle = gr; g.fillRect(8, 66, 240, 184);
      if (k === "conv") for (let j = 0; j < 4; j++) for (let x = 14; x < 244; x += 9) { if (x > 96 && x < 160) continue; g.fillStyle = ["#a8584a", "#c9a24e", "#5d8a72", "#5a7494", "#e4dece"][Math.floor(r() * 5)]; g.fillRect(x, 128 + j * 29, 7, 17); }
      else { if (k === "bakery") for (let j = 0; j < 3; j++) { g.fillStyle = "#7a5230"; g.fillRect(16, 168 + j * 26, 80, 4); g.fillStyle = "#c98f4a"; for (let x = 20; x < 92; x += 13) g.fillRect(x, 160 + j * 26, 10, 8); } if (k === "wine") for (let x = 18; x < 238; x += 10) { g.fillStyle = r() < 0.5 ? "#4a1c22" : "#2c3a26"; g.fillRect(x, 92, 6, 22); }
        g.fillStyle = "rgba(34,22,14,.82)"; for (let j = 0; j < 5; j++) { const x = 22 + r() * 210, s = 9 + r() * 3, y = 238; g.beginPath(); g.arc(x, y - s * 2.6, s, 0, 7); g.fill(); g.fillRect(x - s * 1.3, y - s * 1.8, s * 2.6, s * 2.6); }
        g.fillStyle = "#fff2d6"; for (const x of [60, 128, 196]) { g.fillRect(x - 1, 66, 2, 22); g.beginPath(); g.arc(x, 94, 8, 0, 7); g.fill(); } }
      if (cloth) { g.fillStyle = cloth; for (let j = 0; j < 4; j++) g.fillRect(84 + j * 23, 66, 21, 44); }
      g.fillStyle = "#17181c"; for (const x of [4, 82, 172, 246]) g.fillRect(x, 60, 5, 196); g.fillRect(0, 248, 256, 8); g.restore();
      // the same word upright, for the sign on the pier
      g.save(); g.translate(i * 128, 512); g.fillStyle = "#1b1c21"; g.fillRect(0, 0, 128, 256); g.fillStyle = ink; const up = k === "wine" ? "BAR" : name, cs = [...up], q = Math.min(76, 226 / cs.length); g.font = `800 ${q * 0.94}px ${JP}`; cs.forEach((ch, j) => g.fillText(ch === "ー" ? "｜" : ch, 64, 128 + (j - (cs.length - 1) / 2) * q)); g.restore();
    });
  });
  const frontM = glow(0xffffff, { map: tex, color: 0xd8d8d8 }), frame = toon(0x24262c);
  const plane = (B, w, h, x, y, z, ry, u0, u1, v0, v1) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); g.rotateY(ry); g.translate(x, y, z); B.put(frontM, g); };
  // a line of bays along one wall. n: outward normal, "x" or "z" with sign; c: the wall; a0..a1 split evenly;
  // pier: what the piers take off each bay; y0..y1 the opening
  function row(B, warm, n, c, a0, a1, y0, y1, pier, list, { sign = true, deep = 0.55 } = {}) {
    const s = n[0] === "+" ? 1 : -1, onX = n[1] === "x", ry = onX ? (s * Math.PI) / 2 : s > 0 ? 0 : Math.PI, bay = (a1 - a0) / list.length;
    const bx = (m, u0, u1, o0, o1, h0, h1) => { const p = c + s * o0, q = c + s * o1, lo = Math.min(p, q), hi = Math.max(p, q); onX ? B.box(m, lo, hi, h0, h1, u0, u1) : B.box(m, u0, u1, h0, h1, lo, hi); };
    list.forEach((k, i) => { if (!k) return; const u = a0 + bay * (i + 0.5), w = bay - pier, j = KINDS.indexOf(k), p = c;
      plane(B, w, y1 - y0, onX ? p : u, (y0 + y1) / 2, onX ? u : p, ry, (j % 4) / 4 + 0.002, ((j % 4) + 1) / 4 - 0.002, 1 - (Math.floor(j / 4) + 1) / 3 + 0.002, 1 - Math.floor(j / 4) / 3 - 0.002);
      bx(M.champ, u - w / 2, u + w / 2, 0.02, deep, y1 - (y1 - y0) * 0.27, y1 - (y1 - y0) * 0.27 + 0.05); // a thin canopy under the name
      if (sign) { const e = u + w / 2 + pier * 0.5, o = 0.6, h = 0.95, y = y1 - 0.15; bx(frame, e - 0.05, e + 0.05, 0.34, 0.86, y - h / 2, y + h / 2); for (const q of [1, -1]) plane(B, 0.46, h - 0.06, onX ? c + s * o : e + q * 0.056, y, onX ? e + q * 0.056 : c + s * o, onX ? (q > 0 ? 0 : Math.PI) : (q * Math.PI) / 2, j / 8 + 0.002, (j + 1) / 8 - 0.002, 0.003, 0.33); }
      warm.push(onX ? [c + s * 0.9, y0 + 0.7, u] : [u, y0 + 0.7, c + s * 0.9]); });
  }
  const par = [toon(0xd9d0bd), toon(0x8a4a3a), toon(0x3c5a4c)];
  const table = (B, x, z, i, y = 0.16) => { B.cyl(M.dark, x, y, z, 0.04, 0.04, 1.5, 6); B.cyl(par[i % 3], x, y + 1.3, z, 0.03, 0.85, 0.38, 8); B.cyl(M.wood, x, y + 0.46, z, 0.38, 0.38, 0.05, 10); for (const s of [-1, 1]) B.box(M.dark, x + s * 0.62 - 0.13, x + s * 0.62 + 0.13, y, y + 0.36, z - 0.13, z + 0.13); };
  function place(f) { const g = new THREE.Group(), B = bag(), warm = []; scene.add(g); f(B, warm); for (const m of B.build(g)) if (m.material === frontM) m.castShadow = m.receiveShadow = false; const halo = glows(g, warm, 3.2, 0xffc078, 0.3); return { g, halo }; }
  // 1: both sides and the back of the new tower's own ground floor; the lobby keeps the front
  const tower = place((B, w) => { const o = { sign: true, deep: 0.7 };
    row(B, w, "+x", 6.24, -12.6, -0.4, 0.36, 2.36, 0.3, ["bakery", "cafe", "conv", "soba"], o); row(B, w, "-x", -10.24, -12.6, -0.4, 0.36, 2.36, 0.3, ["bistro", "sushi", "wine", "cafe"], o);
    row(B, w, "-z", -13.24, -9.6, 5.6, 0.36, 2.36, 0.3, ["yakiniku", "soba", "bistro", "cafe", "sushi"], o); });
  // 2: the two buildings behind, facing the road and the way through between them
  const back = place((B, w) => { row(B, w, "+z", -38.62, -24.6, -8.9, 0.5, 2.55, 0.66, ["wine", "bistro", null, "conv", "sushi"]); row(B, w, "+z", -38.62, -3.6, 10.6, 0.5, 2.55, 0.66, ["yakiniku", null, "bakery", "soba"]); [-20.2, -11.2, 1.4, 6.2].forEach((x, i) => table(B, x, -37.7, i)); });
  // 5: along the pedestrian street on the left and the ginkgo promenade on the right
  const streets = place((B, w) => { row(B, w, "+x", -38.62, -24.6, -9.9, 0.5, 2.55, 0.66, ["conv", "cafe", "yakiniku", "bistro", "soba"]); row(B, w, "+x", -38.62, -4.1, 10.6, 0.5, 2.55, 0.66, ["wine", "sushi", "bakery", "cafe", "bistro"]);
    row(B, w, "-x", 30.62, -24.6, -10.4, 0.5, 2.55, 0.66, ["bistro", "soba", "conv", "cafe"]); row(B, w, "-x", 30.62, -4.1, 10.6, 0.5, 2.55, 0.66, ["bakery", "wine", "yakiniku", "sushi", "cafe"]); [-22.8, -15.6, -2.4, 3.2, 9].forEach((z, i) => table(B, 29.2, z, i)); });
  const show = (P, e) => { P.g.visible = e > 0.01; P.halo.opacity = 0.3 * e; P.g.scale.y = Math.max(0.01, e); };
  return { apply(slot) { show(tower, ease(clamp01((slot(0) - 0.45) / 0.5))); show(back, ease(clamp01((slot(1) - 0.45) / 0.5))); show(streets, ease(clamp01((slot(4) - 0.4) / 0.55))); } };
}
