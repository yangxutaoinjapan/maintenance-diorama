// What stands in the square besides the services: the fountain in its middle and the
// shopping houses on the places no service has taken yet. Nothing here follows a
// schedule and nothing carries words. Same pens and colour kinds as models.js.
import { Bag, C, rnd, tree } from "./kit.js";
import { sides, plate, grow } from "./offices.js";

const TOPS = [9.6, 9.4, 11.2];
export const mallTop = (i) => TOPS[i % 3];

const GOODS = ["g#c8553d", "g#d9a441", "g#5f8f5a", "g#8a6fa8", "g#5f8fb8", "g#c97a9a"];
// a shop front between a and b on the wall at z: glass, goods, a blind over it
function shop(w, a, b, z, tone, q) {
  w.open("f#5b4636", a, b, 0.1, 0.42, z, z + 0.12, "flrt")
    .open("w#ffd2a0", a + 0.1, b - 0.1, 0.46, 2.1, z, z + 0.04, "f")
    .open("f#39414f", a, b, 2.1, 2.22, z, z + 0.14, "flrtd");
  for (let u = a + 0.25; u < b - 0.35; u += 0.38) {
    const h = 0.25 + q() * 0.6;
    w.open(GOODS[Math.floor(q() * 6)], u, u + 0.24, 0.5, 0.5 + h, z + 0.04, z + 0.06, "f");
  }
  w.quad(tone, [a, 2.45, z], [b, 2.45, z], [b, 2.02, z + 0.85], [a, 2.02, z + 0.85], [0, 0.89, 0.45]);
  w.quad(tone, [a, 2.02, z + 0.85], [b, 2.02, z + 0.85], [b, 1.9, z + 0.85], [a, 1.9, z + 0.85], [0, 0, 1]);
}
// rows of lit shop floors on the front and both sides
function floors(w, x0, x1, z0, z1, ys, h, q, bay = 1.5, keep = "flr") {
  for (const y of ys) {
    const row = (a, b, put) => {
      const n = Math.max(1, Math.round((b - a) / bay)),
        s = (b - a) / n;
      for (let i = 0; i < n; i++) put(q() < 0.86 ? (q() < 0.7 ? "w#ffc98e" : "w#ffe2b8") : "w#a9c2e6", a + i * s + 0.07, a + (i + 1) * s - 0.07);
    };
    if (keep.includes("f")) row(x0 + 0.2, x1 - 0.2, (c, a, b) => w.open(c, a, b, y, y + h, z1, z1 + 0.03, "f"));
    if (keep.includes("l")) row(z0 + 0.4, z1 - 0.2, (c, a, b) => w.open(c, x0 - 0.03, x0, y, y + h, a, b, "l"));
    if (keep.includes("r")) row(z0 + 0.4, z1 - 0.2, (c, a, b) => w.open(c, x1, x1 + 0.03, y, y + h, a, b, "r"));
  }
}
// tables under parasols before the door
function terrace(w, list) {
  for (const [x, z, c] of list) {
    w.tube(C.steel, [x, 0.1, z], [x, 1.75, z], 0.035, 0.035, 5)
      .cyl(c, x, 1.55, z, 0.85, 0.36, 8, 0.03)
      .cyl("f#d9b176", x, 0.6, z, 0.36, 0.05, 8)
      .ball("g#ffe2ae", x, 1.42, z, 0.07, 0.07, 0.07, 6, 4);
    for (const s of [-1, 1]) w.box("t#8a6a48", x + s * 0.62 - 0.14, x + s * 0.62 + 0.14, 0.1, 0.44, z - 0.14, z + 0.14);
  }
}
const bulbs = (w, A, B, n, sag = 0.5) => {
  for (let i = 0; i <= n; i++) {
    const k = i / n,
      y = A[1] + (B[1] - A[1]) * k - sag * 4 * k * (1 - k);
    w.ball("g#ffdf9c", A[0] + (B[0] - A[0]) * k, y, A[2] + (B[2] - A[2]) * k, 0.07, 0.07, 0.07, 5, 4);
  }
};
// a big picture made of colour only: a low sun over hills
function screen(w, x0, x1, y0, y1, z) {
  w.open("f#20242e", x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, z, z + 0.12, "flrtd");
  const n = 9,
    sky = ["#3a3f86", "#54479a", "#7d4f9f", "#a95a98", "#cf6a86", "#e98672", "#f3a566", "#f7c071", "#f9d58c"],
    h = (y1 - y0) / n,
    Z = z + 0.13;
  for (let i = 0; i < n; i++) w.open("g" + sky[i], x0, x1, y1 - (i + 1) * h, y1 - i * h, z + 0.12, Z, "f");
  const cx = x0 + (x1 - x0) * 0.62,
    cy = y0 + (y1 - y0) * 0.42,
    P = (r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  w.poly("g#fff0c4", Array.from({ length: 20 }, (_, i) => P((y1 - y0) * 0.17, (i / 20) * 6.2832)), Z + 0.01);
  const m = 14,
    X = (i) => x0 + ((x1 - x0) * i) / m;
  for (const [c, base, amp, f, ph] of [
    ["g#4a3a78", 0.34, 0.09, 0.9, 0.4],
    ["g#2a2a58", 0.2, 0.07, 1.3, 2.1],
  ]) {
    const H = (i) => y0 + (y1 - y0) * (base + amp * Math.sin(i * f * 0.6 + ph));
    for (let i = 0; i < m; i++)
      w.poly(c, [[X(i), y0], [X(i + 1), y0], [X(i + 1), H(i + 1)], [X(i), H(i)]], Z + (base < 0.3 ? 0.03 : 0.02));
  }
}

// yard: the ground behind the house, filled with a lower wing
export function buildMall(kind, yard) {
  const bag = new Bag(),
    w = bag.at(),
    q = rnd(31 + kind * 17),
    k = kind % 3,
    halos = [[0, 1.6, 3.9, 0xffc27a, 8, 0.28]];
  if (k === 0) {
    // two pale wings, a glass hall between them, a garden on the roof
    const Y = 7.7;
    for (const s of [-1, 1]) {
      const a = s < 0 ? -5.4 : 1.9,
        b = s < 0 ? -1.9 : 5.4;
      w.open("f#d6d2c8", a, b, 0.1, Y, -5.4, 2.4, "flrb")
        .open("f#bcb8ae", a - 0.08, b + 0.08, Y, Y + 0.45, -5.4, 2.5, "flr")
        .open("f#bcb8ae", a - 0.04, b + 0.04, 2.6, 2.95, -5.4, 2.52, "flrtd");
      shop(w, a + 0.15, (a + b) / 2 - 0.06, 2.4, s < 0 ? "f#c8553d" : "f#3f8f86", q);
      shop(w, (a + b) / 2 + 0.06, b - 0.15, 2.4, s < 0 ? "f#d9a441" : "f#8a6fa8", q);
      floors(w, a, b, -5.4, 2.4, [0.46], 1.7, q, 1.7, s < 0 ? "l" : "r");
      floors(w, a, b, -5.4, 2.4, [3.3, 5.6], 1.6, q, 1.6, s < 0 ? "fl" : "r");
      // slim fins of light down the outer edge
      const e = s < 0 ? a + 0.02 : b - 0.02;
      w.box("g#ffd9a0", e - 0.05, e + 0.05, 3.1, Y, 2.42, 2.5);
    }
    screen(w, 2.15, 5.15, 3.4, 7.1, 2.42);
    w.open("n#8c8478", -5.4, 5.4, Y, Y + 0.12, -5.4, 2.4, "t");
    // the hall: a bay of glass, four floors high, gently bowed
    const n = 7,
      top = 9.0,
      R = 4.4,
      zc = -1.05,
      P = (i) => {
        const a = ((i / n) * 2 - 1) * 0.447;
        return [Math.sin(a) * R, zc + Math.cos(a) * R + 0.2];
      };
    for (let i = 0; i < n; i++) {
      const A = P(i),
        B = P(i + 1),
        m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - zc],
        l = Math.hypot(...m),
        N = [m[0] / l, 0, m[1] / l];
      for (const [y0, y1, c] of [
        [0.15, 2.7, "w#ffdcb0"],
        [2.95, 4.95, "w#ffd2a0"],
        [5.2, 7.1, "w#ffe2b8"],
        [7.35, top, "w#ffcf98"],
      ])
        w.quad(c, [A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], N);
      for (const y of [2.8, 5.05, 7.2, top]) w.bar("f#cbd3dd", [A[0], y, A[1]], [B[0], y, B[1]], 0.16);
      w.bar("f#cbd3dd", [A[0], 0.1, A[1]], [A[0], top, A[1]], 0.08);
      w.quad("f#cbd3dd", [A[0], top, A[1]], [B[0], top, B[1]], [B[0], top, -4.6], [A[0], top, -4.6], [0, 1, 0]);
    }
    w.open("f#34507a", -1.9, 1.9, Y, top, -4.6, 2.9, "lrb").bar("f#cbd3dd", [P(n)[0], 0.1, P(n)[1]], [P(n)[0], top, P(n)[1]], 0.08);
    w.box("f#e2ddd0", -2.3, 2.3, 2.55, 2.75, 2.9, 4.5).open("g#fff0cf", -2.1, 2.1, 2.5, 2.55, 3.1, 4.3, "d");
    for (const x of [-2.1, 2.1]) w.tube("f#cbd3dd", [x, 0.1, 4.3], [x, 2.55, 4.3], 0.07, 0.07, 7);
    // the garden on the left wing
    w.open(C.lawn, -5.1, -2.2, Y + 0.12, Y + 0.3, -1.2, 2.1, "flrt");
    for (const [x, z] of [[-4.5, 1.4], [-3.0, 1.5], [-4.6, -0.4]]) tree(w, x, z, 0.6, "f#5c8a48", Y + 0.3);
    bulbs(w, [-5.2, Y + 1.7, 2.1], [-2.1, Y + 1.7, 2.1], 9);
    for (const x of [-5.2, -2.1]) w.tube(C.dark, [x, Y, 2.1], [x, Y + 1.75, 2.1], 0.03, 0.03, 5);
    // the other wing: a winter garden under glass, tables round it
    w.open("f#e2ddd0", 2.4, 5.0, Y + 0.12, Y + 0.3, -3.6, 0.2, "flrt").open("f#6f97bd", 2.6, 4.8, Y + 0.3, Y + 1.3, -3.4, 0, "lr").open("p#a87a48", 2.6, 4.8, Y + 0.3, Y + 1.3, -0.02, 0, "f");
    w.quad("f#6f97bd", [2.6, Y + 1.3, 0], [3.7, Y + 1.85, 0], [3.7, Y + 1.85, -3.4], [2.6, Y + 1.3, -3.4], [-0.45, 0.89, 0]);
    w.tri("p#a87a48", [2.6, Y + 1.3, -0.01], [4.8, Y + 1.3, -0.01], [3.7, Y + 1.85, -0.01], [0, 0, 1]);
      terrace(w, [[-4.3, 4.6, "f#c8553d"], [-2.9, 5.1, "f#e8e4da"], [3.2, 5.0, "f#3f8f86"], [4.7, 4.5, "f#e8e4da"]]);
  } else if (k === 1) {
    // a market hall: brick arches, a long glass vault lit from inside
    const Y = 5.2,
      r = 4.9;
    w.open("f#9c5a45", -5.2, 5.2, 0.1, Y, -5.4, 2.2, "flrb").open("f#d0c2a8", -5.3, 5.3, Y, Y + 0.3, -5.4, 2.32, "flrt").open("f#d0c2a8", -5.28, 5.28, 2.72, 2.95, -5.4, 2.32, "flrtd");
    const arch = (x, wd, y0, h, c) => {
      const P = [[x - wd, y0], [x + wd, y0], [x + wd, y0 + h]];
      for (let i = 1; i < 10; i++) P.push([x + Math.cos((i / 10) * Math.PI) * wd, y0 + h + Math.sin((i / 10) * Math.PI) * wd]);
      P.push([x - wd, y0 + h]);
      w.poly(c, P, 2.24);
      for (let i = 0; i < 10; i++)
        w.bar("f#d0c2a8", [x + Math.cos((i / 10) * Math.PI) * wd, y0 + h + Math.sin((i / 10) * Math.PI) * wd, 2.26], [x + Math.cos(((i + 1) / 10) * Math.PI) * wd, y0 + h + Math.sin(((i + 1) / 10) * Math.PI) * wd, 2.26], 0.14);
      w.bar("f#39414f", [x, y0, 2.27], [x, y0 + h + wd, 2.27], 0.06).bar("f#39414f", [x - wd, y0 + h, 2.27], [x + wd, y0 + h, 2.27], 0.06);
    };
    for (const x of [-3.6, 0, 3.6]) arch(x, x ? 1.05 : 1.25, 3.1, x ? 0.6 : 0.65, "g#d99a5a");
    shop(w, -5.0, -2.2, 2.2, "f#3f6b4f", q);
    shop(w, 2.2, 5.0, 2.2, "f#c8553d", q);
    w.open("w#ffdcb0", -1.7, 1.7, 0.12, 2.6, 2.2, 2.24, "f");
    for (const x of [-1.75, -0.6, 0.6, 1.75]) w.box("f#39414f", x - 0.05, x + 0.05, 0.1, 2.65, 2.22, 2.32);
    floors(w, -5.2, 5.2, -5.4, 2.2, [0.6, 3.2], 1.6, q, 1.7, "lr");
    const n = 12,
      V = (i) => [-Math.cos((i / n) * Math.PI) * r, Y + 0.3 + Math.sin((i / n) * Math.PI) * 3.4];
    for (let i = 0; i < n; i++) {
      const A = V(i),
        B = V(i + 1),
        m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - Y + 1],
        l = Math.hypot(...m);
      w.quad(i % 2 ? "g#8a6238" : "g#a87a48", [A[0], A[1], -5.2], [B[0], B[1], -5.2], [B[0], B[1], 2.0], [A[0], A[1], 2.0], [m[0] / l, m[1] / l, 0]);
      for (const z of [-3.4, -1.6, 0.2, 2.02]) w.bar("f#cbbd9f", [A[0], A[1], z], [B[0], B[1], z], 0.12);
      w.tri("g#c98f52", [0, Y + 0.3, 2.0], [A[0], A[1], 2.0], [B[0], B[1], 2.0], [0, 0, 1]);
      if (i) w.bar("f#cbbd9f", [0, Y + 0.3, 2.05], [A[0], A[1], 2.05], 0.07);
    }
    bulbs(w, [-5.1, 3.0, 5.3], [0, 3.1, 5.3], 11);
    bulbs(w, [0, 3.1, 5.3], [5.1, 3.0, 5.3], 11);
    for (const x of [-5.1, 0, 5.1]) w.tube(C.dark, [x, 0.1, 5.3], [x, 3.1, 5.3], 0.04, 0.04, 5);
    for (const [x, c] of [[-4, "f#c8553d"], [-2.3, "f#e0b24a"], [2.3, "f#5f8fb8"], [4, "f#6f9a4e"]]) {
      // a stall
      w.box("t#8a6a48", x - 0.65, x + 0.65, 0.1, 0.75, 4.1, 4.7);
      for (let i = 0; i < 5; i++) w.ball(["f#d9603a", "f#e0b24a", "f#6f9a4e"][i % 3], x - 0.5 + i * 0.25, 0.83, 4.4, 0.12, 0.12, 0.2, 6, 4);
      w.quad(c, [x - 0.8, 1.95, 4.0], [x + 0.8, 1.95, 4.0], [x + 0.8, 1.6, 5.0], [x - 0.8, 1.6, 5.0], [0, 0.94, 0.33]);
      for (const u of [-0.72, 0.72]) w.tube(C.steel, [x + u, 0.1, 4.05], [x + u, 1.95, 4.05], 0.03, 0.03, 5);
    }
    halos.push([0, Y + 1.8, 2.4, 0xffb870, 10, 0.24]);
  } else {
    // a department store: bands of light round soft corners, a picture house on the roof
    const Y = 9.0,
      round = (y0, y1, c, e, f = 1.6) => {
        // front and both sides with rounded front corners
        const P = [[-5.3 - e, -5.4]];
        for (let i = 0; i <= 5; i++) P.push([-5.3 + f - Math.cos((i / 5) * 1.5708) * (f + e), 2.4 - f + Math.sin((i / 5) * 1.5708) * (f + e)]);
        for (let i = 5; i >= 0; i--) P.push([5.3 - f + Math.cos((i / 5) * 1.5708) * (f + e), 2.4 - f + Math.sin((i / 5) * 1.5708) * (f + e)]);
        P.push([5.3 + e, -5.4]);
        for (let i = 0; i < P.length - 1; i++) {
          const A = P[i],
            B = P[i + 1],
            l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
            N = [-(B[1] - A[1]) / l, 0, (B[0] - A[0]) / l],
            parts = c[0] === "w" ? Math.max(1, Math.round(l / 1.5)) : 1;
          for (let j = 0; j < parts; j++) {
            const L = (k) => [A[0] + ((B[0] - A[0]) * k) / parts, A[1] + ((B[1] - A[1]) * k) / parts],
              a = L(j),
              b = L(j + 1);
            w.quad(c, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], N);
          }
          if (e > 0.1) for (const [y, up] of [[y1, 1], [y0, -1]]) w.tri(c, [0, y, -2], [A[0], y, A[1]], [B[0], y, B[1]], [0, up, 0]);
        }
      };
    round(0.1, 2.75, "w#ffdcb0", 0);
    for (let i = 0; i < 3; i++) {
      const y = 2.75 + i * 2.05;
      round(y, y + 0.85, "f#e2ddd0", 0.16);
      round(y + 0.85, y + 2.05, i % 2 ? "w#ffd2a0" : "w#ffc98e", 0);
    }
    round(Y - 0.1, Y + 0.45, "f#e2ddd0", 0.16);
    round(2.62, 2.74, "f#c9a45a", 1.0);
    for (const x of [-3.4, -1.3, 1.3, 3.4]) w.box("f#39414f", x - 0.06, x + 0.06, 0.1, 2.7, 2.4, 2.5);
    for (let i = 0; i < 9; i++) w.open(GOODS[i % 6], -3.2 + i * 0.75, -2.9 + i * 0.75, 0.3, 0.8 + q() * 0.7, 2.42, 2.45, "f");
    w.open("f#9c5a45", -3.4, 2.2, Y + 0.45, Y + 2.0, -4.6, -0.4, "flrbt");
    for (let i = 0; i < 12; i++) w.ball("g#ffdf9c", -3.2 + i * 0.47, Y + 1.8, -0.34, 0.08, 0.08, 0.08, 5, 4);
    w.box("f#6a7280", 2.8, 4.4, Y + 0.45, Y + 1.4, -4.2, -2);
    terrace(w, [[-4.2, 4.9, "f#e0b24a"], [-2.6, 5.3, "f#e8e4da"], [2.6, 5.3, "f#c8553d"], [4.2, 4.9, "f#e8e4da"]]);
    halos.push([0, 5.5, 3, 0xffc27a, 11, 0.18]);
  }
  if (yard) {
    const H = [5.1, 4.6, 5.4][k],
      wall = ["f#d6d2c8", "f#9c5a45", "f#e2ddd0"][k];
    for (const s of sides(w, yard, true)) {
      s.put(wall, 0, s.len, 0.1, H, -0.02, 0, "o");
      s.put("f#bcb8ae", -0.08, s.len + 0.08, H - 0.1, H + 0.35, -0.1, 0.1, "oabt");
      const n = Math.max(1, Math.round(s.len / 1.9));
      for (const y of [0.5, 3.0]) for (let i = 0; i < n; i++) if (q() < 0.8 && !(s.nz > 0.9 && Math.abs(s.pen.x + ((i + 0.5) * s.len) / n) < 6)) s.put(q() < 0.7 ? "w#ffc98e" : "w#ffe2b8", ((i + 0.12) * s.len) / n, ((i + 0.88) * s.len) / n, y, y + 1.6, 0, 0.03, "o");
    }
    plate(w, "n#8c8478", yard, H + 0.05, 1);
    roofKit(w, yard, H + 0.05, q);
  }
  return { bag, halos };
}

