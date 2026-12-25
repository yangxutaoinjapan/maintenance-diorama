// The office buildings of the square: seven shapes that share nothing but a storey height.
// Each storey is one or more outlines seen from above, so a tower may twist, lean, step
// back or stand on two legs. models.js builds them storey by storey and refits them.
import { C, tree } from "./kit.js";

const PI = Math.PI;
export const G = 3.4, // the lobby
  FH = 1.6; // an office floor
export const floorY = (i) => 0.1 + (i ? G + (i - 1) * FH : 0);
// outlines run from the back left corner along the left side, the front and the right side
const rect = (x0, x1, z0, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
const round = (cx, cz, r, n = 20) =>
  Array.from({ length: n }, (_, i) => {
    const a = PI + (i + 0.5) * ((2 * PI) / n);
    return [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
  });
const turned = (cx, cz, h, cut, a) =>
  [[-h, -h + cut], [-h, h - cut], [-h + cut, h], [h - cut, h], [h, h - cut], [h, -h + cut], [h - cut, -h], [-h + cut, -h]].map(([x, z]) => [
    cx + x * Math.cos(a) + z * Math.sin(a),
    cz - x * Math.sin(a) + z * Math.cos(a),
  ]);
const bowed = (x0, x1, z0, zs, zf, n = 7) => [
  [x0, z0],
  ...Array.from({ length: n + 1 }, (_, i) => {
    const k = (i / n) * 2 - 1;
    return [x0 + ((x1 - x0) * i) / n, zf - (zf - zs) * k * k];
  }),
  [x1, z0],
];

// n storeys; plan(i): the outlines of a storey; crew: where people can stand along the front; top: height of what is on the roof
export const LOOKS = [
  // a tower that turns as it climbs
  { n: 13, skin: "blade", plan: (i) => [turned(0, -1.6, 3.1, 0.9, 0.62 - i * 0.082)], crew: [-1.7, 0, 1.6], top: 2.6 },
  // boxes stacked a little out of line, a garden on every shelf
  {
    n: 11,
    skin: "box",
    plan: (i) => [i < 1 ? rect(-3.9, 3.9, -4.8, 1.3) : i < 4 ? rect(-4.9, 3.0, -4.8, 2.1) : i < 7 ? rect(-2.8, 4.9, -4.8, 1.0) : rect(-4.5, 2.4, -4.8, 1.9)],
    crew: [-2, -0.4, 1.9],
    top: 1.8,
  },
  // two legs and a bridge of four floors between them
  { n: 13, skin: "bronze", plan: (i) => (i && i < 9 ? [rect(-4.8, -1.5, -4.6, 1.3), rect(1.5, 4.8, -4.6, 1.3)] : [rect(-4.8, 4.8, -4.6, 1.3)]), crew: [-4, -2.4, 2.6], top: 1.5 },
  // a drum with a waist, held by a net of steel
  { n: 12, skin: "net", plan: (i) => [round(0, -1.6, ringAt(i))], crew: [-1.5, 0, 1.4], top: 2.6 },
  // floors that step back like a hillside, planted all the way up
  { n: 10, skin: "ribbon", plan: (i) => [rect(-4.9 + 0.62 * i, 4.8, -4.8, 2.1 - 0.17 * i)], crew: [1.6, 2.6, 3.6], top: 1.7 },
  // a bowed front that leans back, with a fin above the roof
  { n: 12, skin: "fins", plan: (i) => [bowed(-4.5, 4.5, -4.7, 0.6 - 0.13 * i, 2.1 - 0.13 * i)], crew: [-2, 0, 2], top: 2.8 },
  // a slim shaft carrying a wide head
  { n: 10, skin: "grid", plan: (i) => [i < 1 ? rect(-3.0, 3.0, -4.6, 0.9) : i < 6 ? rect(-3.3, 3.3, -4.6, 0.6) : rect(-4.9, 4.9, -4.8, 2.2)], crew: [-2.2, -0.4, 1.8], top: 1.7 },
];
function ringAt(i) {
  const k = (i - 6) / 6;
  return 3.15 + 0.6 * k * k;
}
export const lookOf = (i) => LOOKS[i % LOOKS.length];
// the same building with a wing that fills the ground behind it: yard is that ground as an outline,
// in the building's own frame. The two upper floors of the wing step back.
export function withYard(look, yard) {
  if (!yard) return look;
  const low = Math.min(5, look.n - 5),
    top = low + 2;
  return { ...look, wing: top, yard, plan: (i) => (i < top ? [...look.plan(i), i < low ? yard : grow(yard, -1.25)] : look.plan(i)) };
}
const isWing = (look, i, k) => !!look.wing && i < look.wing && k === look.plan(i).length - 1;
export const topOf = (i) => floorY(lookOf(i).n) + lookOf(i).top;

// glass; slab: the edge of a floor, sh high, so out; pier: upright, pw wide, out deep, one every bay
const SKIN = {
  blade: { glass: "f#34507a", slab: "f#e2ddd0", sh: 0.2, so: 0.2, pier: "f#cbd3dd", pw: 0.05, out: 0.08, bay: 1.05 },
  box: { glass: "f#2f4661", slab: "f#59606c", sh: 0.26, so: 0.05, pier: "f#59606c", pw: 0.06, out: 0.09, bay: 1.3 },
  bronze: { glass: "f#3b3a40", slab: "f#59606c", sh: 0.3, so: 0.06, pier: "f#b08050", pw: 0.09, out: 0.26, bay: 0.72 },
  net: { glass: "f#2c5560", slab: "f#cbd3dd", sh: 0.16, so: 0.08, pier: "f#59606c", pw: 0.04, out: 0.04, bay: 1.2 },
  ribbon: { glass: "f#2b4160", slab: "f#e2ddd0", sh: 0.56, so: 0.14, pier: "f#59606c", pw: 0.05, out: 0.04, bay: 1.6 },
  fins: { glass: "f#24344e", slab: "f#59606c", sh: 0.22, so: 0.05, pier: "f#e6ebf0", pw: 0.07, out: 0.32, bay: 0.66 },
  grid: { glass: "f#2b4160", slab: "f#d6d2c8", sh: 0.32, so: 0.3, pier: "f#d6d2c8", pw: 0.24, out: 0.3, bay: 1.38 },
};
const OLD = { glass: "f#3c4552", slab: "f#77746d", pier: "f#77746d" }; // before the refit: blind panes, tired edges
const KEEP = { o: "f", a: "l", b: "r", t: "t", d: "d" };

// the sides of an outline that can be seen. put(c, u0, u1, y0, y1, out0, out1, keep): u along the side, out away from it;
// keep: o outside, a and b the two ends, t top, d underside
export const sides = (w, P, all = false) => {
  const list = [];
  P.forEach((A, i) => {
    const B = P[(i + 1) % P.length],
      dx = B[0] - A[0],
      dz = B[1] - A[1],
      len = Math.hypot(dx, dz);
    if (len < 0.05 || (!all && dx / len < -0.4)) return; // n.z is dx / len
    const pen = w.sub(A[0], 0, A[1], Math.atan2(-dz, dx));
    list.push({
      len,
      nx: -dz / len,
      nz: dx / len,
      pen,
      put: (c, u0, u1, y0, y1, o0, o1, keep = "oabt") => pen.open(c, u0, u1, y0, y1, o0, o1, [...keep].map((k) => KEEP[k]).join("")),
    });
  });
  return list;
};
export const plate = (w, c, P, y, up = 1) => {
  for (let i = 1; i < P.length - 1; i++) w.tri(c, [P[0][0], y, P[0][1]], [P[i][0], y, P[i][1]], [P[i + 1][0], y, P[i + 1][1]], [0, up, 0]);
};
export const grow = (P, d) => {
  const x = P.reduce((a, p) => a + p[0], 0) / P.length,
    z = P.reduce((a, p) => a + p[1], 0) / P.length;
  return P.map((p) => {
    const l = Math.hypot(p[0] - x, p[1] - z) || 1;
    return [p[0] + ((p[0] - x) / l) * d, p[1] + ((p[1] - z) / l) * d];
  });
};
export const boundsOf = (Ps) => {
  const p = Ps.flat();
  return [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
};
// how far forward the front of a storey stands at x
export function frontAt(Ps, x) {
  let best = -99;
  for (const P of Ps)
    P.forEach((A, i) => {
      const B = P[(i + 1) % P.length],
        a = Math.min(A[0], B[0]),
        b = Math.max(A[0], B[0]);
      if (x < a || x > b || b - a < 1e-6) return;
      best = Math.max(best, A[1] + ((B[1] - A[1]) * (x - A[0])) / (B[0] - A[0]));
    });
  return best > -99 ? best : boundsOf(Ps)[3];
}

// ---------- one storey, finished ----------
export function storey(w, look, i, worn) {
  const k = { ...SKIN[look.skin], ...(worn ? OLD : {}) },
    y = floorY(i),
    h = i ? FH : G,
    head = look.skin === "grid" && i < 6;
  if (head) Object.assign(k, { pier: worn ? OLD.pier : "f#59606c", pw: 0.07, out: 0.12, sh: 0.2, so: 0.06, slab: worn ? OLD.slab : "f#59606c", bay: 0.8 });
  for (const [kP, P] of look.plan(i).entries()) {
    const wing = isWing(look, i, kP);
    if (!i && !wing) {
      // the lobby: glass set back behind round columns, the floor above as its ceiling
      const Q = grow(P, -0.85);
      for (const s of sides(w, Q, true)) s.put(k.glass, 0, s.len, y, y + h, -0.03, 0, "o");
      plate(w, "f#d6d2c8", P, y + h - 0.32, -1);
      for (const s of sides(w, P)) {
        s.put(k.slab, 0, s.len, y + h - 0.32, y + h, 0, 0.1, "otd");
        const n = Math.max(1, Math.round(s.len / 2.4));
        for (let j = 0; j <= n; j++) {
          if (s.len < 1.6 && j) continue;
          const u = Math.min(s.len - 0.18, Math.max(0.18, (s.len * j) / n));
          s.pen.cyl(worn ? "f#77746d" : "f#cbd3dd", u, y, -0.2, 0.13, h - 0.32, 8);
        }
      }
      for (const s of sides(w, Q)) {
        const n = Math.max(1, Math.round(s.len / 1.5));
        for (let j = 0; j <= n; j++) s.put("f#59606c", Math.max(0, (s.len * j) / n - 0.03), Math.min(s.len, (s.len * j) / n + 0.03), y, y + h - 0.32, 0, 0.07, "oab");
      }
      continue;
    }
    for (const s of sides(w, P, true)) s.put(k.glass, 0, s.len, y, y + h, -0.02, 0, "o");
    const edge = grow(P, k.so);
    plate(w, k.slab, edge, y + h, 1);
    plate(w, k.slab, edge, y, -1);
    for (const s of sides(w, P, wing)) {
      s.put(k.slab, -k.so, s.len + k.so, y + h - k.sh, y + h, 0, k.so, "otdab");
      const n = Math.max(1, Math.round(s.len / k.bay));
      if (k.pw > 0.045)
        for (let j = 0; j <= n; j++) {
          const u = (s.len * j) / n;
          s.put(k.pier, Math.max(-0.02, u - k.pw / 2), Math.min(s.len + 0.02, u + k.pw / 2), y, y + h, 0, k.out, "oab");
        }
    }
    if (wing) {
      if (i === look.wing - 1 || i === look.wing - 3) plate(w, k.slab, edge, y + h + 0.02, 1);
      continue;
    }
    if (look.skin === "box") {
      // a pale frame round every box
      const c = worn ? OLD.slab : "f#e2ddd0",
        first = [1, 4, 7].includes(i),
        last = [3, 6, 10].includes(i);
      for (const s of sides(w, P)) {
        if (first) s.put(c, -0.24, s.len + 0.24, y - 0.02, y + 0.26, 0, 0.24, "otdab");
        if (last) s.put(c, -0.24, s.len + 0.24, y + h - 0.3, y + h + 0.02, 0, 0.24, "otdab");
        for (const u of [0.12, s.len - 0.12]) s.put(c, u - 0.16, u + 0.16, y, y + h, 0, 0.24, "oab");
      }
      if (last && i < 10) plate(w, c, grow(P, 0.24), y + h + 0.03, 1);
      if (first) plate(w, c, grow(P, 0.24), y - 0.03, -1);
    }
    if (look.skin === "net") {
      const A = grow(P, 0.16),
        B = grow(look.plan(Math.min(look.n - 1, i + 1))[0], 0.16),
        n = A.length,
        c = worn ? OLD.pier : "f#e6ebf0";
      for (let j = i % 2; j < n; j += 2) {
        const a = A[j];
        for (const d of [1, -1]) {
          const b = B[(j + d + n) % n];
          if (a[1] < -3.4 && b[1] < -3.4) continue;
          w.bar(c, [a[0], y, a[1]], [b[0], y + h, b[1]], 0.13);
        }
      }
    }
    if (look.skin === "ribbon" && i < look.n - 1 && !worn) {
      // the shelf left by the floor above, planted
      const q = look.plan(i + 1)[0],
        t = y + h;
      w.open(C.lawn, P[0][0] + 0.1, q[0][0] - 0.02, t, t + 0.16, -4.6, P[1][1] - 0.05, "flrt");
      for (let z = -4.2; z < P[1][1] - 0.3; z += 0.62) w.ball("f#5c8a48", P[0][0] + 0.32, t + 0.3, z, 0.27, 0.25, 0.32, 6, 4);
    }
  }
}

// ---------- the lit rooms ----------
// Whole floors work late or have gone home. Office light is whiter than what people have at home.
const LIT = ["w#f0d8ae", "w#e6d6bb", "w#c3d0df", "w#f3cf98"];
export function windows(w, look, i, acc, q) {
  const k = SKIN[look.skin],
    y = floorY(i),
    h = i ? FH : G;
  if (!i) {
    const Ps = look.plan(0),
      Q = grow(Ps[0], -0.85),
      zd = frontAt([Q], 0);
    for (const s of sides(w, Q)) {
      const n = Math.max(1, Math.round(s.len / 1.5)),
        b = s.len / n;
      for (let j = 0; j < n; j++) s.put("w#ffdfb2", j * b + 0.04, (j + 1) * b - 0.04, y + 0.05, y + h - 0.36, 0, 0.02, "o");
    }
    // behind the glass: a wall of thin light in the service's colour, the desk, a row of lifts
    const e = Math.min(2.6, boundsOf([Q])[1] - 0.5);
    for (let x = -e; x <= e; x += 0.22) if (Math.abs(x) > 0.85) w.open("g#d9b98a", x, x + 0.06, y + 1.2, y + 2.6, zNear(Q, x), zNear(Q, x) + 0.04, "f");
    for (const s of [-1, 1]) {
      const a = s < 0 ? -e : 1.0,
        b = s < 0 ? -1.0 : e;
      w.open("g#7a5434", a, b, y + 0.05, y + 0.62, zNear(Q, (a + b) / 2), zNear(Q, (a + b) / 2) + 0.05, "f").open("p" + acc, a, b, y + 0.62, y + 0.68, zNear(Q, (a + b) / 2), zNear(Q, (a + b) / 2) + 0.07, "ft");
    }
    // lamps in the ceiling outside
    for (const s of sides(w, Ps[0])) for (let u = 0.6; u < s.len - 0.3; u += 1.2) s.put("p#ffe2ae", u - 0.1, u + 0.1, y + h - 0.36, y + h - 0.325, -0.55, -0.35, "od");
    w.open("g#dcbb8c", -0.5, 0.5, y + 0.05, y + 2.0, zd + 0.02, zd + 0.05, "f"); // the way in
    if (!look.wing) return;
  }
  const busy = q() < 0.8,
    tone = LIT[Math.floor(q() * 4)];
  let on = q() < (busy ? 0.85 : 0.2);
  for (const [kP, P] of look.plan(i).entries())
    for (const s of sides(w, P, isWing(look, i, kP))) {
      const wing = isWing(look, i, kP);
      if (!i && !wing) continue;
      const n = Math.max(1, Math.round(s.len / (wing ? 2.1 : 1.75))),
        b = s.len / n;
      for (let j = 0; j < n; j++) {
        if (q() < 0.3) on = q() < (busy ? 0.8 : 0.16);
        if (on && !(wing && s.nz > 0.9 && Math.abs(s.pen.x + (j + 0.5) * b) < 4.6)) s.put(q() < 0.85 ? tone : LIT[Math.floor(q() * 4)], j * b + 0.03, (j + 1) * b - 0.03, y + 0.06, y + h - k.sh - 0.04, 0, 0.022, "o");
      }
    }
  if (!i) return;
  // one line of light in the service's own colour
  const c = "p" + acc;
  if (look.skin === "box" && [4, 7].includes(i)) for (const s of sides(w, look.plan(i)[0])) s.put(c, 0, s.len, y - 0.1, y - 0.04, 0.1, 0.2, "od");
  if (look.skin === "bronze")
    for (const [P, u] of i < 9 ? [[look.plan(i)[0], 1], [look.plan(i)[1], 0]] : []) {
      const s = sides(w, P).find((v) => v.nz > 0.9);
      s.put(c, u ? s.len - 0.05 : -0.03, u ? s.len + 0.03 : 0.05, y, y + h, 0.02, 0.3, "oab");
    }
  if (look.skin === "bronze" && i === 9) w.open(c, -1.45, 1.45, y - 0.07, y - 0.01, 1.1, 1.36, "fd");
  if (look.skin === "grid" && i === 6) for (const s of sides(w, look.plan(i)[0])) s.put(c, 0, s.len, y - 0.1, y - 0.03, -0.12, 0.02, "od");
  if (look.skin === "blade") {
    const a = look.plan(i)[0],
      b = look.plan(Math.min(look.n - 1, i + 1))[0];
    for (const j of [2, 3]) w.bar(c, [a[j][0], y, a[j][1]], [b[j][0], y + h, b[j][1]], 0.09);
  }
}
const zNear = (Q, x) => frontAt([Q], x) + 0.03;

// ---------- an open storey: slab, columns, core, work lamps ----------
export function bones(w, look, i) {
  const y = floorY(i),
    h = i ? FH : G;
  for (const [kP, P] of look.plan(i).entries()) {
    const p = grow(P, -0.05),
      [x0, x1, z0, z1] = boundsOf([isWing(look, i, kP) ? grow(P, -2) : P]),
      cx = (x0 + x1) / 2,
      e = Math.min(1.5, (x1 - x0) / 2 - 0.6);
    plate(w, "f#a7adb5", p, y + 0.04, 1);
    for (const s of sides(w, p)) {
      s.put("f#a7adb5", 0, s.len, y - 0.14, y + 0.04, -0.02, 0, "o");
      const n = Math.max(1, Math.round(s.len / 2.4));
      for (let j = 0; j < n; j++) s.pen.open(C.primer, (s.len * j) / n - 0.09, (s.len * j) / n + 0.09, y, y + h, -0.3, -0.12, "flr");
      s.put(C.primer, 0, s.len, y + h - 0.3, y + h - 0.14, -0.24, -0.14, "ot");
      if (s.nz > 0.7 && s.len > 0.8) s.put("g#ffe2ae", 0.3, s.len - 0.3, y + h - 0.36, y + h - 0.3, -0.8, -0.72, "od");
    }
    w.open("t#8d939b", cx - e, cx + e, y, y + h, z0 + 0.8, z0 + 2.4, "flr");
    if (i % 3 === 1) w.box(C.ply, cx - e, cx - e + 0.8, y + 0.04, y + 0.4, z1 - 1.8, z1 - 1.2);
  }
}

// ---------- what stands on the roof ----------
export function crown(w, look, acc) {
  const y = floorY(look.n),
    Ps = look.plan(look.n - 1),
    P = Ps[0],
    [x0, x1, z0, z1] = boundsOf(Ps),
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    red = (x, h, z) => w.box("g#ff3a22", x - 0.09, x + 0.09, h, h + 0.18, z - 0.09, z + 0.09);
  plate(w, "f#59606c", P, y + 0.04, 1);
  const cooling = (a, b, za, zb, h = 0.8) => {
    w.box("t#6a7280", a, b, y + 0.04, y + h, za, zb);
    for (let x = a + 0.4; x < b - 0.2; x += 0.8) w.cyl("f#4d5561", x, y + h, (za + zb) / 2, 0.28, 0.12, 8);
  };
  const screen = (Q, hAt, step = 0.34, c = "f#cbd3dd") => {
    // upright blades round the edge
    for (const s of sides(w, Q, true)) {
      const n = Math.max(1, Math.round(s.len / step));
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) * s.len) / n;
        s.put(c, u - 0.045, u + 0.045, y, y + hAt(s, u), -0.18, 0.02, "oabt");
      }
    }
  };
  if (look.skin === "blade") {
    const top = grow(P, -0.1);
    screen(top, () => 1.5);
    for (const s of sides(w, top, true)) s.put("p#8f7f66", 0, s.len, y + 0.1, y + 1.15, -0.28, -0.24, "o");
    for (const s of sides(w, top, true)) s.put("f#e2ddd0", 0, s.len, y + 1.5, y + 1.62, -0.24, 0.06, "oabtd");
    w.tube("f#e6ebf0", [cx, y, cz], [cx, y + 2.6, cz], 0.09, 0.03, 6);
    red(cx, y + 2.55, cz);
  } else if (look.skin === "box") {
    w.open(C.ply, x0 + 0.4, x1 - 0.4, y + 0.04, y + 0.1, z0 + 2.6, z1 - 0.4, "flrt");
    for (let j = 0; j < 4; j++) tree(w, x0 + 0.9 + j * 1.65, z1 - 0.9, 0.48, "f#5c8a48", y + 0.1);
    w.open("f#34507a", x0 + 1, x1 - 1.2, y + 0.1, y + 1.3, z0 + 0.6, z0 + 2.5, "flr").box("f#e2ddd0", x0 + 0.8, x1 - 1, y + 1.3, y + 1.42, z0 + 0.4, z0 + 2.8);
    w.open("p#8f7044", x0 + 1.1, x1 - 1.3, y + 0.2, y + 1.2, z0 + 2.5, z0 + 2.53, "f");
    red(x1 - 0.5, y + 0.1, z0 + 0.5);
  } else if (look.skin === "bronze") {
    screen(grow(P, -0.12), () => 1.1, 0.3, "f#b08050");
    cooling(x0 + 1, x1 - 1, z0 + 1, z0 + 3);
    cooling(x0 + 1.6, x1 - 1.6, z0 + 3.8, z0 + 5, 0.6);
    for (const x of [x0 + 0.3, x1 - 0.3]) red(x, y + 1.1, z1 - 0.3);
  } else if (look.skin === "net") {
    const top = grow(P, 0.1);
    screen(top, () => 1.3, 0.3);
    for (const s of sides(w, top, true)) s.put("p#8f7f66", 0, s.len, y + 0.1, y + 1.0, -0.3, -0.26, "o");
    for (const s of sides(w, grow(P, 0.2), true)) s.put("f#e6ebf0", -0.05, s.len + 0.05, y + 1.3, y + 1.46, -0.2, 0.05, "otd");
    for (const s of sides(w, grow(P, 0.2))) s.put("p" + acc, 0, s.len, y + 1.34, y + 1.42, 0.05, 0.07, "o");
    w.tube("f#e6ebf0", [cx, y, cz], [cx, y + 2.6, cz], 0.08, 0.03, 6).cyl("f#cbd3dd", cx + 1.2, y + 0.04, cz, 0.05, 0.8, 6).ball("f#e6ebf0", cx + 1.2, y + 1.05, cz, 0.42, 0.42, 0.42, 9, 6);
    red(cx, y + 2.55, cz);
  } else if (look.skin === "ribbon") {
    // glass for the sun, tilted, and a pergola
    for (let j = 0; j < 4; j++) {
      const x = x0 + 0.5 + j * 1.25;
      w.quad("f#34507a", [x, y + 0.2, z1 - 0.6], [x + 1.1, y + 0.2, z1 - 0.6], [x + 1.1, y + 0.75, z1 - 1.7], [x, y + 0.75, z1 - 1.7], [0, 0.9, 0.43]);
      w.bar("f#cbd3dd", [x, y + 0.18, z1 - 0.6], [x + 1.1, y + 0.18, z1 - 0.6], 0.07);
    }
    w.box("f#e2ddd0", x0 + 0.8, x1 - 0.6, y + 0.04, y + 1.3, z0 + 0.6, z0 + 2.4).open("p" + acc, x0 + 0.8, x1 - 0.6, y + 1.1, y + 1.18, z0 + 2.4, z0 + 2.43, "f");
    red(x1 - 0.8, y + 1.3, z0 + 1);
  } else if (look.skin === "fins") {
    const rise = (x) => 0.5 + 2.2 * ((x - x0) / (x1 - x0)) ** 1.6;
    P.slice(1, -2).forEach((A, j) => {
      const B = P[j + 2];
      w.quad("f#cbd3dd", [A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + rise(B[0]), B[1] - 0.1], [A[0], y + rise(A[0]), A[1] - 0.1], [0, 0, 1]);
      w.quad("f#59606c", [A[0], y, A[1] - 0.14], [B[0], y, B[1] - 0.14], [B[0], y + rise(B[0]), B[1] - 0.14], [A[0], y + rise(A[0]), A[1] - 0.14], [0, 0, -1]);
      w.bar("p" + acc, [A[0], y + rise(A[0]) + 0.05, A[1] - 0.1], [B[0], y + rise(B[0]) + 0.05, B[1] - 0.1], 0.1);
    });
    cooling(x0 + 1.4, x1 - 1.2, z0 + 0.5, z0 + 2);
    red(x1 - 0.2, y + 2.75, z1 - 1.6);
  } else {
    w.open(C.lawn, x0 + 0.4, x1 - 0.4, y + 0.04, y + 0.18, z0 + 3, z1 - 0.4, "flrt");
    for (const [x, z] of [[-3.8, 1.2], [-1.6, 0.6], [0.8, 1.3], [3.4, 0.7]]) tree(w, x, z, 0.52, "f#5c8a48", y + 0.18);
    cooling(x0 + 1, x1 - 1, z0 + 0.6, z0 + 2.2, 1.1);
    red(x1 - 0.4, y + 0.1, z0 + 0.5);
  }
}

