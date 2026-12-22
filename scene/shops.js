// The low blocks round the site: restaurants and convenience stores, one or two storeys.
// After topping out they make way for the parks, zone by zone.
// No brands: each front carries only a plain word for what it serves. All fronts share one
// texture atlas, so every zone is a handful of meshes.
import * as THREE from "three";

export function buildShops(kit, tools, zones) {
  const { small, toon, glow, fine, noOutline, canvasTex, rnd, M } = kit, { bag, glows, paving, paleStone } = tools; let r = rnd(72);
  const K = small ? 0.5 : 1, JP = "'Hiragino Sans','Noto Sans JP','IPAGothic','Yu Gothic',sans-serif", KINDS = ["conv", "izakaya", "ramen", "sushi", "bistro", "cafe", "soba", "yakiniku"];
  // one painter draws both the daylight colours (g) and what glows at night (e)
  let G = null;
  const wall = (x, y, w, h, c) => { G.g.fillStyle = c; G.g.fillRect(x, y, w, h); G.e.fillStyle = "#000"; G.e.fillRect(x, y, w, h); };
  const lit = (x, y, w, h, a, b) => { const gr = G.e.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, a); gr.addColorStop(1, b); G.e.fillStyle = gr; G.e.fillRect(x, y, w, h); G.g.fillStyle = "#26282e"; G.g.fillRect(x, y, w, h); };
  const bar = (x, y, w, h, c = "#17181c") => wall(x, y, w, h, c);
  const word = (t, x, y, px, c, font = "800", glowing = true) => { for (const q of glowing ? [G.g, G.e] : [G.g]) { q.fillStyle = c; q.font = `${font} ${px}px ${JP}`; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(t, x, y); } };
  const people = (x, y, w, n) => { for (let i = 0; i < n; i++) { const px = x + 14 + r() * (w - 28), s = 8 + r() * 3; G.e.fillStyle = "rgba(28,18,12,.8)"; G.e.beginPath(); G.e.arc(px, y - s * 2.6, s, 0, 7); G.e.fill(); G.e.fillRect(px - s * 1.3, y - s * 1.8, s * 2.6, s * 2.4); } };
  const grid = (x, y, w, h, nx, ny, c) => { for (let i = 0; i <= nx; i++) bar(x + (w * i) / nx - 2, y, 4, h, c); for (let j = 0; j <= ny; j++) bar(x, y + (h * j) / ny - 2, w, 4, c); };
  const boards = (c, d) => { wall(0, 0, 512, 256, c); G.g.fillStyle = d; for (let x = 0; x < 512; x += 22) G.g.fillRect(x, 0, 2, 256); };
  const ground = {
    conv() { wall(0, 0, 512, 256, "#d9d6cd"); lit(0, 6, 512, 54, "#d8d2c4", "#c9c2b2"); bar(0, 46, 512, 12, "#7a2f47"); G.e.fillStyle = "#5a2236"; G.e.fillRect(0, 46, 512, 12); word("コンビニ", 256, 27, 32, "#3a2430"); lit(10, 70, 492, 178, "#dbe5ea", "#8d9ba3"); for (let k = 0; k < 4; k++) for (let x = 18; x < 494; x += 9) { if (x > 206 && x < 306) continue; G.e.fillStyle = ["#a8584a", "#c9a24e", "#5d8a72", "#5a7494", "#d8d2c0"][Math.floor(r() * 5)]; G.e.fillRect(x, 132 + k * 28, 7, 15); } bar(10, 70, 6, 178); bar(496, 70, 6, 178); for (const x of [110, 204, 254, 304, 402]) bar(x, 70, 4, 178); people(210, 228, 90, 1); },
    izakaya() { boards("#3d281d", "#2a1a12"); lit(150, 14, 212, 46, "#e0b46c", "#b98842"); word("居酒屋", 256, 38, 36, "#2a160c", "900"); lit(26, 84, 300, 160, "#e2a862", "#8a5a2c"); people(30, 232, 290, 6); grid(26, 84, 300, 160, 12, 4, "#2a1a12"); lit(356, 92, 124, 152, "#d99a54", "#7a4d26"); bar(416, 92, 4, 152); wall(350, 84, 136, 52, "#26365c"); word("酒", 418, 110, 34, "#cfc8b8", "900"); },
    ramen() { wall(0, 0, 512, 256, "#1f1f23"); lit(20, 92, 330, 104, "#f0c07a", "#a86c34"); people(20, 196, 330, 6); bar(20, 192, 330, 10, "#7a5636"); wall(20, 200, 330, 48, "#2c2622"); lit(384, 92, 100, 154, "#e2ab66", "#85562c"); wall(14, 66, 342, 54, "#8a2f26"); G.e.fillStyle = "#4a1812"; G.e.fillRect(14, 66, 342, 54); word("ラーメン", 184, 94, 42, "#f0e4cc", "900"); for (let x = 100; x < 350; x += 86) bar(x, 74, 2, 46, "#4a1812"); lit(384, 30, 100, 40, "#e8d9b8", "#c9b88e"); word("営業中", 434, 51, 25, "#3a1c14"); },
    sushi() { wall(0, 0, 512, 256, "#cbbfa6"); wall(0, 0, 512, 40, "#5a4634"); lit(40, 76, 250, 150, "#dcb67c", "#94703f"); for (let x = 40; x <= 290; x += 10) bar(x, 76, 4, 150, "#a5835a"); lit(338, 78, 128, 168, "#e2bd84", "#9a7443"); for (const x of [338, 400, 462]) bar(x, 78, 5, 168, "#8f6f49"); wall(330, 66, 144, 56, "#ece7da"); G.e.fillStyle = "#6d675a"; G.e.fillRect(330, 66, 144, 56); word("鮨", 402, 95, 44, "#22242c", "900", false); },
    bistro() { wall(0, 0, 512, 256, "#25423a"); wall(0, 0, 512, 6, "#c3a56a"); word("BISTRO", 256, 34, 36, "#e3c98c", "600"); for (const x of [18, 330]) { lit(x, 70, 164, 142, "#e6b878", "#96683a"); people(x, 212, 164, 3); grid(x, 70, 164, 142, 4, 3, "#1b312b"); } lit(200, 70, 112, 178, "#dba868", "#7d5630"); grid(200, 70, 112, 178, 2, 3, "#1b312b"); },
    cafe() { wall(0, 0, 512, 256, "#8f8d88"); word("CAFE", 70, 34, 34, "#f2e6cc", "600"); lit(14, 62, 484, 184, "#dcb482", "#8f6a45"); people(14, 240, 330, 5); for (const x of [90, 190, 290, 430]) { G.e.fillStyle = "#fff0cc"; G.e.beginPath(); G.e.arc(x, 96, 11, 0, 7); G.e.fill(); } for (const x of [14, 134, 254, 374, 494]) bar(x, 62, 6, 184, "#5d4632"); bar(14, 118, 484, 4, "#5d4632"); },
    soba() { wall(0, 0, 512, 256, "#d2c8b2"); for (const x of [0, 120, 250, 380, 500]) wall(x, 0, 12, 256, "#40302a"); wall(0, 58, 512, 10, "#40302a"); lit(30, 92, 80, 80, "#e2b878", "#a5793f"); grid(30, 92, 80, 80, 3, 3, "#40302a"); lit(266, 84, 108, 164, "#e4ba7c", "#94693a"); lit(140, 92, 104, 100, "#dcae6e", "#94693a"); people(140, 192, 104, 2); grid(140, 92, 104, 100, 5, 1, "#40302a"); wall(260, 78, 120, 50, "#2f3f63"); word("そば", 320, 104, 36, "#e6e0d0", "900"); lit(396, 92, 90, 90, "#d9a868", "#8f6335"); grid(396, 92, 90, 90, 4, 2, "#40302a"); },
    yakiniku() { wall(0, 0, 512, 256, "#4a302a"); G.g.fillStyle = "rgba(20,8,6,.45)"; for (let y = 0; y < 256; y += 12) G.g.fillRect(0, y, 512, 2); lit(150, 10, 212, 50, "#e09a4e", "#b56a2c"); word("焼肉", 256, 36, 42, "#2a100a", "900"); lit(22, 84, 304, 120, "#eab070", "#95592c"); people(22, 204, 304, 6); for (const x of [98, 174, 250]) { bar(x - 2, 84, 5, 44, "#8a5a3a"); bar(x - 14, 126, 28, 8, "#8a5a3a"); } grid(22, 84, 304, 120, 4, 1, "#1d1412"); lit(362, 84, 120, 162, "#db984f", "#7a4a26"); bar(420, 84, 4, 162); },
  };
  const upper = [
    () => { boards("#38261c", "#281a13"); for (const x of [30, 190, 350]) { lit(x, 70, 132, 120, "#c98f50", "#7a5028"); grid(x, 70, 132, 120, 6, 2, "#281a13"); } },
    () => { wall(0, 0, 512, 256, "#c4b9a2"); wall(0, 230, 512, 26, "#40302a"); for (const x of [40, 210, 380]) { lit(x, 66, 96, 128, "#d6a868", "#83592f"); grid(x, 66, 96, 128, 2, 2, "#40302a"); } },
    () => { wall(0, 0, 512, 256, "#2b2d33"); lit(24, 58, 464, 140, "#cfa26a", "#7a5836"); people(24, 196, 464, 8); grid(24, 58, 464, 140, 8, 1, "#17181c"); },
    () => { wall(0, 0, 512, 256, "#50352c"); G.g.fillStyle = "rgba(20,8,6,.4)"; for (let y = 0; y < 256; y += 12) G.g.fillRect(0, y, 512, 2); for (const x of [36, 156, 276, 396]) { wall(x - 6, 52, 92, 154, "#b8a88c"); lit(x, 58, 80, 142, "#d2a164", "#7d532c"); grid(x, 58, 80, 142, 2, 3, "#241814"); } },
  ];
  const SIGN = { conv: ["コンビニ", "#e6e0d2", "#5a2236"], izakaya: ["居酒屋", "#d9a55c", "#24130a"], ramen: ["ラーメン", "#8a2f26", "#f3e6cc"], sushi: ["鮨", "#e4dcc8", "#22242c"], bistro: ["BAR", "#25423a", "#e6cc90"], cafe: ["珈琲", "#4a3526", "#f0dfbe"], soba: ["そば", "#2f3f63", "#ece4d0"], yakiniku: ["焼肉", "#c4702e", "#200c06"] };
  const paint = (which) => (g) => { g.scale(K, K); G = which === "g" ? { g, e: scratch } : { g: scratch, e: g }; const cell = (k, f) => { const x = (k % 4) * 512, y = Math.floor(k / 4) * 256; for (const q of [G.g, G.e]) { q.save(); q.translate(x, y); q.beginPath(); q.rect(0, 0, 512, 256); q.clip(); } f(); G.g.restore(); G.e.restore(); }; KINDS.forEach((n, k) => cell(k, ground[n])); upper.forEach((f, k) => cell(8 + k, f)); KINDS.forEach((n, k) => { const c = SIGN[n], x = (k % 8) * 256, cs = [...c[0]]; for (const q of [G.g, G.e]) { q.fillStyle = c[1]; q.fillRect(x, 768, 256, 256); q.fillStyle = c[2]; q.textAlign = "center"; q.textBaseline = "middle"; const px = Math.min(110, 230 / cs.length); cs.forEach((ch, i) => { q.save(); q.translate(x + 128, 768 + 128 + (i - (cs.length - 1) / 2) * px); q.scale(1.9, 1); q.font = `900 ${px * 0.92}px ${JP}`; q.fillText(ch, 0, 0); q.restore(); }); } }); };
  // the same random numbers twice, so colours and glow line up
  let scratch; canvasTex(8, 8, (g) => { scratch = g; });
  const again = (which) => { r = rnd(72); return canvasTex(2048 * K, 1024 * K, paint(which)); };
  const col = again("g"), em = again("e");
  const frontM = noOutline(toon(0xffffff, { map: col, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0.78 }));
  const body = { conv: toon(0xc9c5bb), izakaya: toon(0x3d281d), ramen: toon(0x26262b), sushi: toon(0xbfb39a), bistro: toon(0x25423a), cafe: toon(0x85837e), soba: toon(0xc4b9a2), yakiniku: toon(0x4a302a) };
  const roofM = toon(0x3a3d45), copingM = fine(toon(0x6a6660), 0.4), unitM = toon(0x9aa0a6), deckM = toon(0x7a5a3c), canvasM = [toon(0xd9d0bd), toon(0x7a2f47), toon(0x3c5a4c)], lantM = glow(0xe8743a), UP = { izakaya: 0, sushi: 1, soba: 1, ramen: 2, cafe: 2, conv: 2, bistro: 3, yakiniku: 3 };
  const RY = { "+z": 0, "-z": Math.PI, "+x": Math.PI / 2, "-x": -Math.PI / 2 }, count = {};
  function plate(B, w, h, x, y, z, ry, u0, u1, v0, v1) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); g.rotateY(ry); g.translate(x, y, z); B.put(frontM, g); }
  function shop(B, gl, kind, x0, x1, z0, z1, fronts, two) {
    count[kind] = (count[kind] || 0) + 1;
    const y = 0.16, H1 = 1.95, h = kind === "conv" || !two ? H1 : H1 + 1.6, k = KINDS.indexOf(kind), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B.box(body[kind], x0, x1, y, y + h, z0, z1); B.box(copingM, x0 - 0.06, x1 + 0.06, y + h, y + h + 0.14, z0 - 0.06, z1 + 0.06); B.box(roofM, x0 + 0.14, x1 - 0.14, y + h + 0.1, y + h + 0.15, z0 + 0.14, z1 - 0.14);
    fronts.forEach((f) => {
      const alongX = f[1] === "z", s = f[0] === "+" ? 1 : -1, w = alongX ? x1 - x0 : z1 - z0, px = alongX ? cx : s > 0 ? x1 + 0.012 : x0 - 0.012, pz = alongX ? (s > 0 ? z1 + 0.012 : z0 - 0.012) : cz, ry = RY[f];
      plate(B, w - 0.08, H1 - 0.05, px, y + (H1 - 0.05) / 2, pz, ry, (k % 4) / 4 + 0.001, ((k % 4) + 1) / 4 - 0.001, 1 - (Math.floor(k / 4) + 1) / 4 + 0.002, 1 - Math.floor(k / 4) / 4 - 0.002);
      if (h > H1) { const u = UP[kind]; plate(B, w - 0.08, 1.5, px, y + H1 + 0.8, pz, ry, u / 4 + 0.001, (u + 1) / 4 - 0.001, 0.252, 0.498); }
      // things that stand out from the front, placed by (offset along it, distance out)
      const at = (u, o) => (alongX ? [cx + u, (s > 0 ? z1 : z0) + s * o] : [(s > 0 ? x1 : x0) + s * o, cz + u]);
      const bx = (m, u, o, du, dv, y0, y1) => { const [a, b] = at(u, o); alongX ? B.box(m, a - du, a + du, y0, y1, b - dv, b + dv) : B.box(m, a - dv, a + dv, y0, y1, b - du, b + du); };
      if (kind === "bistro" || kind === "cafe") bx(canvasM[kind === "cafe" ? 0 : 1], 0, 0.36, w / 2 - 0.15, 0.36, y + 1.5, y + 1.56);
      if (kind === "conv") bx(copingM, 0, 0.22, w / 2, 0.22, y + 1.42, y + 1.47);
      if (kind === "izakaya" || kind === "yakiniku") for (let i = 0; i < 5; i++) { const [a, b] = at((i - 2) * (w / 5.6), 0.24), g = new THREE.SphereGeometry(0.13, 7, 5); g.scale(1, 1.3, 1); g.translate(a, y + 1.42, b); B.put(lantM, g); }
      if (kind === "sushi") for (const u of [-w * 0.42, -w * 0.3]) { const [a, b] = at(u, 0.28), g = new THREE.IcosahedronGeometry(0.24, 0); g.translate(a, y + 0.26, b); B.put(M.shrub, g); }
      // a projecting sign at one end
      const [sx, sz] = at(w / 2 - 0.12, 0.3), sy = y + (h > H1 ? H1 + 0.7 : 1.42), sh = h > H1 ? 1.25 : 0.8; alongX ? B.box(roofM, sx - 0.05, sx + 0.05, sy - sh / 2, sy + sh / 2, sz - 0.24, sz + 0.24) : B.box(roofM, sx - 0.24, sx + 0.24, sy - sh / 2, sy + sh / 2, sz - 0.05, sz + 0.05);
      for (const q of [1, -1]) plate(B, 0.42, sh - 0.06, sx + (alongX ? q * 0.056 : 0), sy, sz + (alongX ? 0 : q * 0.056), alongX ? (q * Math.PI) / 2 : q > 0 ? 0 : Math.PI, k / 8 + 0.002, (k + 1) / 8 - 0.002, 0.004, 0.246);
      const [gx, gz] = at(0, 0.7); gl[kind === "conv" ? 1 : 0].push([gx, y + 0.7, gz]);
    });
    // roof: a terrace on some, plant on the others
    if (two && (kind === "cafe" || kind === "bistro")) { B.box(deckM, x0 + 0.3, x1 - 0.3, y + h + 0.15, y + h + 0.2, z0 + 0.3, z1 - 0.3); for (const u of [-0.28, 0.28]) { const a = cx + u * (x1 - x0), b = cz + u * 0.6 * (z1 - z0); B.cyl(M.dark, a, y + h + 0.2, b, 0.03, 0.03, 1.1, 5); B.cyl(canvasM[count[kind] % 3], a, y + h + 1.2, b, 0.03, 0.7, 0.32, 8); B.cyl(M.wood, a, y + h + 0.5, b, 0.3, 0.3, 0.04, 8); } }
    else { B.box(unitM, x0 + 0.5, x0 + 1.3, y + h + 0.15, y + h + 0.65, z0 + 0.5, z0 + 1.0); B.box(unitM, x0 + 1.6, x0 + 2.2, y + h + 0.15, y + h + 0.5, z0 + 0.5, z0 + 1.0); if (kind !== "conv") B.cyl(unitM, x1 - 0.6, y + h + 0.1, z0 + 0.6, 0.16, 0.16, 0.8, 8); }
  }
  // shops side by side along one line; a convenience store takes a wider lot
  // (list: [kind] for one storey, [kind, 2] for two)
  function row(B, gl, axis, a0, a1, b0, b1, fronts, list) { const W = list.map(([k]) => (k === "conv" ? 1.4 : k === "sushi" || k === "ramen" ? 0.86 : 1)), sum = W.reduce((x, y) => x + y, 0), gap = 0.28, unit = (a1 - a0 - gap * (list.length - 1)) / sum; let u = a0; list.forEach(([k, two], i) => { const v = u + W[i] * unit; const F = i === list.length - 1 ? [...fronts, axis === "x" ? "+x" : "+z"] : fronts; /* the end of a row shows a front too */ axis === "x" ? shop(B, gl, k, u, v, b0, b1, F, two) : shop(B, gl, k, b0, b1, u, v, F, two); u = v + gap; }); }
  function area(Z, f) {
    const B = bag(), gl = [[], []]; // gl: warm and cool light pools in front of the doors
    f(B, gl); for (const me of B.build(Z.shops)) if (me.material === frontM) me.castShadow = false;
    glows(Z.shops, gl[0], 3.0, 0xffb469, 0.34); if (gl[1].length) glows(Z.shops, gl[1], 3.4, 0xdfeaf2, 0.36);
  }
  const pave = (B, a, b, c, d) => B.tile(paving, 6, a, b, c, d, 0.15, 0.175), lane = (B, a, b, c, d) => B.tile(paleStone, 3, a, b, c, d, 0.15, 0.185);
  const table = (B, x, z, i) => { B.cyl(M.wood, x, 0.6, z, 0.36, 0.36, 0.05, 8); B.cyl(M.dark, x, 0.18, z, 0.04, 0.04, 1.6, 5); B.cyl(canvasM[i % 3], x, 1.6, z, 0.03, 0.85, 0.36, 8); for (const s of [-1, 1]) B.box(M.dark, x + s * 0.6 - 0.13, x + s * 0.6 + 0.13, 0.18, 0.52, z - 0.13, z + 0.13); };
  const { back, leftFront, leftBack, roads } = zones;
  // behind the site: a lane of small places, two rows facing each other
  area(back, (B, gl) => { pave(B, -14, 11, -28, -16); lane(B, -13.7, 10.7, -23.2, -21.2);
    row(B, gl, "x", -13.6, 10.6, -27.6, -23.7, ["+z", "-z"], [["soba"], ["izakaya", 2], ["yakiniku", 2], ["ramen"], ["cafe", 2], ["conv"]]);
    row(B, gl, "x", -13.6, 10.6, -20.6, -16.8, ["-z", "+z"], [["ramen"], ["bistro", 2], ["izakaya"], ["sushi"], ["soba"], ["yakiniku", 2]]); });
  // left front: a convenience store on the corner and a cafe on the main road; terraces in the lane behind
  area(leftFront, (B, gl) => { pave(B, -28, -14, -6, 11); lane(B, -22, -20, -6, 6.4);
    row(B, gl, "x", -27.6, -14.4, 6.8, 10.7, ["+z", "-z"], [["conv"], ["cafe", 2]]);
    row(B, gl, "z", -5.8, 6.4, -27.6, -23.6, ["+x", "-x"], [["bistro", 2], ["izakaya"], ["soba", 2]]); row(B, gl, "z", -5.8, 6.4, -18.4, -14.5, ["-x", "+x"], [["sushi"], ["ramen"], ["yakiniku", 2]]); [-3.6, 0.2, 4].forEach((z, i) => table(B, -22.7, z, i)); });
  area(leftBack, (B, gl) => { pave(B, -28, -14, -28, -6); lane(B, -22, -20, -28, -6);
    row(B, gl, "z", -27.6, -6.2, -27.6, -23.6, ["+x", "-x"], [["cafe", 2], ["ramen"], ["yakiniku", 2], ["sushi"], ["izakaya", 2]]); row(B, gl, "z", -27.6, -6.2, -18.4, -14.5, ["-x", "+x"], [["izakaya", 2], ["soba"], ["bistro", 2], ["ramen"], ["cafe", 2]]); [-24, -16, -9].forEach((z, i) => table(B, -19.4, z, i + 1)); });
  // across both roads: the shopfronts that face the new tower, open to the station side as well
  area(roads, (B, gl) => { pave(B, -28, 14, 23.2, 28); pave(B, 23.2, 28, -28, 14); pave(B, 23.2, 28, 23.2, 28);
    row(B, gl, "x", -27.6, 13.6, 23.8, 27.5, ["+z", "-z"], [["izakaya", 2], ["ramen"], ["cafe", 2], ["conv"], ["bistro", 2], ["sushi"], ["yakiniku", 2], ["ramen"], ["cafe", 2]]);
    row(B, gl, "z", -27.6, 13.6, 23.8, 27.5, ["+x", "-x"], [["bistro", 2], ["soba"], ["yakiniku", 2], ["conv"], ["sushi"], ["izakaya", 2], ["cafe", 2], ["ramen"], ["bistro", 2]]);
    shop(B, gl, "conv", 23.8, 27.6, 23.8, 27.6, ["-x", "+z", "-z", "+x"]); });
}