// what lies on a low roof at the back: a lawn, plant boxes, a skylight or two
export function roofKit(w, yard, y, q) {
  const P = grow(yard, -1.3),
    cx = P.reduce((a, p) => a + p[0], 0) / P.length,
    cz = P.reduce((a, p) => a + p[1], 0) / P.length;
  plate(w, C.lawn, grow(yard, -1.0), y + 0.05, 1);
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5);
    for (let j = 0; j < n; j++) if (q() < 0.55) w.ball("f#5c8a48", a[0] + ((b[0] - a[0]) * j) / n, y + 0.25, a[1] + ((b[1] - a[1]) * j) / n, 0.42, 0.34, 0.42, 6, 4);
  });
  w.box("t#6a7280", cx - 1.3, cx + 1.3, y, y + 0.9, cz - 0.7, cz + 0.6);
  for (const x of [-0.8, 0, 0.8]) w.cyl("f#4d5561", cx + x, y + 0.9, cz, 0.28, 0.12, 8);
}

// r: the outer edge. White glow takes the colour of the platform's state.
export function buildFountain(r) {
  const bag = new Bag(),
    w = bag.at();
  w.arc("t#aca392", r + 0.35, 0, 6.2832, 0.1, 0.26, 48, 0.9)
    .arc("t#c4b8a2", r, 0, 6.2832, 0.1, 0.72, 48, 0.42, "t#a08d74")
    .arc("g#ffffff", r - 0.43, 0, 6.2832, 0.5, 0.56, 48, 0.05)
    .arc("g#ffffff", r + 0.03, 0, 6.2832, 0.2, 0.24, 48, 0.05)
    .ring("f#2c5560", 0, 0.44, 0, 1.0, r - 0.4, 48)
    .arc("t#c4b8a2", 1.35, 0, 6.2832, 0.1, 0.95, 24, 0.3, "t#a08d74")
    .arc("g#ffffff", 1.08, 0, 6.2832, 0.84, 0.9, 24, 0.05)
    .ring("f#2c5560", 0, 0.8, 0, 0, 1.08, 24)
    .cyl("t#c4b8a2", 0, 0.7, 0, 0.34, 0.9, 10, 0.2)
    .cyl("g#ffffff", 0, 1.6, 0, 0.2, 0.12, 10, 0.26);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.2832;
    w.cyl("g#ffffff", Math.sin(a) * r * 0.74, 0.44, Math.cos(a) * r * 0.74, 0.09, 0.06, 6);
  }
  return bag;
}