// the way in: a revolving door under a plain steel portal
export function entrance(w, look, acc) {
  const z = frontAt([grow(look.plan(0)[0], -0.85)], 0) + 0.62,
    H = 2.2;
  w.cyl("f#39414f", 0, H, z, 0.82, 0.2, 20).cyl("f#59606c", 0, 0.04, z, 0.84, 0.05, 20);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = s * (0.75 + i * 0.27) + PI / 2,
        b = a + s * 0.24;
      w.quad("f#6f97bd", [Math.cos(a) * 0.78, 0.09, z + Math.sin(a) * 0.78], [Math.cos(b) * 0.78, 0.09, z + Math.sin(b) * 0.78], [Math.cos(b) * 0.78, H, z + Math.sin(b) * 0.78], [Math.cos(a) * 0.78, H, z + Math.sin(a) * 0.78], [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]);
    }
  for (const a of [0.5, 2.07]) w.bar("f#cbd3dd", [Math.cos(a) * 0.72, 1.1, z + Math.sin(a) * 0.72], [-Math.cos(a) * 0.72, 1.1, z - Math.sin(a) * 0.72], 0.05);
  w.bar("f#cbd3dd", [0, 0.09, z], [0, H, z], 0.07).open("p" + acc, -0.7, 0.7, H + 0.06, H + 0.13, z + 0.78, z + 0.83, "f");
}
export function forecourt(w) {
  for (let x = -5.4; x < 5.3; x += 1.8)
    for (let z = 2.3; z < 5.6; z += 1.1) w.open(Math.round(x + z * 3) & 1 ? "n#b9b0a0" : "n#aca392", x, x + 1.78, 0, 0.04, z, z + 1.08, "t");
  // two long planters with a light under the rim, and seats let into them
  for (const s of [-1, 1]) {
    const a = s < 0 ? -5.3 : 2.0,
      b = s < 0 ? -2.0 : 5.3;
    w.box("t#5d5b57", a, b, 0, 0.42, 4.5, 5.3).open("g#e0b478", a, b, 0.05, 0.1, 5.3, 5.32, "f").open(C.lawn, a + 0.1, b - 0.1, 0.42, 0.5, 4.6, 5.2, "t");
    for (let x = a + 0.4; x < b - 0.2; x += 0.55) w.ball("f#5c8a48", x, 0.62, 4.9, 0.3, 0.24 + 0.06 * Math.sin(x * 5), 0.26, 6, 4);
    tree(w, s * 4.4, 4.9, 0.95, "f#5c8a48", 0.42);
    w.box("t#a87848", s * 2.9 - 0.7, s * 2.9 + 0.7, 0.42, 0.5, 5.0, 5.4);
  }
}

