// What every plot shares: colours, machines, people, the site around a model,
// and the way a part comes and goes with the service's own progress.
import { Bag, rnd } from "./shapes.js";

export const C = {
  yellow: "t#f0b01e",
  orange: "t#e0692a",
  blue: "t#2f6fb0",
  red: "t#c8442e",
  white: "t#ece8de",
  grey: "t#a7abb2",
  mid: "t#7d8691",
  dark: "t#2e333d",
  ink: "t#1b1c20",
  glass: "t#3c5674",
  pane: "f#6f97bd",
  steel: "f#97a1ae",
  primer: "f#94604c",
  rust: "t#7d5140",
  ply: "t#b98f55",
  wood: "t#a87848",
  soil: "n#6b4f38",
  soil2: "n#59412e",
  sand: "n#a79777",
  conc: "t#b3b6ba",
  conc2: "t#8f959d",
  gravel: "n#6d6459",
  asphalt: "n#2c2f37",
  paving: "n#8d8375",
  kerb: "t#b9bbbf",
  paint: "n#e8e8e0",
  lawn: "n#46683f",
  stripe: "f#2b3a55",
  sack: "t#b39a6e",
  tarp: "t#3d6fa0",
  net: "f#5d8f6a",
  skin: "t#e6c3a0",
  lamp: "g#fff6e2",
  cool: "g#dfeaff",
  amber: "g#ffa53a",
  tail: "g#d8402a",
  on: "p#5fe0bd",
  warm: "p#ffd79a",
  screen: "p#bfe0ff",
};
const S = (a, b, p) => {
  const x = Math.max(0, Math.min(1, (p - a) / (b - a || 1e-6)));
  return x * x * (3 - 2 * x);
};
// schedules, in steps: 0 is the start of step 1, 6 the end of step 6
export const ON = () => 1,
  OFF = () => 0;
const tag = (f, temp) => {
  f.temp = temp;
  return f;
}; // temp: gone again by the end
export const io = (a, b, c = 90, d = 91) => tag((p) => S(a, b, p) * (1 - S(c, d, p)), c < 90); // comes in a..b, goes c..d
export const oi = (a, b, c, d) => (p) => Math.max(1 - S(a, b, p), S(c, d, p)); // is taken out a..b, put back c..d
export const gone = (a, b) => tag((p) => 1 - S(a, b, p), true);

// Collects the parts of one model. `mode` is "dev" (built from an empty lot) or
// "mnt" (a finished facility opened up, repaired and closed again).
export class Model {
  constructor(mode, accent = "#6fdcff") {
    this.mode = mode;
    this.accent = accent;
    this.parts = [];
    this.movers = [];
    this.layers = [];
  }
  // when = { dev, mnt } schedules. Left out: dev never; mnt always, or never for what only the building site had.
  pick(when = {}) {
    return this.mode === "dev" ? when.dev || OFF : when.mnt || (when.dev && when.dev.temp ? OFF : ON);
  }
  // style: rise (grows up from y), drop (comes down from h above), pop (scales from `at`), row (grows along x)
  part(when, style, draw, o = {}) {
    const e = this.pick(when);
    if (e === OFF) return;
    const b = new Bag();
    draw(b.at());
    this.parts.push({ e, style, bag: b, y: o.y || 0, h: o.h || 3.5, at: o.at || [0, 0, 0] });
  }
  // a part that moves by itself: anim(o, t, s) sets o.x o.y o.z o.ry o.rx o.rz o.k; s = { p, on, busy }
  mover(when, draw, anim, o = {}) {
    const e = this.pick(when);
    if (e === OFF) return;
    const b = new Bag();
    draw(b.at());
    this.movers.push({ e, bag: b, anim, o: { x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, k: 1, v: 1, ...o }, own: !!o.own });
  }