// the office towers across the street behind: plain slabs of glass, whole floors lit, fewer lights the further up
export function officesBehind(w, x0, x1, zf) {
  const q = rnd(41),
    KIND = [
      { h: 27, glass: "n#24344e", edge: "n#59606c", bay: 0, tone: "w#8d8068" },
      { h: 19, glass: "n#2c2b2e", edge: "n#77746d", bay: 1.0, tone: "w#8f7a58" },
      { h: 35, glass: "n#263850", edge: "n#7d8691", bay: 0, tone: "w#6f7c8c", step: 24 },
      { h: 23, glass: "n#24344e", edge: "n#5d5b57", bay: 0.8, tone: "w#8d8068" },
      { h: 41, glass: "n#2c2b2e", edge: "n#59606c", bay: 1.3, tone: "w#857a66", step: 31 },
      { h: 21, glass: "n#263850", edge: "n#8c8478", bay: 0, tone: "w#8f7a58" },
      { h: 30, glass: "n#24344e", edge: "n#59606c", bay: 1.0, tone: "w#6f7c8c", step: 18 },
      { h: 24, glass: "n#2c2b2e", edge: "n#7d8691", bay: 0, tone: "w#8d8068" },
    ],
    F = 1.75,
    n = Math.max(4, Math.round((x1 - x0) / 10.4)),
    pitch = (x1 - x0 - 1.2) / n;
  for (let i = 0; i < n; i++) {
    const k = KIND[i % 8],
      a = x0 + 0.6 + i * pitch,
      b = a + pitch - 1.7,
      z1 = zf - (i % 3) * 0.7,
      z0 = z1 - 11 + (i % 3) * 0.7,
      side = (a + b) / 2 < 0 ? 1 : -1, // the side that looks to the middle
      X = side > 0 ? b : a;
    // the lobby: a glass hall two floors high behind columns
    w.box(k.glass, a + 0.8, b - 0.8, 0, 3.6, z0, z1 - 0.9).open("w#c99f68", a + 1, b - 1, 0.15, 3.2, z1 - 0.9, z1 - 0.87, "f");
    for (let u = a + 0.3; u <= b - 0.2; u += (b - a - 0.6) / 4) w.box("n#8c8478", u - 0.16, u + 0.16, 0, 3.6, z1 - 0.5, z1 - 0.18);
    let xa = a,
      xb = b;
    for (let y = 3.6, f = 0; y < k.h - 0.5; y += F, f++) {
      if (k.step && y > k.step && xa === a && xb === b) {
        w.box(k.edge, xa, xb, y, y + 0.2, z0, z1);
        if (side > 0) xa += (b - a) * 0.34;
        else xb -= (b - a) * 0.34;
      }
      w.open(k.glass, xa, xb, y, y + F, z0, z1, "flr").open(k.edge, xa - 0.05, xb + 0.05, y + F - 0.34, y + F, z0, z1 + 0.08, "flrtd");
      const share = q() < 0.62 ? 0.78 : 0.08; // a floor at work, or a dark one
      let on = q() < share;
      const m = Math.round((xb - xa) / 2.2),
        s = (xb - xa) / m;
      for (let j = 0; j < m; j++) {
        if (q() < 0.35) on = q() < share;
        if (on) w.open(k.tone, xa + j * s + 0.06, xa + (j + 1) * s - 0.06, y + 0.08, y + F - 0.4, z1, z1 + 0.03, "f");
      }
      for (let j = 0; j < 4; j++)
        if (q() < share * 0.8) w.open(k.tone, side > 0 ? xb : xa - 0.03, side > 0 ? xb + 0.03 : xa, y + 0.08, y + F - 0.4, z1 - 0.2 - (j + 1) * 2.2, z1 - 0.3 - j * 2.2, side > 0 ? "r" : "l");
    }
    const top = 3.6 + Math.ceil((k.h - 4.1) / F) * F;
    if (k.bay)
      for (let u = a; u <= b + 0.01; u += (b - a) / Math.round((b - a) / k.bay)) {
        const h = u < xa - 0.01 || u > xb + 0.01 ? 3.6 + Math.ceil((k.step - 3.6) / F) * F : top;
        w.open(k.edge, u - 0.06, u + 0.06, 3.6, h, z1, z1 + 0.22, "flr");
      }
    // plant behind louvres
    w.box("n#3c4049", xa + 0.9, xb - 0.9, top, top + 1.8, z1 - 7, z1 - 1.2);
    for (let u = xa + 1.1; u < xb - 1; u += 0.5) w.open("n#59606c", u, u + 0.12, top, top + 1.7, z1 - 1.2, z1 - 1.1, "flr");
    w.box("g#ff3a22", xb - 1.2, xb - 1, top + 1.8, top + 2, z1 - 2, z1 - 1.8);
  }
}