// the wing's roof, once the building stands
export function wingRoof(w, look, kit, q) {
  const low = floorY(look.wing - 2),
    y = floorY(look.wing);
  kit(w, grow(look.yard, -1.25), y + 0.06, q);
  // a strip of green on the step below
  const A = grow(look.yard, -0.35),
    n = A.length;
  A.forEach((a, i) => {
    const b = A[(i + 1) % n],
      m = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8);
    if (b[0] - a[0] > 0 && Math.abs(b[1] - a[1]) < 0.5) return; // the side against the tower
    for (let j = 0; j < m; j++) w.ball("f#5c8a48", a[0] + ((b[0] - a[0]) * (j + 0.5)) / m, low + 0.24, a[1] + ((b[1] - a[1]) * (j + 0.5)) / m, 0.36, 0.26, 0.36, 6, 4);
  });
}

// ---------- a bridge between two buildings whose services belong together ----------
// where a line from the middle of a building leaves it on storey i; d is a direction in the building's own frame
export function rimAt(look, i, d) {
  const o = [0, -1.6];
  let far = 0;
  for (const P of look.plan(i))
    P.forEach((A, k) => {
      const B = P[(k + 1) % P.length],
        ex = B[0] - A[0],
        ez = B[1] - A[1],
        det = d[1] * ex - d[0] * ez;
      if (Math.abs(det) < 1e-6) return;
      const t = ((A[1] - o[1]) * ex - (A[0] - o[0]) * ez) / det,
        u = (d[0] * (A[1] - o[1]) - d[1] * (A[0] - o[0])) / det;
      if (u >= 0 && u <= 1) far = Math.max(far, t);
    });
  return far;
}
// a glass tube along x from 0 to len; its light runs from one service's colour into the other's
export function bridge(w, len, ca, cb) {
  const H = 1.5,
    D = 0.72,
    n = Math.max(3, Math.round(len / 1.1)),
    s = len / n;
  w.open("f#e2ddd0", 0, len, -0.22, 0, -D - 0.08, D + 0.08, "fbtd").open("f#e2ddd0", 0, len, H, H + 0.16, -D - 0.08, D + 0.08, "fbtd");
  for (const [z, f] of [[D, "f"], [-D, "b"]]) {
    for (let i = 0; i < n; i++) w.open(i % 3 === 1 ? "p#d9bd92" : "p#cba878", i * s + 0.03, (i + 1) * s - 0.03, 0.02, H - 0.02, z - 0.01, z + 0.01, f);
    for (let i = 0; i <= n; i++) w.open("f#cbd3dd", i * s - 0.035, i * s + 0.035, 0, H, z - 0.03, z + 0.07, f + "lr");
    for (let i = 0; i < n; i++) w.bar("f#cbd3dd", [i * s, i % 2 ? H : 0, z + Math.sign(z) * 0.06], [(i + 1) * s, i % 2 ? 0 : H, z + Math.sign(z) * 0.06], 0.07);
    w.open("p" + ca, 0, len / 2, -0.15, -0.07, z + Math.sign(z) * 0.08 - 0.02, z + Math.sign(z) * 0.08 + 0.02, f + "d").open("p" + cb, len / 2, len, -0.15, -0.07, z + Math.sign(z) * 0.08 - 0.02, z + Math.sign(z) * 0.08 + 0.02, f + "d");
  }
  // people on their way across
  for (const [k, c] of [[0.24, "n#232c40"], [0.31, "n#4a3a30"], [0.68, "n#2f4a5c"]]) {
    const x = len * k;
    w.box(c, x - 0.13, x + 0.13, 0.02, 0.72, D + 0.0, D + 0.02).ball("n#d9b592", x, 0.86, D + 0.01, 0.11, 0.12, 0.02, 6, 4);
  }
}