  // a stack of items (storeys, mast sections) kept in one geometry; range = (p, on) -> [first, last) in items; lamps: lit rooms, which switch by the range and not by power
  layer(when, n, draw, lamps = false) {
    const r = this.mode === "dev" ? when.dev : when.mnt;
    if (!r) return;
    const b = new Bag(),
      stops = [{}];
    for (let i = 0; i < n; i++) {
      draw(b.at(), i);
      stops.push(Object.fromEntries(Object.entries(b.k).map(([k, q]) => [k, q.p.length / 3])));
    }
    this.layers.push({ r, n, bag: b, stops, lamps });
  }

  // ---------- machines ----------
  digger(when, x, z, ry, amp = 0.9, col = C.yellow, y = 0, s = 1) {
    this.part(
      when,
      "pop",
      (w) => {
        const q = w.sub(x, y, z, ry * 0.5, s);
        for (const k of [-0.6, 0.6]) q.box(C.ink, -1.05, 1.05, 0, 0.42, k - 0.2, k + 0.2);
        q.cyl(C.dark, 0, 0.4, 0, 0.4, 0.12);
      },
      { at: [x, y, z] },
    );
    this.mover(
      when,
      (w) => {
        const u = w.sub(0, 0, 0, 0, s);
        u.box(col, -1.05, 0.6, 0.52, 1.15, -0.6, 0.6)
          .box(C.dark, -1.25, -0.95, 0.55, 1.1, -0.58, 0.58)
          .box(C.glass, 0, 0.66, 0.9, 1.6, 0.08, 0.6)
          .box(col, -0.02, 0.68, 1.6, 1.68, 0.06, 0.62)
          .box(C.lamp, 0.6, 0.68, 1.7, 1.82, 0.15, 0.5);
        u.bar(col, [0.5, 1, -0.2], [1.75, 2.35, -0.2], 0.24)
          .bar(col, [1.75, 2.35, -0.2], [2.75, 1.25, -0.2], 0.19)
          .bar(C.steel, [0.75, 0.8, -0.2], [1.45, 1.85, -0.2], 0.09)
          .box(C.dark, 2.5, 3, 0.7, 1.25, -0.5, 0.1);
      },
      (o, t, a) => {
        const c = t * 0.55 + x;
        o.ry = ry + amp * Math.sin(c) * a.busy;
        o.rz = -0.07 * Math.max(0, Math.sin(c * 2 + 1)) * a.busy;
      },
      { x, y, z, ry },
    );
  }
  dump(when, x, z, ry, load = C.soil, y = 0) {
    this.part(
      when,
      "pop",
      (w) => {
        const q = w.sub(x, y, z, ry);
        for (const a of [-1.3, -0.7, 1.35]) for (const s of [-1, 1]) q.tube(C.ink, [a, 0.27, s * 0.4], [a, 0.27, s * 0.62], 0.27);
        q.box(C.dark, -1.8, 1.8, 0.3, 0.5, -0.42, 0.42)
          .box(C.blue, 1, 1.85, 0.42, 1.45, -0.55, 0.55)
          .box(C.glass, 1.4, 1.87, 0.95, 1.3, -0.5, 0.5)
          .box(C.mid, -1.85, 0.85, 0.55, 1.2, -0.6, 0.6)
          .box(C.lamp, 1.86, 1.9, 0.55, 0.68, -0.45, 0.45)
          .box(C.tail, -1.9, -1.86, 0.5, 0.6, -0.5, 0.5);
        if (load) q.ball(load, -0.5, 1.15, 0, 1.1, 0.36, 0.52, 8, 5);
      },
      { at: [x, y, z] },
    );
  }
  truck(when, x, z, ry, load) {
    // a flatbed; load(pen) draws on the bed (top at 0.62, x -2.6..1.6)
    this.part(
      when,
      "pop",
      (w) => {
        const q = w.sub(x, 0, z, ry);
        for (const a of [-2.3, -1.7, 1, 2.2]) for (const s of [-1, 1]) q.tube(C.ink, [a, 0.27, s * 0.4], [a, 0.27, s * 0.62], 0.27);
        q.box(C.dark, -2.7, 2.5, 0.45, 0.62, -0.55, 0.55)
          .box(C.white, 1.75, 2.6, 0.42, 1.6, -0.55, 0.55)
          .box(C.glass, 2.15, 2.62, 1.05, 1.42, -0.5, 0.5)
          .box(C.lamp, 2.61, 2.65, 0.55, 0.68, -0.45, 0.45)
          .box(C.tail, -2.74, -2.7, 0.48, 0.58, -0.5, 0.5);
        load && load(q);
      },
      { at: [x, 0, z] },
    );
  }
  // a truck crane whose boom swings between two headings and whose hook goes up and down
  crane(when, x, z, ry, len, a0, a1, load, y = 0) {
    this.part(
      when,
      "pop",
      (w) => {
        const q = w.sub(x, y, z, ry);
        for (const a of [-1.6, -0.8, 0.8, 1.6]) for (const s of [-1, 1]) q.tube(C.ink, [a, 0.32, s * 0.5], [a, 0.32, s * 0.72], 0.32);
        q.box(C.yellow, -2.2, 2.2, 0.42, 0.8, -0.62, 0.62).box(C.lamp, 2.2, 2.24, 0.5, 0.64, -0.5, 0.5);
        for (const a of [-1.9, 1.9])
          q.box(C.dark, a - 0.1, a + 0.1, 0.35, 0.5, -1.4, 1.4)
            .box(C.ink, a - 0.25, a + 0.25, 0, 0.1, -1.6, -1.15)
            .box(C.ink, a - 0.25, a + 0.25, 0, 0.1, 1.15, 1.6);
      },
      { at: [x, y, z] },
    );
    const ex = len * 0.52,
      ey = 1.3 + len * 0.82,
      k = (f) => [-0.5 + (ex + 0.5) * f, 1.3 + (ey - 1.3) * f, 0],
      head = (t) => {
        const c = 0.5 - 0.5 * Math.cos(t * 0.4 + x + z),
          e = c * c * (3 - 2 * c);
        return a0 + (a1 - a0) * e;
      };
    this.mover(
      when,
      (u) =>
        u
          .box(C.yellow, -1.5, 0.4, 0.8, 1.4, -0.55, 0.55)
          .box(C.glass, 0, 0.7, 0.9, 1.6, 0.2, 0.6)
          .box(C.dark, -1.8, -1.3, 0.85, 1.5, -0.55, 0.55)
          .bar(C.yellow, k(0), k(0.45), 0.42)
          .bar(C.yellow, k(0.42), k(0.75), 0.32)
          .bar(C.yellow, k(0.72), k(1), 0.22)
          .bar(C.steel, [0.3, 1.2, 0], k(0.35), 0.16)
          .box(C.tail, ex - 0.1, ex + 0.1, ey, ey + 0.2, -0.1, 0.1),
      (o, t, a) => {
        o.ry = a.busy > 0.01 ? head(t) : a0;
      },
      { x, y, z, ry: a0 },
    );
    const drop = (t) => 0.5 - 0.5 * Math.cos((t * 0.4 + x + z) * 2);
    this.mover(
      when,
      (u) => {
        u.bar(C.dark, [0, 0, 0], [0, ey - 0.2, 0], 0.045);
      },
      (o, t, a) => {
        const h = a.busy > 0.01 ? head(t) : a0,
          lo = 1.6 + (ey - 4) * drop(t);
        o.x = x + Math.cos(h) * ex;
        o.z = z - Math.sin(h) * ex;
        o.y = y + lo;
        o.sy = Math.max(0.05, (ey - lo) / ey);
      },
      { x, y, z },
    );
    this.mover(
      when,
      (u) => {
        u.box(C.orange, -0.16, 0.16, 0, 0.4, -0.16, 0.16);
        u.bar(C.dark, [0, 0, 0], [-0.55, -0.5, 0], 0.04).bar(C.dark, [0, 0, 0], [0.55, -0.5, 0], 0.04);
        load && load(u);
      },
      (o, t, a) => {
        const h = a.busy > 0.01 ? head(t) : a0,
          lo = 1.6 + (ey - 4) * drop(t);
        o.x = x + Math.cos(h) * ex;
        o.z = z - Math.sin(h) * ex;
        o.y = y + lo - 0.35;
        o.ry = h * 0.5 + 0.15 * Math.sin(t * 0.8);
      },
      { x, y, z },
    );
  }
  // ---------- people: a little larger than life, so that they read from far away ----------
  person(when, pts, o = {}) {
    const coat = o.coat || C.orange,
      hat = o.hat || "t#f6d23a",
      s = o.s || 1.3,
      L = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])),
      sum = L.reduce((a, b) => a + b, 0) || 1,
      ph = o.ph ?? pts[0][0] * 1.7 + pts[0][1],
      y0 = o.y || 0;
    this.mover(
      when,
      (w) => {
        const q = w.sub(0, 0, 0, 0, s);
        q.box("t#2f3c55", -0.09, 0.09, 0, 0.34, -0.14, -0.02)
          .box("t#2f3c55", -0.09, 0.09, 0, 0.34, 0.02, 0.14)
          .box(coat, -0.12, 0.12, 0.34, 0.68, -0.18, 0.18);
        if (!o.plain) q.box("g#fff3c4", -0.125, 0.125, 0.47, 0.52, -0.185, 0.185);
        q.ball(C.skin, 0, 0.79, 0, 0.11, 0.12, 0.11, 7, 5);
        if (hat !== "none") q.ball(hat, 0, 0.83, 0, 0.145, 0.12, 0.145, 8, 5, 0.45);
        if (o.umbrella) q.bar(C.dark, [0.06, 0.45, 0.16], [0.02, 1.12, 0.05], 0.03).cyl(o.umbrella, 0.02, 0.98, 0.05, 0.44, 0.2, 8, 0.02);
        if (o.wave) q.bar(coat, [0, 0.62, 0.18], [0.06, 0.98, 0.32], 0.08);
        if (o.pole) q.bar(C.steel, [-1, 0.72, 0.16], [1, 0.72, 0.16], 0.07);
        if (o.tool) q.bar(C.dark, [0.1, 0.4, 0.2], [0.42, 0.75, 0.2], 0.05).box(C.steel, 0.36, 0.5, 0.7, 0.84, 0.12, 0.28);
      },
      (m, t, a) => {
        if (pts.length < 2) {
          m.x = pts[0][0];
          m.z = pts[0][1] + (o.zOf ? o.zOf(a.p) : 0);
          m.y = y0 + (o.yOf ? o.yOf(a.p) : 0) + (o.tool ? 0.05 * Math.abs(Math.sin(t * 5 + ph)) * a.busy : 0);
          m.rz = o.tool ? -0.16 - 0.16 * Math.sin(t * 5 + ph) * a.busy : 0;
          m.ry = (o.ry || 0) + 0.25 * Math.sin(t * 0.5 + ph);
          return;
        }
        let u = (((t * (o.v || 0.7) + ph * 2) % (2 * sum)) + 2 * sum) % (2 * sum),
          back = u > sum;
        if (back) u = 2 * sum - u;
        let i = 0;
        while (i < L.length - 1 && u > L[i]) {
          u -= L[i];
          i++;
        }
        const f = Math.min(1, u / (L[i] || 1)),
          A = pts[i],
          B = pts[i + 1];
        m.x = A[0] + (B[0] - A[0]) * f;
        m.z = A[1] + (B[1] - A[1]) * f + (o.zOf ? o.zOf(a.p) : 0);
        m.y = y0 + (o.yOf ? o.yOf(a.p) : 0) + 0.05 * Math.abs(Math.sin(t * 7 + ph));
        m.ry = -Math.atan2(B[1] - A[1], B[0] - A[0]) + (back ? Math.PI : 0);
      },
      { x: pts[0][0], z: pts[0][1], y: y0 },
    );
  }
  // welding: a bright point that sputters
  weld(when, list) {
    this.mover(
      when,
      (w) => w.ball("g#d8ecff", 0, 0, 0, 0.13, 0.13, 0.13, 6, 4),
      (o, t, a) => {
        const q = list[Math.floor(t * 0.35) % list.length];
        [o.x, o.y, o.z] = q;
        o.k = Math.sin(t * 23) * Math.sin(t * 7.3) > -0.1 ? 1.6 : 0.1;
        o.v = a.busy;
      },
      { own: true, spark: true },
    );
  }

  // ---------- the site round a model ----------
  site({ gate = 0, mast = [[-5.2, -5.2, 0.7]], cabin, crew = [] } = {}) {
    const W = { dev: io(0.15, 0.7, 5.35, 5.8), mnt: io(0.1, 0.6, 5.35, 5.8) },
      E = 5.85;
    this.part(W, "rise", (w) => {
      const run = (x0, z0, x1, z1) => {
        const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.95)),
          ry = -Math.atan2(z1 - z0, x1 - x0),
          l = Math.hypot(x1 - x0, z1 - z0) / n / 2 - 0.03;
        for (let i = 0; i < n; i++) {
          const f = (i + 0.5) / n,
            q = w.sub(x0 + (x1 - x0) * f, 0, z0 + (z1 - z0) * f, ry);
          q.box(C.white, -l, l, 0.05, 1.05, -0.035, 0.035)
            .open("n" + this.accent, -l, l, 0.8, 0.86, -0.045, 0.045, "fb")
            .open("n#2b3a55", -l, l, 0.05, 0.14, -0.045, 0.045, "fb");
        }
      };
      run(-E, -E, E, -E);
      run(-E, -E, -E, E);
      run(E, -E, E, E);
      run(-E, E, gate - 1.3, E);
      run(gate + 1.3, E, E, E);
      for (const x of [gate - 1.3, gate + 1.3]) w.box(C.dark, x - 0.09, x + 0.09, 0, 1.7, E - 0.09, E + 0.09);
      for (let i = 0; i < 5; i++)
        w.box(i % 2 ? C.white : C.orange, gate - 1.2 + i * 0.48, gate - 0.72 + i * 0.48, 1.35, 1.6, E - 0.04, E + 0.04);
      for (let i = -2; i <= 2; i++) w.box(C.amber, i * 2.6 - 0.07, i * 2.6 + 0.07, 1.05, 1.2, E - 0.07, E + 0.07);
    });
    this.part(W, "rise", (w) => {
      for (const [x, z, ry] of mast) {
        const q = w.sub(x, 0, z, ry);
        q.box(C.yellow, -0.4, 0.4, 0, 0.5, -0.3, 0.3)
          .tube(C.steel, [0, 0.5, 0], [0, 4.4, 0], 0.06, 0.05, 6)
          .box(C.dark, -0.7, 0.7, 4.4, 4.48, -0.05, 0.05);
        for (const u of [-0.5, -0.17, 0.17, 0.5]) q.box(C.cool, u - 0.13, u + 0.13, 4.48, 4.72, 0.02, 0.1);
      }
    });
    this.halos = mast.map(([x, z]) => [x, 4.6, z]);
    this.halosOn = this.pick(W);
    if (cabin)
      this.part(W, "drop", (w) => {
        const q = w.sub(cabin[0], 0, cabin[1], cabin[2] || 0);
        q.box("t#c3cad2", -1.2, 1.2, 0.08, 1.35, -0.6, 0.6)
          .box(C.blue, -1.22, 1.22, 1.2, 1.38, -0.62, 0.62)
          .box("g#ffe2ae", -0.95, -0.15, 0.6, 1.0, 0.6, 0.62)
          .box(C.dark, 0.35, 0.85, 0.1, 1.1, 0.6, 0.63);
      });
    crew.forEach(([pts, o], i) =>
      this.person(W, pts, { ph: i * 2.3, coat: [C.orange, "t#d8dd3a", C.blue][i % 3], hat: i % 3 === 2 ? "t#f4f2ea" : "t#f6d23a", ...o }),
    );
    // before anything starts on an empty lot: stakes, string and a surveyor
    if (this.mode === "dev") {
      this.part({ dev: gone(0.5, 0.9) }, "rise", (w) => {
        const k = 4.4,
          P = [
            [-k, -k],
            [k, -k],
            [k, k],
            [-k, k],
          ];
        P.forEach(([x, z], i) => {
          const [a, b] = P[(i + 1) % 4];
          w.box(C.ply, x - 0.07, x + 0.07, 0, 0.8, z - 0.07, z + 0.07)
            .box(C.red, x - 0.09, x + 0.09, 0.66, 0.82, z - 0.09, z + 0.09)
            .bar("g#ffd27a", [x, 0.6, z], [a, 0.6, b], 0.035);
        });
        w.bar(C.steel, [1.6, 0, 1.2], [1.8, 1, 1.4], 0.05)
          .bar(C.steel, [2.0, 0, 1.2], [1.8, 1, 1.4], 0.05)
          .bar(C.steel, [1.8, 0, 1.75], [1.8, 1, 1.4], 0.05)
          .box(C.yellow, 1.66, 1.94, 1, 1.24, 1.25, 1.55);
      });
      this.person({ dev: gone(0.5, 0.9) }, [[2.3, 1.5]], { ry: Math.PI, coat: "t#d8dd3a" });
      this.person(
        { dev: gone(0.5, 0.9) },
        [
          [-2.8, 1.2],
          [-2.8, -2],
          [1, -2.4],
        ],
        { ph: 4 },
      );
    }
  }
  scaffold(when, x0, x1, z, h, y = 0, ry = 0, cx = 0, cz = 0) {
    this.part(
      when,
      "rise",
      (w) => {
        const q = w.sub(cx, y, cz, ry),
          n = Math.max(1, Math.round((x1 - x0) / 1.4)),
          m = Math.max(1, Math.round(h / 1.15));
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n;
          for (const d of [0, 0.7]) q.bar(C.steel, [x, 0, z + d], [x, h + 0.5, z + d], 0.07);
        }
        for (let j = 1; j <= m; j++) {
          const v = (h * j) / m;
          q.box(C.ply, x0, x1, v - 0.06, v, z, z + 0.7).bar("f#e0a92a", [x0, v + 0.45, z + 0.7], [x1, v + 0.45, z + 0.7], 0.05);
        }
        for (let i = 0; i < n; i++) {
          const a = x0 + ((x1 - x0) * i) / n,
            b = x0 + ((x1 - x0) * (i + 1)) / n;
          q.bar(C.steel, [i % 2 ? b : a, 0, z + 0.72], [i % 2 ? a : b, h / m, z + 0.72], 0.045);
        }
      },
      { y },
    );
  }
}
export function ginkgo(w, x, z, s = 1, y = 0, col = "y#f0f0f0") {
  const q = w.sub(x, y, z, x, s);
  q.tube(C.wood, [0, 0, 0], [0, 0.8, 0], 0.09, 0.07, 5)
    .cyl(col, 0, 0.55, 0, 0.62, 1.1, 7, 0.34)
    .cyl(col === "y#f0f0f0" ? "y#ffffff" : col, 0, 1.45, 0, 0.42, 1.15, 7, 0.02);
}
export function tree(w, x, z, s = 1, col = "f#5c8a48", y = 0) {
  const q = w.sub(x, y, z, x, s);
  q.tube(C.wood, [0, 0, 0], [0, 1, 0], 0.09, 0.07, 6)
    .ball(col, 0, 1.6, 0, 0.75, 0.85, 0.75, 8, 6)
    .ball(col, 0.35, 1.25, 0.2, 0.45, 0.42, 0.45, 7, 5);
}
export function pallets(w, x, z, n, col, hi = 0.55) {
  for (let k = 0; k < n; k++) {
    const a = x + (k % 2) * 1.05,
      b = z + Math.floor(k / 2) * 1.05;
    w.box(C.ply, a, a + 0.9, 0, 0.1, b, b + 0.9).box(col, a + 0.04, a + 0.86, 0.1, 0.1 + hi * (0.7 + (k % 2) * 0.35), b + 0.04, b + 0.86);
  }
}
export { Bag, rnd, S };
