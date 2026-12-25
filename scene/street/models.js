// Three kinds of thing, all of them things that really stand together in a business district:
//   building  a service people use: an office building of its own shape, see offices.js
//   room      a machine hall under the street: databases, compute, storage
//   network   the cable tunnel that joins the halls to the buildings
// Each has two sequences of six steps: dev (from an empty lot) and mnt (refitted, then opened again).
import { Model, C, ON, OFF, io, oi, gone, tree, ginkgo, rnd, S } from "./kit.js";
import { G, FH, floorY, lookOf, topOf, sides, boundsOf, frontAt, storey, windows, bones, crown, entrance, forecourt, withYard, wingRoof } from "./offices.js";
import { roofKit } from "./plaza.js";
export { topOf };

const PI = Math.PI,
  lin = (a, b, p) => Math.max(0, Math.min(1, (p - a) / (b - a)));
const UP = { dev: io(5.5, 5.85), mnt: oi(0, 0.3, 5.6, 5.9) };
const COATS = ["t#c9573e", "t#4d7fa8", "t#e0b24a", "t#7f9a5a", "t#8a6fa8"];
const visitors = (M, list, when = UP) =>
  list.forEach(([pts, y], i) =>
    M.person(when, pts, {
      plain: true,
      hat: "none",
      coat: COATS[i % 5],
      ph: i * 3.1,
      v: 0.55,
      y: y || 0,
      umbrella: i % 3 ? null : "t" + M.accent,
    }),
  );

// ---------- buildings ----------
function building(M, { look: li = 0, yard = null }) {
  const look = withYard(lookOf(li), yard),
    N = look.n,
    dev = M.mode === "dev",
    acc = M.accent,
    plan = (i) => look.plan(Math.max(0, Math.min(N - 1, i))),
    Y = floorY(N),
    tv = boundsOf(plan(N - 1)),
    [cA, cB, cC] = look.crew; // where a gang finds the wall in front of it
  // how far each trade has got, in storeys
  const steel = (p) => lin(1.95, 4.05, p) * N,
    glazed = (p) => lin(2.75, 4.75, p) * N,
    up = (p) => (p < 3 ? lin(0.65, 1.7, p) : 1 - lin(4.45, 5.25, p)) * N,
    off = (p) => lin(1.8, 3.5, p) * N,
    on = (p) => lin(2.5, 4.4, p) * N;
  const at = (f) => (p) => Math.min(N - 1, Math.max(0, Math.floor(f(p)))),
    front = (f, x) => (p) => (x === undefined ? boundsOf(plan(at(f)(p)))[3] : frontAt(plan(at(f)(p)), x)),
    deck = (f) => (p) => floorY(at(f)(p)) + 0.02;
  M.site({
    gate: -2.4,
    mast: [
      [-5.2, 4.6, 2.5],
      [5.2, 4.6, -2.5],
    ],
    crew: [
      [
        [
          [-4.6, 3.8],
          [0.6, 3.9],
        ],
      ],
      [[[1.4, 4.7]], { tool: true, ry: 1.2 }],
      [
        [
          [2.2, 3.7],
          [4.2, 4.9],
        ],
      ],
    ],
  });
  M.person({ dev: io(0.4, 0.7, 5.2, 5.5), mnt: io(0.2, 0.5, 5.2, 5.5) }, [[-3.7, 5.35]], { coat: "t#d8dd3a", wave: true, ry: -PI / 2 }); // the gate is watched
  M.aura = [[0, 1.6, 3.6, 0xffc27a, 9, 0.3]];
  M.top = Y;
  // the hole, the basement, the frame
  if (dev) {
    M.part({ dev: gone(0.35, 1.15) }, "rise", (w) => w.box("n#6b543d", -5.3, 5.3, -2.5, -0.02, -5.3, 2.7), { y: -2.5 });
    M.part({ dev: ON }, "rise", (w) => {
      w.box("n#4a3423", -5.4, 5.4, -2.62, -2.5, -5.4, 2.8);
    });
    M.part(
      { dev: io(0.5, 0.9, 1.9, 2.1) },
      "rise",
      (w) => {
        for (let x = -5.2; x <= 5.2; x += 0.8)
          w.box("f#7a4b36", x - 0.07, x + 0.07, -2.5, 0.35, -5.35, -5.2).box("f#7a4b36", x - 0.07, x + 0.07, -2.5, 0.1, 2.6, 2.75);
        for (const s of [-5.3, 5.2]) for (let z = -5.2; z < 2.8; z += 0.8) w.box("f#7a4b36", s, s + 0.12, -2.5, 0.35, z - 0.07, z + 0.07);
        for (const x of [-2.6, 0.2, 3]) w.bar("f#f0b01e", [x, -0.5, -5.2], [x, -0.5, 2.6], 0.2);
      },
      { y: -2.5 },
    );
    M.part(
      { dev: io(1.05, 1.6) },
      "rise",
      (w) => {
        w.box(C.conc, -5.1, 5.1, -2.5, -2.2, -5.1, 2.5)
          .box(C.conc2, -5.1, -4.9, -2.2, 0, -5.1, 2.5)
          .box(C.conc2, 4.9, 5.1, -2.2, 0, -5.1, 2.5)
          .box(C.conc2, -5.1, 5.1, -2.2, 0, -5.1, -4.9);
        for (let x = -4; x <= 4; x += 2) for (const z of [-3.6, -0.6, 2]) w.box(C.conc, x - 0.2, x + 0.2, -2.2, 0, z - 0.2, z + 0.2);
      },
      { y: -2.5 },
    );
    M.part(
      { dev: io(1.1, 1.4, 1.7, 1.9) },
      "rise",
      (w) => {
        for (let x = -4; x <= 4; x += 2)
          for (const z of [-0.6, 2])
            for (const [a, b] of [
              [-0.12, -0.12],
              [0.12, -0.12],
              [0.12, 0.12],
              [-0.12, 0.12],
            ])
              w.bar("f#c8743a", [x + a, 0, z + b], [x + a, 0.75, z + b], 0.05);
      },
      { y: 0 },
    ); // starter bars
    M.part({ dev: io(1.6, 1.95) }, "drop", (w) => w.box(C.conc, -5.4, 5.4, -0.12, 0.08, -5.4, 2.8), { h: 2 });
    M.digger({ dev: io(0.3, 0.6, 1.2, 1.4) }, -1.2, 4.1, PI / 2, 0.8);
    M.digger({ dev: io(0.7, 0.9, 1.15, 1.3) }, 2.2, -1.6, 2.6, 1.2, C.orange, -2.5);
    M.dump({ dev: io(0.4, 0.7, 1.2, 1.4) }, 2.9, 4.4, PI);
    // step 2: a mixer and a pump put concrete into the hole, three people see to the bars
    const pour = { dev: io(1.25, 1.45, 1.95, 2.1) };
    M.truck(pour, 2.6, 4.5, PI, (q) =>
      q
        .tube(C.white, [-2.3, 1.45, 0], [0.9, 1.1, 0], 0.5, 0.68, 10)
        .tube(C.orange, [-1.2, 1.33, 0], [-0.8, 1.29, 0], 0.62, 0.645, 10)
        .box(C.dark, -2.7, -2.3, 0.6, 1.5, -0.3, 0.3),
    );
    M.part(
      pour,
      "pop",
      (w) =>
        w
          .box(C.red, -4.4, -1.2, 0.4, 0.9, 3.7, 4.7)
          .box(C.white, -1.2, -0.4, 0.3, 1.4, 3.7, 4.7)
          .box(C.glass, -0.42, -0.38, 0.8, 1.25, 3.8, 4.6)
          .box(C.ink, -4.2, -0.6, 0, 0.4, 3.8, 4.6)
          .bar(C.red, [-3.8, 0.9, 4.2], [-3.4, 5.2, 3.2], 0.22)
          .bar(C.red, [-3.4, 5.2, 3.2], [-0.6, 4.3, -0.4], 0.18)
          .bar(C.dark, [-0.6, 4.3, -0.4], [-0.5, 0.6, -0.6], 0.12),
      { at: [-2.4, 0, 4.2] },
    );
    for (const [x, z, t] of [
      [-0.9, 0.4, 1],
      [1.4, 0.8, 1],
      [3, -1.2, 0],
    ])
      M.person(
        { dev: io(1.1, 1.3, 1.95, 2.05) },
        t
          ? [[x, z]]
          : [
              [x, z],
              [x - 2.4, z + 0.6],
            ],
        { y: 0.02, tool: !!t, ry: x },
      );
    M.truck({ dev: io(2.1, 2.4, 3.9, 4.2) }, 1.4, 4.5, PI, (q) => {
      for (const [z, y] of [
        [-0.3, 0.62],
        [0.05, 0.62],
        [-0.12, 0.92],
      ])
        q.box(C.primer, -2.6, 1.5, y, y + 0.26, z, z + 0.26);
    });
    const wk = { dev: io(2, 2.1, 4.2, 4.3) },
      yT = deck(steel),
      zT = (p) => front(steel, cB)(p) - 1.0; // a gang on the storey that is going up
    M.person(
      wk,
      [
        [cA, 0.3],
        [cB, 0.3],
      ],
      { yOf: yT, zOf: zT, pole: true },
    );
    M.person(wk, [[cC, 0.4]], { yOf: yT, zOf: zT, tool: true, ry: 1 });
    M.person(wk, [[cA, 0.5]], { yOf: yT, zOf: zT, tool: true, ry: 2.5 });
    M.mover(
      wk,
      (w) => w.ball("g#d8ecff", 0, 0, 0, 0.17, 0.17, 0.17, 6, 4),
      (o, t, a) => {
        const k = Math.floor(t * 0.35) % 3;
        o.x = look.crew[k];
        o.z = zT(a.p) + 0.85;
        o.y = yT(a.p) + 1;
        o.k = Math.sin(t * 23) * Math.sin(t * 7.3) > -0.1 ? 1.7 : 0.1;
      },
      { own: true },
    );
  }
  M.layer({ dev: (p) => [glazed(p), steel(p)], mnt: (p) => [on(p), off(p)] }, N, (w, i) => bones(w, look, i));
  const q0 = rnd(31 + li * 7),
    wallOf = (worn) => (w, i) => storey(w, look, i, worn);
  M.layer({ mnt: (p) => [off(p), N] }, N, wallOf(true));
  M.layer({ dev: (p) => [0, glazed(p)], mnt: (p) => [0, on(p)] }, N, wallOf(false));
  // lights go on from the street upwards when a service opens, and out from the top when it closes
  M.layer(
    { dev: (p, o) => [0, Math.min(glazed(p), o * N)], mnt: (p, o) => [0, o * N] },
    N,
    (w, i) => windows(w, look, i, acc, q0),
    true,
  );
  M.part({ dev: io(4.2, 4.6) }, "drop", (w) => crown(w, look, acc), { h: 4 });
  if (look.wing) M.part({ dev: io(4.4, 4.8) }, "drop", (w) => wingRoof(w, look, roofKit, rnd(9 + li)), { h: 3 });
  M.part({ dev: io(5.0, 5.4), mnt: oi(0.7, 1, 5.1, 5.4) }, "drop", (w) => entrance(w, look, acc), { h: 1.6 });
  M.part({ dev: io(5.1, 5.5) }, "pop", forecourt, { at: [0, 0, 4] });
  visitors(M, [
    [
      [
        [-0.6, 5.6],
        [-0.5, 2.6],
      ],
    ],
    [
      [
        [4.6, 5.8],
        [0.8, 5.0],
        [0.5, 2.6],
      ],
    ],
    [
      [
        [-5, 5.7],
        [-1, 5.2],
        [0, 2.8],
      ],
    ],
    [[[3.6, 3.6]]],
  ]);
  // the machines that carry it up
  const hoistX = 4.2,
    segs = Math.ceil(Y / 1.6),
    H = { dev: io(2.1, 2.3, 4.9, 5.2), mnt: io(0.8, 1.0, 5.0, 5.3) },
    work = (p) => (dev ? steel(p) : Math.max(off(p), up(p) * (p < 1.8 ? 1 : 0)));
  M.layer({ dev: (p) => [0, H.dev(p) > 0.5 ? Math.min(segs, steel(p)) : 0], mnt: (p) => [0, H.mnt(p) > 0.5 ? segs : 0] }, segs, (w, i) => {
    const y = i * 1.6;
    for (const a of [-0.16, 0.16]) w.open(C.yellow, hoistX + a - 0.035, hoistX + a + 0.035, y, y + 1.6, 3.24, 3.31, "flr");
    for (const u of [0.1, 0.9]) w.open(C.yellow, hoistX - 0.16, hoistX + 0.16, y + u, y + u + 0.05, 3.25, 3.3, "ft");
  });
  M.mover(
    H,
    (w) =>
      w
        .box(C.orange, -0.5, 0.5, 0, 1.15, -0.4, 0.4)
        .box("g#ffe2ae", -0.4, 0.4, 0.3, 0.8, 0.4, 0.42)
        .box(C.dark, -0.05, 0.05, 0, 1.15, 0.4, 0.44),
    (o, t, a) => {
      const m = Math.max(1, floorY(Math.min(N, work(a.p))) - 1.2);
      o.y = 0.05 + m * (0.5 - 0.5 * Math.cos(t * 0.45 + li)) * a.busy;
    },
    { x: hoistX, z: 3.74 },
  );
  // two people in a cradle: they set panes on a new building, and wash the finished wall of an old one
  const cradle = { dev: io(2.9, 3.1, 4.75, 4.95), mnt: io(4.55, 4.75, 5.45, 5.65) },
    gx = (tv[0] + tv[1]) / 2,
    most = Math.max(...Array.from({ length: N - 1 }, (_, i) => boundsOf(plan(i + 1))[3])),
    gz = (p) => (dev ? front(glazed)(p) : most) + 0.62,
    gy = (t, p) =>
      dev
        ? deck(glazed)(p) + 0.12 * Math.sin(t * 0.5)
        : floorY(2) + 0.9 + (Y - floorY(2) - 2.4) * (0.5 + 0.5 * Math.cos(t * 0.3 + li));
  M.mover(
    cradle,
    (w) => {
      w.box("t#dfe3e6", -1.1, 1.1, 0, 0.09, -0.32, 0.32)
        .box(C.orange, -1.1, 1.1, 0.42, 0.52, 0.28, 0.33)
        .box(C.orange, -1.1, 1.1, 0.02, 0.2, 0.28, 0.33);
      for (const x of [-1.1, 1.1]) w.box(C.steel, x - 0.03, x + 0.03, 0, 1.25, -0.03, 0.03);
      for (const [x, c] of [
        [-0.5, C.blue],
        [0.55, "t#d8dd3a"],
      ]) {
        const q = w.sub(x, 0.09, 0, PI / 2, 1.25);
        q.box("t#2f3c55", -0.09, 0.09, 0, 0.34, -0.14, 0.14)
          .box(c, -0.12, 0.12, 0.34, 0.68, -0.18, 0.18)
          .ball(C.skin, 0, 0.79, 0, 0.11, 0.12, 0.11, 6, 4)
          .ball("t#f4f2ea", 0, 0.83, 0, 0.145, 0.12, 0.145, 7, 4, 0.45);
      }
      if (dev) w.box(C.pane, -0.75, 0.75, 0.3, 1.5, -0.42, -0.36);
      else w.bar(C.steel, [0.1, 0.8, -0.1], [-0.2, 1.4, -0.45], 0.05).box(C.white, -0.5, 0.1, 1.35, 1.47, -0.52, -0.42);
    },
    (o, t, a) => {
      o.y = gy(t, a.p);
      o.z = gz(a.p);
    },
    { x: gx },
  );
  M.mover(
    cradle,
    (w) => {
      for (const x of [-1.1, 1.1]) w.bar(C.dark, [x, 0, 0], [x, 1, 0], 0.035);
    },
    (o, t, a) => {
      o.y = gy(t, a.p) + 1.2;
      o.z = gz(a.p);
      o.sy = Math.max(0.05, (dev ? floorY(Math.min(N, Math.floor(steel(a.p)))) : Y + 0.3) - o.y);
    },
    { x: gx },
  );
  if (dev) {
    // a tower crane that climbs with the frame
    const T = { dev: io(1.55, 1.8, 4.9, 5.3) },
      cx = -5.45,
      cz = -2.4,
      hOf = (p) => Math.max(6, floorY(Math.min(N, steel(p))) + 4.6),
      n = Math.ceil((Y + 5) / 1.5),
      L = 9.5;
    M.layer({ dev: (p) => [0, T.dev(p) > 0.3 ? Math.ceil(hOf(p) / 1.5) : 0] }, n, (w, i) => {
      const y = i * 1.5,
        h = 0.32,
        P = [
          [-h, -h],
          [h, -h],
          [h, h],
          [-h, h],
        ];
      P.forEach(([a, b], k) => {
        const [c, d] = P[(k + 1) % 4];
        w.bar(C.yellow, [cx + a, y, cz + b], [cx + a, y + 1.5, cz + b], 0.1).bar(
          "f#f0b01e",
          [cx + a, y, cz + b],
          [cx + c, y + 1.5, cz + d],
          0.06,
        );
      });
    });
    const head = (t) => {
      const c = 0.5 - 0.5 * Math.cos(t * 0.32 + li);
      return -1.15 + 1.35 * c * c * (3 - 2 * c);
    };
    M.mover(
      T,
      (w) => {
        w.box(C.yellow, -0.45, 0.45, 0, 0.8, -0.45, 0.45)
          .box(C.glass, 0.3, 0.75, -0.1, 0.7, 0.3, 0.8)
          .bar(C.yellow, [0, 0.8, 0], [0, 3, 0], 0.16)
          .box("t#7d8691", -3.6, -2.6, 0.2, 1.1, -0.4, 0.4);
        for (const z of [-0.26, 0.26]) w.bar(C.yellow, [-3.6, 0.85, z], [L, 0.85, z], 0.09);
        w.bar(C.yellow, [0, 1.45, 0], [L, 1.35, 0], 0.09);
        for (let k = 0; k < 12; k++)
          w.bar("f#f0b01e", [k * 0.8, 0.85, 0.26], [k * 0.8 + 0.4, 1.4, 0], 0.05).bar(
            "f#f0b01e",
            [k * 0.8 + 0.4, 1.4, 0],
            [k * 0.8 + 0.8, 0.85, -0.26],
            0.05,
          );
        w.bar("f#97a1ae", [0, 3, 0], [L * 0.7, 1.4, 0], 0.05)
          .bar("f#97a1ae", [0, 3, 0], [-3.2, 1, 0], 0.05)
          .box("g#ff3a22", -0.1, 0.1, 3, 3.2, -0.1, 0.1)
          .box("g#ff3a22", L - 0.1, L + 0.1, 0.9, 1.1, -0.1, 0.1);
      },
      (o, t, a) => {
        o.y = Math.ceil(hOf(a.p) / 1.5) * 1.5;
        o.ry = a.busy > 0.01 ? head(t) : -0.4;
      },
      { x: cx, z: cz },
    );
    const R = 6.4,
      hook = (o, t, a, extra) => {
        const h = a.busy > 0.01 ? head(t) : -0.4,
          top = Math.ceil(hOf(a.p) / 1.5) * 1.5 + 0.8,
          d = 0.5 - 0.5 * Math.cos((t * 0.32 + li) * 2),
          roof = floorY(Math.min(N, steel(a.p))) + 1.4,
          low = h < -0.4 ? 1.6 : roof,
          len = Math.max(1, (top - low) * (0.35 + 0.65 * d));
        o.x = cx + Math.cos(h) * R;
        o.z = cz - Math.sin(h) * R;
        o.y = top - len - extra;
        o.len = len;
        o.ry = h;
      };
    M.mover(
      T,
      (w) => w.bar(C.dark, [0, 0, 0], [0, 1, 0], 0.07),
      (o, t, a) => {
        hook(o, t, a, 0);
        o.sy = o.len;
      },
      {},
    );
    M.mover(
      T,
      (w) => {
        w.box(C.orange, -0.16, 0.16, -0.3, 0, -0.16, 0.16)
          .bar(C.dark, [0, -0.3, 0], [-1, -0.9, 0], 0.04)
          .bar(C.dark, [0, -0.3, 0], [1, -0.9, 0], 0.04)
          .box(C.primer, -1.7, 1.7, -1.18, -0.9, -0.14, 0.14);
      },
      (o, t, a) => hook(o, t, a, 0),
      {},
    );
  } else {
    // scaffolding climbs the front and the side, the old wall comes off, the new one goes on
    M.layer({ mnt: (p) => [0, up(p)] }, N, (w, i) => {
      const y = floorY(i),
        h = i ? FH : G;
      plan(i).forEach((P, kP) =>
        sides(w, P).forEach(({ len, nx, nz, put }, f) => {
          if (look.wing && i < look.wing && kP === plan(i).length - 1 && nz > 0.7) return; // the wing leans on the tower there
          if (nx < -0.5 || (nx < -0.2 && nz < 0.5)) return; // the front and the right-hand side
          const n = Math.max(1, Math.round(len / 2.1)),
            s = len / n,
            b = nx > 0.9 ? len : len + 0.2;
          for (let j = 0; j <= n; j++) put("n#8a939e", j * s - 0.035, j * s + 0.035, y, y + h, 0.88, 0.95, "oab");
          put("n#d9b176", -0.2, b, y + h - 0.13, y + h - 0.06, 0.34, 0.96, "ot");
          put("n#5f6771", -0.2, b, y + h - 0.06, y + h + 0.05, 0.94, 0.97, "o");
          put("n#8a939e", -0.2, b, y + (i ? 0.72 : 1.5), y + (i ? 0.76 : 1.54), 0.92, 0.96, "o");
          // sheets of netting, a bay left open here and there where people are at work
          if (i)
            for (let j = 0; j < n; j++)
              if ((j * 5 + i * 3 + f * 2 + li) % 7 > 1) put("v#b3aca0", j * s + 0.02, (j + 1) * s - 0.02, y - 0.06, y + h - 0.1, 0.98, 0.985, "o");
              else put("g#ffd9a0", (j + 0.5) * s - 0.22, (j + 0.5) * s + 0.22, y + h - 0.2, y + h - 0.15, 0.5, 0.55, "od"); // the lamp over the boards
        }),
      );
    });
    // step 2 and 5: poles go up the lifts hand to hand, and come down again
    const gang = { mnt: (p) => Math.max(io(0.8, 0.95, 1.6, 1.75)(p), io(4.5, 4.6, 5.1, 5.2)(p)) },
      zU = (x) => (p) => front(up, x)(p) + 0.58,
      yU = (p) => floorY(at(up)(p)) + 0.02;
    for (const [x, o] of [
      [cA, { pole: true }],
      [cB, { tool: true }],
      [cC, { wave: true }],
    ])
      M.person(gang, [[x, 0]], { yOf: yU, zOf: zU(x), ry: PI / 2, ...o });
    M.part(
      { mnt: (p) => Math.max(io(0.45, 0.7, 1.3, 1.6)(p), io(4.7, 5, 5.35, 5.6)(p)) },
      "pop",
      (w) => {
        for (let k = 0; k < 9; k++)
          w.tube(
            "f#cfd6de",
            [-4.6, 0.16 + Math.floor(k / 3) * 0.17, 3.7 + (k % 3) * 0.18],
            [-1.6, 0.16 + Math.floor(k / 3) * 0.17, 3.7 + (k % 3) * 0.18],
            0.075,
            0.075,
            5,
          );
        for (let k = 0; k < 4; k++) w.box("t#d9b176", 0.2, 2.6, 0.05 + k * 0.1, 0.13 + k * 0.1, 3.6, 4.2);
      },
      { at: [-2, 0, 4] },
    );
    // step 3: old panes come off, rubble goes down the chute; step 4: new panes go on
    const strip = { mnt: io(1.7, 1.8, 3.45, 3.6) },
      fit = { mnt: io(2.45, 2.6, 4.35, 4.5) },
      zA = (x) => (p) => front(off, x)(p) + 0.58,
      zB = (x) => (p) => front(on, x)(p) + 0.58;
    M.person(strip, [[cA, 0]], { yOf: deck(off), zOf: zA(cA), tool: true, ry: PI / 2 });
    M.person(
      strip,
      [
        [cC, 0],
        [cC + 0.5, 0],
      ],
      { yOf: deck(off), zOf: zA(cC) },
    );
    M.person(fit, [[cA, 0]], { yOf: deck(on), zOf: zB(cA), tool: true, ry: PI / 2, coat: C.blue });
    M.person(fit, [[cC, 0]], { yOf: deck(on), zOf: zB(cC), wave: true, ry: PI / 2, coat: C.blue });
    M.mover(
      fit,
      (w) => w.box(C.steel, -0.75, 0.75, -0.05, 0.02, -0.05, 0.05).box("f#8fc0e6", -0.7, 0.7, 0.02, 1.25, -0.04, 0.04),
      (o, t, a) => {
        o.y = deck(on)(a.p) + 0.12;
        o.z = zB(cB)(a.p) - 0.28 - 0.2 * Math.max(0, Math.sin(t * 0.8));
      },
      { x: cB },
    );
    M.layer({ mnt: (p) => [0, strip.mnt(p) > 0.4 ? off(p) + 1 : 0] }, N, (w, i) => {
      const y = floorY(i),
        h = i ? FH : G;
      for (let k = 0; k < 2; k++) w.cyl(k ? "f#e8a31c" : "f#f3b93a", 5.5, y + 0.5 + (k * h) / 2, 2.95, 0.2, h / 2, 7, 0.32);
    });
    M.part(
      { mnt: io(1.4, 1.7, 3.7, 4) },
      "pop",
      (w) =>
        w
          .box("t#3d6fa0", 4.3, 6.0, 0.05, 0.75, 3.1, 4.1)
          .box("t#8c8478", 4.4, 5.9, 0.75, 0.85, 3.2, 4)
          .ball("t#9a9184", 5.2, 0.8, 3.6, 0.5, 0.28, 0.35, 6, 4),
      { at: [5, 0, 3.6] },
    );
    const D = { mnt: io(0.9, 1.1, 4.9, 5.2) },
      dx = tv[1] - 0.75,
      dz = Math.max(tv[3], 1.2); // a derrick on the roof lowers old panes and lifts new ones
    M.part(
      D,
      "pop",
      (w) =>
        w
          .box(C.dark, dx - 0.6, dx + 0.6, Y + 0.1, Y + 0.5, dz - 2.2, dz - 1)
          .bar(C.yellow, [dx, Y + 0.5, dz - 1.6], [dx, Y + 3.0, dz + 1.7], 0.22)
          .bar(C.yellow, [dx, Y + 0.5, dz - 2.1], [dx, Y + 2.0, dz - 2.1], 0.16)
          .bar(C.steel, [dx, Y + 2, dz - 2.1], [dx, Y + 3.0, dz + 1.7], 0.07)
          .box("t#7d8691", dx - 0.4, dx + 0.4, Y + 0.5, Y + 1, dz - 2.5, dz - 2.1),
      { at: [dx, Y, dz - 1.4] },
    );
    const lv = (t, p) => {
      const a = floorY(Math.min(N, on(p))) + 0.4,
        k = 0.5 - 0.5 * Math.cos(t * 0.4 + li);
      return Math.max(floorY(3), 1.6 + Math.max(1, a - 1) * k);
    };
    M.mover(
      D,
      (w) => w.bar(C.dark, [0, 0, 0], [0, 1, 0], 0.045),
      (o, t, a) => {
        o.y = lv(t, a.p);
        o.sy = Math.max(0.1, Y + 3 - o.y);
      },
      { x: dx, z: dz + 1.7 },
    );
    M.mover(
      D,
      (w) =>
        w
          .box(C.orange, -0.12, 0.12, -0.2, 0.05, -0.12, 0.12)
          .box("f#3a3f48", -0.75, 0.75, -1.5, -0.3, -0.05, 0.05)
          .box("f#8fc0e6", -0.68, 0.68, -1.43, -0.37, -0.06, 0.06),
      (o, t, a) => {
        o.y = lv(t, a.p);
        o.ry = 0.2 * Math.sin(t * 0.7);
      },
      { x: dx, z: dz + 1.7 },
    );
    M.truck({ mnt: io(1.7, 2, 4.4, 4.7) }, 0.9, 4.8, PI, (q) => {
      for (let k = 0; k < 5; k++) q.box(k > 2 ? "f#59615f" : "f#8fc0e6", -2.4 + k * 0.75, -2.3 + k * 0.75, 0.62, 1.9, -0.5, 0.5);
    });
    M.part(
      { mnt: io(2, 2.4, 4.6, 4.9) },
      "pop",
      (w) => {
        for (let k = 0; k < 4; k++) w.box(k > 1 ? "f#8fc0e6" : "f#59615f", -4.9 + k * 0.4, -4.8 + k * 0.4, 0, 1.5, 3.4, 4.6);
      },
      { at: [-4.4, 0, 4] },
    );
  }
}

// ---------- machine halls under the street ----------
export const HALL = { y0: -10.9, y1: -6.4, z0: 4.4 };
// kind 0 disks (databases), 1 processors (compute), 2 a tape library (storage)
function room(M, { w: W, kind = 0 }) {
  const { y0, y1, z0 } = HALL,
    a = -W / 2,
    b = W / 2,
    f = y0 + 0.45,
    dev = M.mode === "dev",
    K = kind % 3;
  M.aura = [
    [-W * 0.22, -8.4, 9.6, 0x9fd8ff, 7, 0.14],
    [W * 0.22, -8.4, 9.6, 0x9fd8ff, 7, 0.14],
  ];
  const rx0 = a + 4.7,
    rx1 = b - 4.6,
    n = Math.max(4, Math.floor((rx1 - rx0) / 1.02)),
    rx = (i) => rx0 + 0.5 + i * 1.02,
    gapAt = Math.floor(n / 2);
  if (dev) {
    M.part(
      { dev: gone(0.3, 1.1) },
      "row",
      (w) => {
        for (let i = 0; i < 5; i++) w.box(i % 2 ? "n#553d29" : "n#4d3623", a + (W * i) / 5, a + (W * (i + 1)) / 5, y0, y1, z0, 10);
      },
      { at: [b, 0, 0] },
    );
    M.digger({ dev: io(0.4, 0.6, 1.2, 1.4) }, b - 3.4, 7.6, 2.9, 0.6, C.yellow, y0, 0.95);
    M.person(
      { dev: io(0.5, 0.6, 2.4, 2.5) },
      [
        [b - 1.6, 8.8],
        [b - 5.4, 9.2],
      ],
      { y: y0 },
    );
    M.part(
      { dev: io(0.8, 1.1, 1.9, 2.2) },
      "rise",
      (w) => {
        for (let x = a + 1; x < b; x += 2.2) w.bar(C.ply, [x, y0, 9], [x, y1, 9], 0.16);
      },
      { y: y0 },
    );
  }
  M.part(
    { dev: io(1.1, 1.9) },
    "rise",
    (w) => {
      w.box(C.conc2, a, b, y0, y0 + 0.2, z0, 10)
        .box("t#b4bbc2", a, b, y0 + 0.2, y1 - 0.25, z0, z0 + 0.2)
        .box("t#9aa1a8", a, a + 0.25, y0 + 0.2, y1 - 0.25, z0, 10)
        .box("t#9aa1a8", b - 0.25, b, y0 + 0.2, y1 - 0.25, z0, 10);
      for (let x = a + 2; x < b - 1; x += 2.6) w.open("t#cdd3d8", x - 0.12, x + 0.12, y0 + 0.2, y1 - 0.25, z0 + 0.2, z0 + 0.34, "flr");
      w.open(
        "n" + (K === 1 ? "#c98a4a" : K === 2 ? "#7a78a8" : "#4d8fa0"),
        a + 0.25,
        b - 0.25,
        f + 1.2,
        f + 1.42,
        z0 + 0.2,
        z0 + 0.23,
        "f",
      ); // a painted band tells the halls apart
    },
    { y: y0 },
  );
  M.part(
    { dev: io(1.8, 2.2) },
    "drop",
    (w) => {
      w.box(C.conc, a, b, y1 - 0.25, y1, z0, 10);
      for (let x = a + 2.6; x < b - 1; x += 3.9) w.open("t#a2a8af", x - 0.14, x + 0.14, y1 - 0.45, y1 - 0.25, z0 + 0.2, 9.9, "flrd");
    },
    { h: 0.6 },
  );
  M.part(
    { dev: io(2.1, 2.7) },
    "row",
    (w) => {
      for (let x = a + 0.25; x < b - 0.3; x += 1.02)
        w.open("f#a9adb0", x, Math.min(b - 0.25, x + 0.99), f - 0.08, f, z0 + 0.2, 10, "ft").open(
          C.steel,
          x + 0.4,
          x + 0.5,
          y0 + 0.2,
          f - 0.08,
          9.8,
          9.9,
          "flr",
        );
      for (let x = a + 0.6; x < b - 0.6; x += 0.7) w.open("n#e8b430", x, x + 0.4, f, f + 0.012, 9.72, 9.8, "t");
      for (const [c, z] of [
        ["t#c8743a", 9.5],
        ["t#4d8fa0", 9.2],
      ])
        w.tube(c, [a + 0.3, y0 + 0.28, z], [b - 0.3, y0 + 0.28, z], 0.06, 0.06, 5);
    },
    { at: [a, 0, 0] },
  );
  M.part(
    { dev: io(2.4, 2.9) },
    "row",
    (w) => {
      for (const z of [6.4, 9.2])
        for (let x = a + 0.6; x < b - 1; x += 2.6) w.open("g#e6f1fa", x, x + 2.1, y1 - 0.36, y1 - 0.27, z - 0.1, z + 0.1, "fd");
    },
    { at: [a, 0, 0] },
  );
  // left: the control room, a wall of screens and two people at a desk
  M.part(
    { dev: io(2.6, 3.1) },
    "rise",
    (w) => {
      w.box("f#8d765c", a + 4.0, a + 4.08, f, f + 2.7, z0 + 0.2, 6.9)
        .box("t#2a3142", a + 0.5, a + 3.9, f + 0.5, f + 2.4, 6.2, 6.3)
        .box("t#2a3142", a + 1, a + 1.2, f, f + 0.5, 6.1, 6.4)
        .box("t#2a3142", a + 3.2, a + 3.4, f, f + 0.5, 6.1, 6.4)
        .box("t#46506a", a + 0.8, a + 3.6, f + 0.62, f + 0.7, 8.2, 8.9)
        .box("t#343c50", a + 0.9, a + 1.05, f, f + 0.62, 8.3, 8.8)
        .box("t#343c50", a + 3.35, a + 3.5, f, f + 0.62, 8.3, 8.8);
      for (const x of [a + 1.5, a + 2.8])
        w.box("t#232936", x - 0.34, x + 0.34, f + 0.78, f + 1.2, 8.3, 8.34).box("t#2c3448", x - 0.22, x + 0.22, f, f + 0.4, 9.15, 9.5);
    },
    { y: f },
  );
  M.part(
    { dev: io(3.0, 3.4) },
    "rise",
    (w) => {
      const x = a + 0.6,
        y = f + 0.58,
        z = 6.3;
      w.open("p#16324a", x, x + 3.2, y, y + 1.72, z, z + 0.02, "f");
      for (let k = 0; k < 8; k++)
        w.open(
          "p#5fe0bd",
          x + 0.15 + k * 0.17,
          x + 0.27 + k * 0.17,
          y + 0.1,
          y + 0.25 + 0.5 * Math.abs(Math.sin(k * 1.3 + K)),
          z,
          z + 0.04,
          "f",
        );
      for (let k = 0; k < 6; k++)
        w.open(
          k % 3 ? "p#8fd8ff" : "p#ffd27a",
          x + 1.75,
          x + 2.3 + 0.7 * Math.abs(Math.sin(k * 2.1 + K)),
          y + 0.12 + k * 0.13,
          y + 0.19 + k * 0.13,
          z,
          z + 0.04,
          "f",
        );
      for (let k = 0; k < 9; k++) {
        const u = (j) => y + 1.25 + 0.28 * Math.sin(j * 0.9 + K) * Math.cos(j * 0.4);
        w.quad(
          "p#bfe0ff",
          [x + 0.2 + k * 0.31, u(k), z + 0.04],
          [x + 0.5 + k * 0.31, u(k + 1), z + 0.04],
          [x + 0.5 + k * 0.31, u(k + 1) + 0.07, z + 0.04],
          [x + 0.2 + k * 0.31, u(k) + 0.07, z + 0.04],
          [0, 0, 1],
        );
      }
      for (const q of [a + 1.5, a + 2.8]) w.open("p#9fd8ff", q - 0.3, q + 0.3, f + 0.82, f + 1.16, 8.27, 8.3, "b");
    },
    { y: f },
  );
  for (const [x, c] of [
    [a + 1.5, C.blue],
    [a + 2.8, "t#e8e4da"],
  ])
    M.person({ dev: io(3.2, 3.4), mnt: ON }, [[x, 9.25]], { y: f - 0.08, plain: true, hat: "none", coat: c, ry: PI / 2 });
  // right: the lift the racks come down in, the cooling units
  M.part(
    { dev: io(2.6, 3) },
    "rise",
    (w) =>
      w
        .box(C.dark, b - 2.1, b - 0.5, f, f + 2.5, z0 + 0.2, z0 + 0.3)
        .open("g#ffe2ae", b - 1.98, b - 1.34, f + 0.05, f + 2.35, z0 + 0.3, z0 + 0.33, "f")
        .open("g#ffe2ae", b - 1.26, b - 0.62, f + 0.05, f + 2.35, z0 + 0.3, z0 + 0.33, "f")
        .open("g#5fe0a0", b - 1.6, b - 1.0, f + 2.7, f + 2.95, z0 + 0.2, z0 + 0.26, "f"),
    { y: f },
  );
  M.part(
    { dev: io(3, 3.5) },
    "drop",
    (w) => {
      for (const x of [b - 4.3, b - 3.2]) {
        w.box("t#e4e8ea", x, x + 1.0, f, f + 2.4, 5.0, 6.4).box(C.on, x + 0.15, x + 0.5, f + 2.1, f + 2.24, 6.4, 6.43);
        for (const y of [0.6, 1.5])
          w.ring("t#39414f", x + 0.5, f + y, 6.42, 0.3, 0.38, 14, false).ring("t#2a303c", x + 0.5, f + y, 6.41, 0, 0.3, 10, false);
        for (const [c, d] of [
          ["t#4d8fc8", 0.3],
          ["t#c8553d", 0.7],
        ])
          w.tube(c, [x + d, f + 2.4, 5.6], [x + d, y1 - 0.62, 5.6], 0.08, 0.08, 6);
      }
    },
    { h: 1 },
  );
  M.part(
    { dev: io(3.2, 3.6) },
    "pop",
    (w) => {
      for (let k = 0; k < 4; k++) {
        const x = b - 4.2 + k * 0.62;
        w.box("t#d9a62e", x, x + 0.56, f, f + 1.15, 7.3, 8.1)
          .open("t#2b2f3a", x + 0.08, x + 0.48, f + 0.12, f + 0.7, 8.1, 8.12, "f")
          .open("p#5fe0bd", x + 0.1, x + 0.24, f + 0.88, f + 0.98, 8.1, 8.12, "f");
      }
      w.box("t#c8442e", a + 4.25, a + 4.45, f, f + 0.6, 9.0, 9.2);
    },
    { at: [b - 3, f, 7.7] },
  ); // batteries, and an extinguisher by the door
  M.mover(
    { dev: io(3.2, 3.5) },
    (w) => {
      for (let k = 0; k < 3; k++) w.bar("t#9aa3b0", [0, 0, 0], [Math.cos(k * 2.094) * 0.27, Math.sin(k * 2.094) * 0.27, 0], 0.13);
    },
    (o, t, s) => {
      o.rz = t * 5 * s.on;
    },
    { x: b - 3.8, y: f + 1.5, z: 6.46 },
  );
  // overhead: power in yellow, cold and warm water, the cable ladder that gathers every service's line
  M.part(
    { dev: io(3.2, 3.8) },
    "row",
    (w) => {
      w.box("t#d9a62e", rx0, b - 0.6, y1 - 0.62, y1 - 0.46, 7.5, 7.7);
      for (const [c, z] of [
        ["t#4d8fc8", 7.0],
        ["t#c8553d", 6.7],
      ])
        w.tube(c, [rx0, y1 - 0.6, z], [b - 3, y1 - 0.6, z], 0.1, 0.1, 7);
      w.open("f#8d97a4", a + 1.8, b - 0.6, y1 - 0.86, y1 - 0.8, 8.9, 9.5, "ft");
      for (let x = a + 2; x < b - 0.8; x += 0.9) w.open("f#6d7580", x, x + 0.06, y1 - 0.86, y1 - 0.6, 9.5, 9.54, "f");
    },
    { at: [a, 0, 0] },
  );
  M.part(
    { dev: io(3.4, 3.9), mnt: oi(1.1, 1.6, 4.1, 4.6) },
    "row",
    (w) => {
      for (const [c, d] of [
        ["p#5fe0bd", 0],
        ["p#8fd8ff", 0.13],
        ["p#ffb04a", 0.26],
      ])
        w.tube(c, [a + 1.8, y1 - 0.74, 9.1 + d], [b - 0.6, y1 - 0.74, 9.1 + d], 0.055, 0.055, 5);
    },
    { at: [0, 0, 0] },
  );
  const back = (w, x, s) => {
    w.open("t#222836", x - 0.47, x + 0.47, f, f + 2.7, 5.2, 6.3, "flrt");
    for (let k = 0; k < 6; k++)
      w.open(
        k % 2 ? "p#2f6d86" : "p#3f9a86",
        x - 0.36,
        x + ((k * 3 + s) % 5) * 0.14 - 0.2,
        f + 0.4 + k * 0.38,
        f + 0.48 + k * 0.38,
        6.3,
        6.32,
        "f",
      );
  };
  M.part(
    { dev: io(3.7, 4.2) },
    "row",
    (w) => {
      for (let i = 0; i < n; i++) if (K !== 2 || i % 4 !== 3) back(w, rx(i), i);
    },
    { at: [rx0, 0, 0] },
  ); // the row behind keeps going: it carries the load while the front row is changed
  const rack = (w, x, old, s) => {
    const Z = 8.95;
    w.box(old ? "t#8a857a" : K === 1 ? "t#2b2f3a" : K === 2 ? "t#46506a" : "t#dfe4e8", x - 0.47, x + 0.47, f, f + 2.3, 7.9, Z);
    if (old) {
      for (let k = 0; k < 6; k++)
        w.open(
          k % 3 ? "t#6a655b" : "g#b8602e",
          x - 0.36,
          x + (k % 3 ? 0.36 : -0.2),
          f + 0.28 + k * 0.33,
          f + (k % 3 ? 0.5 : 0.36) + k * 0.33,
          Z,
          Z + 0.03,
          "f",
        );
      w.open("t#7d5140", x - 0.47, x + 0.47, f, f + 0.16, Z, Z + 0.02, "f");
      return;
    }
    if (K === 0) {
      w.open("t#1d2432", x - 0.4, x + 0.4, f + 0.2, f + 2.16, Z, Z + 0.02, "f");
      for (let k = 0; k < 7; k++)
        for (let j = 0; j < 3; j++)
          w.open(
            "t#566179",
            x - 0.36 + j * 0.25,
            x - 0.14 + j * 0.25,
            f + 0.27 + k * 0.27,
            f + 0.47 + k * 0.27,
            Z + 0.02,
            Z + 0.04,
            "f",
          ).open(
            (k * 5 + j * 3 + s) % 7 ? "p#5fe0bd" : "p#8fd8ff",
            x - 0.33 + j * 0.25,
            x - 0.27 + j * 0.25,
            f + 0.34 + k * 0.27,
            f + 0.4 + k * 0.27,
            Z + 0.04,
            Z + 0.05,
            "f",
          );
    } else if (K === 1) {
      for (let k = 0; k < 5; k++)
        w.open("t#3c4356", x - 0.4, x + 0.4, f + 0.2 + k * 0.4, f + 0.52 + k * 0.4, Z, Z + 0.03, "ft").open(
          (k + s) % 3 ? "p#7ff0d0" : "p#ffd27a",
          x - 0.34,
          x + 0.02 + ((k * 2 + s) % 3) * 0.12,
          f + 0.32 + k * 0.4,
          f + 0.39 + k * 0.4,
          Z + 0.03,
          Z + 0.04,
          "f",
        );
      for (const [c, d] of [
        ["t#4d8fc8", -0.44],
        ["t#c8553d", 0.44],
      ])
        w.tube(c, [x + d, f + 0.2, Z + 0.05], [x + d, f + 2.6, Z + 0.05], 0.045, 0.045, 5);
    } else
      for (let k = 0; k < 6; k++) {
        w.open("t#262d3e", x - 0.42, x + 0.42, f + 0.22 + k * 0.34, f + 0.48 + k * 0.34, Z, Z + 0.02, "f");
        for (let j = 0; j < 6; j++)
          w.open(
            ["n#c9b27a", "n#8fb0c8", "n#c98a7a"][(j * 7 + k * 3 + s) % 3],
            x - 0.39 + j * 0.13,
            x - 0.29 + j * 0.13,
            f + 0.24 + k * 0.34,
            f + 0.45 + k * 0.34,
            Z + 0.02,
            Z + 0.04,
            "f",
          );
        if ((k + s) % 3 === 0) w.open("p#8fd8ff", x - 0.42, x + 0.42, f + 0.18 + k * 0.34, f + 0.21 + k * 0.34, Z + 0.02, Z + 0.05, "f");
      }
  };
  for (let i = 0; i < n; i += 2) {
    if (i === gapAt - (gapAt % 2)) continue;
    const u = (i / n) * 0.95,
      pair = (w, old) => {
        rack(w, rx(i), old, i);
        if (i + 1 < n) rack(w, rx(i + 1), old, i + 1);
      },
      at = [rx(i) + 0.5, f, 8.4];
    M.part({ dev: OFF, mnt: gone(2 + u, 2.2 + u) }, "pop", (w) => pair(w, true), { at });
    M.part({ dev: io(3.9 + u, 4.1 + u), mnt: io(2.95 + u, 3.15 + u) }, "pop", (w) => pair(w, false), { at });
  }
  M.part({ dev: io(4.6, 5), mnt: oi(1.1, 1.5, 4.2, 4.7) }, "row", (w) => w.open("p#7fc8ff", rx0, rx1, f, f + 0.03, 9.06, 9.16, "ft"), {
    at: [0, 0, 0],
  });
  if (K === 2)
    M.mover(
      { dev: io(4.6, 4.9), mnt: oi(1.2, 1.5, 4.4, 4.8) },
      (w) =>
        w
          .box(C.orange, -0.12, 0.12, 0.05, 2.35, 0.1, 0.24)
          .box(C.white, -0.3, 0.3, 1, 1.4, 0.06, 0.3)
          .box("p#ffd27a", -0.2, 0.2, 1.15, 1.25, 0.3, 0.32),
      (o, t, s) => {
        o.x = (rx0 + rx1) / 2 + (rx1 - rx0 - 1) * 0.5 * Math.sin(t * 0.5) * s.on;
      },
      { y: f, z: 8.95 },
    ); // the arm that fetches tapes
  // two people wheel a rack between the lift and its slot; one more lifts the floor and sees to the cables
  const Wk = { dev: io(3.8, 3.9, 5, 5.1), mnt: io(1.9, 2, 4.2, 4.3) },
    walk = (t) => {
      const k = 0.5 - 0.5 * Math.cos(t * 0.35);
      return b - 1.4 + (rx0 + 1.2 - (b - 1.4)) * k;
    };
  M.mover(
    Wk,
    (w) => {
      w.box(C.dark, -0.5, 0.5, 0.02, 0.12, -0.3, 0.3).box(K === 1 ? "t#2b2f3a" : "t#dfe4e8", -0.4, 0.4, 0.12, 2.0, -0.26, 0.26);
      for (let k = 0; k < 4; k++) w.open("g#5fe0bd", -0.28, 0.1, 0.5 + k * 0.36, 0.56 + k * 0.36, 0.26, 0.28, "f");
    },
    (o, t) => {
      o.x = walk(t);
    },
    { y: f, z: 9.5 },
  );
  for (const d of [-0.85, 0.85])
    M.mover(
      Wk,
      (w) => {
        const q = w.sub(0, 0, 0, 0, 1.25);
        q.box("t#2f3c55", -0.09, 0.09, 0, 0.34, -0.14, 0.14)
          .box(d < 0 ? C.orange : C.blue, -0.12, 0.12, 0.34, 0.68, -0.18, 0.18)
          .bar(d < 0 ? C.orange : C.blue, [0, 0.58, 0], [-Math.sign(d) * 0.32, 0.6, 0], 0.09)
          .ball(C.skin, 0, 0.79, 0, 0.11, 0.12, 0.11, 7, 5)
          .ball("t#f6d23a", 0, 0.83, 0, 0.145, 0.12, 0.145, 8, 5, 0.45);
      },
      (o, t) => {
        o.x = walk(t) + d;
        o.y = f + 0.04 * Math.abs(Math.sin(t * 6 + d));
      },
      { z: 9.5 },
    );
  const crew = { dev: io(2.2, 2.4, 5.3, 5.5), mnt: io(0.5, 0.8, 5.3, 5.6) },
    hatch = rx(gapAt) - 0.5;
  M.person(crew, [[hatch - 0.9, 9.0]], { y: f, tool: true, ry: 0.3 });
  M.person(
    crew,
    [
      [hatch + 1, 7.2],
      [hatch - 0.4, 7.2],
    ],
    { y: f, coat: C.blue, hat: "t#f4f2ea" },
  );
  M.person(
    UP,
    [
      [rx0 + 1, 9.4],
      [b - 2.6, 9.4],
    ],
    { y: f, plain: true, hat: "none", coat: "t#4d6a8f", v: 0.4 },
  );
  M.part(
    { dev: io(2.8, 3, 5.2, 5.4), mnt: io(0.7, 1, 5.1, 5.4) },
    "pop",
    (w) => {
      w.open("n#20242e", hatch - 0.45, hatch + 0.45, f, f + 0.02, 8.6, 9.5, "t").box(
        "f#d3d8dc",
        hatch + 0.6,
        hatch + 0.7,
        f,
        f + 0.9,
        8.5,
        9.4,
      );
      for (const [c, d] of [
        ["g#ffb04a", -0.2],
        ["g#5fe0bd", 0],
        ["g#8fd8ff", 0.2],
      ])
        w.tube(c, [hatch + d, f + 0.02, 8.7], [hatch + d * 1.4, f + 0.35, 9.1], 0.05, 0.05, 5).tube(
          c,
          [hatch + d * 1.4, f + 0.35, 9.1],
          [hatch + d * 1.6, f + 0.02, 9.5],
          0.05,
          0.05,
          5,
        );
    },
    { at: [hatch, f, 9] },
  );
}

// ---------- the cable tunnel ----------
// lanes: one line for each building, { x, from: [hall x...], y, color }: out of the halls it uses, along the tunnel, up to its door
function network(M, { x0, x1, lanes = [], cross = [] }) {
  const dev = M.mode === "dev",
    D0 = dev ? x0 : Math.max(x0 + 2, -9.5),
    D1 = dev ? x1 : Math.min(x1 - 2, 9.5),
    n = Math.max(6, Math.round((D1 - D0) / 3.2)),
    l = (D1 - D0) / n,
    zP = 3.9,
    T = -2.3,
    B = -5.7,
    u = (i) => (i / n) * 0.55,
    mid = (D0 + D1) / 2;
  const every = (when, style, draw, o = {}) => {
    for (let i = 0; i < n; i++)
      M.part(
        { dev: when.dev && when.dev(u(i)), mnt: when.mnt && when.mnt(u(i)) },
        style,
        (w) => draw(w, D0 + i * l, D0 + (i + 1) * l, i),
        typeof o === "function" ? o(i) : o,
      );
  };
  every(
    { dev: (a) => io(5 + a, 5.35 + a), mnt: (a) => oi(1 + a * 0.6, 1.25 + a * 0.6, 5 + a * 0.6, 5.3 + a * 0.6) },
    "drop",
    (w, a, b, i) => {
      w.box(C.asphalt, a, b, -0.18, 0, zP, 8.4).box(C.kerb, a, b, -0.18, 0.12, 8.4, 8.6).box(C.paving, a, b, -0.18, 0.1, 8.6, 10);
      for (let k = 0; k < 3; k++)
        w.open(k % 2 ? "n#9a9082" : "n#857b6e", a + (k * l) / 3 + 0.02, a + ((k + 1) * l) / 3 - 0.02, 0.1, 0.108, 8.66, 9.96, "t");
      w.open(C.paint, a + l * 0.2, b - l * 0.2, 0, 0.012, 4.55, 4.67, "t").open("n#e0b83a", a, b, 0, 0.012, 8.1, 8.2, "t");
      if (i % 3 === 1) w.cyl("n#454a55", (a + b) / 2, 0, 6.2, 0.42, 0.014, 10).ring("n#6d7482", (a + b) / 2, 0.016, 6.2, 0.2, 0.26, 10);
    },
    { h: 2.2 },
  );
  M.part(
    { dev: io(5.5, 5.8) },
    "pop",
    (w) => {
      for (const x of cross) for (let z = 4.2; z < 8.1; z += 0.72) w.open(C.paint, x - 1.0, x + 1.0, 0, 0.016, z, z + 0.4, "t");
    },
    { at: [0, 0, 6] },
  );
  every(
    {
      dev: (a) => oi(1 + a * 0.7, 1.3 + a * 0.7, 4.6 + a * 0.6, 4.85 + a * 0.6),
      mnt: (a) => oi(1.3 + a * 0.6, 1.55 + a * 0.6, 4.7 + a * 0.4, 4.95 + a * 0.4),
    },
    "rise",
    (w, a, b) => w.box("n#745539", a, b, -1.2, -0.18, zP, 10),
    { y: -1.2 },
  );
  every(
    {
      dev: (a) => oi(1.2 + a * 0.7, 1.5 + a * 0.7, 4.3 + a * 0.6, 4.55 + a * 0.6),
      mnt: (a) => oi(1.45 + a * 0.6, 1.7 + a * 0.6, 4.5 + a * 0.4, 4.75 + a * 0.4),
    },
    "rise",
    (w, a, b) => w.box("n#5f452f", a, b, T, -1.2, zP, 10),
    { y: T },
  );
  if (dev)
    every(
      { dev: (a) => gone(1.4 + a * 0.7, 1.7 + a * 0.7) },
      "rise",
      (w, a, b, i) => w.box(i % 2 ? "n#563d29" : "n#503824", a, b, B, T, 5, 10),
      { y: B },
    );
  const shell = (w, a, b) => {
      w.box(C.conc2, a, b, B, B + 0.28, 5, 10)
        .open("t#b4bbc2", a, b, B + 0.28, T, 5, 5.25, "f")
        .open(C.conc, a, a + 0.24, B + 0.28, T, 9.68, 10, "flr")
        .open(C.conc, a, a + 0.24, T - 0.3, T, 5.25, 9.68, "flrd")
        .open(C.conc, a, a + 0.24, B + 0.28, T, 5.25, 5.5, "flr")
        .open("n#e8b430", a + 0.3, b - 0.1, B + 0.28, B + 0.292, 7.55, 7.63, "t");
    },
    light = (w, a, b) =>
      w
        .open("g#e2eefa", a + 0.5, b - 0.4, T - 0.42, T - 0.32, 7.1, 7.3, "fd")
        .open("g#cfe0f0", a + 0.6, b - 0.6, T - 0.5, T - 0.42, 5.26, 5.34, "f"),
    roof = (w, a, b) => w.box(C.conc, a + 0.02, b - 0.02, T - 0.24, T, 5, 10);
  // chilled water at the back, cold in blue and warm in red; the shared trunk in front: three ducts in a cradle
  const chill = (w, a, b) => {
    for (const [z, y, c] of [
      [6, 0.8, "t#4d8fc8"],
      [6, 1.75, "t#c8553d"],
    ])
      w.tube("t#9aa3a8", [a, B + y, z], [b, B + y, z], 0.4, 0.4, 14)
        .tube(c, [a + 0.5, B + y, z], [a + 0.95, B + y, z], 0.42, 0.42, 14)
        .tube("t#9aa5b0", [b - 0.08, B + y, z], [b, B + y, z], 0.5, 0.5, 12);
  };
  const trunk = (c, k, lit) => (w, a, b) => {
    for (const [z, y] of [
      [8.25, 0.72],
      [8.95, 0.72],
      [8.6, 1.32],
    ]) {
      w.tube(c, [a, B + y, z], [b, B + y, z], 0.33, 0.33, 14).tube(k, [a, B + y, z], [a + 0.18, B + y, z], 0.4, 0.4, 14);
      if (lit) w.tube("p#5fe0bd", [a + 0.9, B + y, z], [a + 1.05, B + y, z], 0.345, 0.345, 14);
    }
    w.box(C.dark, (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, B + 0.28, B + 0.45, 7.8, 9.4);
  };
  const tray = (w, a, b) => {
    for (const y of [B + 2.4, B + 2.9]) w.open("f#8d97a4", a, b, y, y + 0.06, 5.25, 6.3, "ft");
    for (const [c, z, y] of [
      ["t#d9a62e", 5.6, 2.56],
      ["t#d9a62e", 6.0, 2.56],
      ["t#c8743a", 5.6, 3.06],
      ["t#c8743a", 6.0, 3.06],
    ])
      w.tube(c, [a, B + y, z], [b, B + y, z], 0.1, 0.1, 6);
  };
  const sides = [
      [x0, D0],
      [D1, x1],
    ].filter(([a, b]) => b - a > 0.5),
    NEW = trunk("t#6f8797", "t#8a939e", true),
    split = ([a, b]) => {
      const k = Math.max(1, Math.round((b - a) / 3.3));
      return Array.from({ length: k }, (_, i) => [a + ((b - a) * i) / k, a + ((b - a) * (i + 1)) / k]);
    };
  M.part({ dev: OFF }, "rise", (w) =>
    sides.flatMap(split).forEach(([a, b]) => {
      shell(w, a, b);
      light(w, a, b);
      roof(w, a, b);
      chill(w, a, b);
      tray(w, a, b);
      NEW(w, a, b);
    }),
  );
  every(
    { dev: (a) => io(2 + a, 2.35 + a) },
    "drop",
    (w, a, b) => {
      shell(w, a, b);
      light(w, a, b);
    },
    { h: 5 },
  );
  every(
    { dev: (a) => io(4 + a * 0.6, 4.3 + a * 0.6), mnt: (a) => oi(1.65 + a * 0.6, 1.95 + a * 0.6, 4.25 + a * 0.5, 4.5 + a * 0.5) },
    "drop",
    roof,
    { h: 4 },
  );
  every({ dev: (a) => io(2.9 + a * 0.6, 3.2 + a * 0.6) }, "drop", chill, { h: 6 });
  every({ dev: (a) => io(3.4 + a * 0.5, 3.7 + a * 0.5) }, "row", tray, (i) => ({ at: [D0 + i * l, 0, 0] }));
  every({ dev: () => OFF, mnt: (a) => gone(2 + a, 2.3 + a) }, "drop", trunk("t#8d7a68", "t#6e5a4a"), { h: 6 });
  every({ dev: (a) => io(3.1 + a * 0.6, 3.45 + a * 0.6), mnt: (a) => io(3 + a, 3.35 + a) }, "drop", NEW, { h: 6 });
  // each service's own line, in its own colour, on the cut face
  const Z = 10.08,
    line = (w, q, a, b) => {
      if (b - a > 0.02) w.open("p" + q.color, a, b, q.y - 0.05, q.y + 0.05, Z - 0.05, Z, "ft");
    };
  const ends = lanes.map((q) => {
      const xs = [q.x, ...q.from.map((h) => h.x)];
      return [q, Math.min(...xs), Math.max(...xs)];
    }),
    clip = (a, b, c, d) => [Math.max(a, c), Math.min(b, d)];
  M.part(
    { dev: io(3.6, 4.2) },
    "row",
    (w) => {
      for (const [q, a, b] of ends) for (const [c, d] of dev ? [[x0, x1]] : sides) line(w, q, ...clip(a, b, c, d));
    },
    { at: [x0, 0, 0] },
  );
  if (!dev)
    M.part(
      { mnt: oi(1.5, 1.9, 4.0, 4.5) },
      "row",
      (w) => {
        for (const [q, a, b] of ends) line(w, q, ...clip(a, b, D0, D1));
      },
      { at: [D0, 0, 0] },
    );
  M.part(
    { dev: io(3.4, 3.8) },
    "row",
    (w) => {
      if (lanes.length) {
        const ys = lanes.map((q) => q.y),
          a = Math.min(...ys) - 0.14,
          b = Math.max(...ys) + 0.1;
        for (let x = x0 + 1.3; x < x1 - 0.5; x += 1.65) w.open("f#6d7580", x, x + 0.08, a, b, Z - 0.12, Z - 0.06, "flr");
      }
    },
    { at: [x0, 0, 0] },
  );
  M.part(
    { dev: io(4.3, 4.8) },
    "rise",
    (w) => {
      for (const q of lanes) {
        w.box("t#3b4352", q.x - 0.24, q.x + 0.24, T - 0.2, -0.18, 9.6, 10.03).open(
          "p" + q.color,
          q.x - 0.08,
          q.x + 0.08,
          q.y,
          -0.1,
          Z - 0.05,
          Z,
          "flr",
        );
        for (const y of [-0.7, -1.6]) w.box("f#8d97a4", q.x - 0.3, q.x + 0.3, y, y + 0.08, 9.7, 10.05);
      }
    },
    { y: T },
  );
  M.part(
    { dev: io(3.6, 4) },
    "rise",
    (w) => {
      for (const q of lanes)
        for (const h of q.from)
          w.open("t#3b4352", h.x - 0.1, h.x + 0.1, HALL.y1 - 0.6, B + 0.3, 9.7, 10.03, "flr").open(
            "p" + q.color,
            h.x - 0.05,
            h.x + 0.05,
            HALL.y1 - 0.72,
            q.y,
            Z - 0.05,
            Z,
            "flr",
          );
    },
    { y: HALL.y1 },
  );
  M.part({ dev: io(5.4, 5.7), mnt: oi(0.8, 1, 5.4, 5.7) }, "rise", (w) => {
    for (const q of lanes)
      w.open("p" + q.color, q.x - 0.06, q.x + 0.06, 0.1, 0.135, 8.6, 10.08, "tf").open(
        "p" + q.color,
        q.x - 0.06,
        q.x + 0.06,
        0,
        0.035,
        -1.5,
        8.4,
        "tf",
      );
  });
  const pit = { dev: io(1.4, 1.9, 4.6, 5), mnt: io(1.4, 1.8, 4.7, 5) },
    fence = { dev: io(0.2, 0.7, 5.5, 5.9), mnt: io(0.1, 0.6, 5.4, 5.8) },
    work = { dev: io(0.6, 0.9, 5.3, 5.6), mnt: io(0.7, 1, 5.3, 5.6) };
  M.part(
    pit,
    "rise",
    (w) => {
      for (let x = D0 + 0.3; x < D1; x += 1.1) w.box("f#7a4b36", x - 0.09, x + 0.09, T, 0.45, zP - 0.02, zP + 0.14);
      for (let x = D0 + 0.85; x < D1 - 0.3; x += 1.1) w.open("n#8a6a48", x - 0.46, x + 0.46, T, 0.1, zP + 0.02, zP + 0.06, "f");
      w.box(C.primer, D0, D1, -0.5, -0.25, zP + 0.1, zP + 0.32).box(C.primer, D0, D1, -1.6, -1.35, zP + 0.1, zP + 0.32);
      for (let x = D0 + 0.8; x < D1; x += 2.6) w.bar("f#f0b01e", [x, -0.35, zP + 0.3], [x, T, 5.4], 0.14);
      const lx = mid + 7.6;
      for (const s of [-0.22, 0.22]) w.bar("t#e0692a", [lx + s, 0.7, zP + 0.3], [lx + s, B + 0.3, 7.6], 0.07);
      for (let k = 0; k < 9; k++)
        w.bar("t#e0692a", [lx - 0.22, 0.7 - k * 0.68, zP + 0.3 + k * 0.4], [lx + 0.22, 0.7 - k * 0.68, zP + 0.3 + k * 0.4], 0.05);
    },
    { y: T },
  );
  M.part(fence, "rise", (w) => {
    const m = Math.round((D1 - D0) / 1.5);
    for (let i = 0; i < m; i++) {
      const x = D0 + ((i + 0.5) / m) * (D1 - D0);
      w.box(i % 2 ? C.orange : C.white, x - 0.66, x + 0.66, 0.35, 0.6, 0.72, 0.78)
        .box(C.orange, x - 0.6, x - 0.5, 0, 0.78, 0.7, 0.8)
        .box(C.orange, x + 0.5, x + 0.6, 0, 0.78, 0.7, 0.8);
      if (i % 2) w.box(C.amber, x - 0.09, x + 0.09, 0.78, 0.95, 0.68, 0.82);
    }
    if (!dev)
      for (const [x, s] of [
        [D0 - 0.3, -1],
        [D1 + 0.3, 1],
      ]) {
        for (let k = 0; k < 6; k++)
          w.tube("t#e8642a", [x, 0, 1.2 + k * 1.35], [x, 0.7, 1.2 + k * 1.35], 0.2, 0.05, 8).box(
            C.white,
            x - 0.12,
            x + 0.12,
            0.3,
            0.42,
            1.08 + k * 1.35,
            1.32 + k * 1.35,
          );
        w.box("t#232936", x + s * 0.9 - 0.7, x + s * 0.9 + 0.7, 0.75, 1.55, 5.96, 6.04).box(
          C.dark,
          x + s * 0.9 - 0.05,
          x + s * 0.9 + 0.05,
          0,
          0.75,
          5.95,
          6.05,
        );
        for (let k = 0; k < 3; k++) {
          const c = x + s * 0.9 - 0.4 + k * 0.32;
          w.bar("g#ffa53a", [c, 0.95, 6.06], [c + 0.2, 1.15, 6.06], 0.07).bar("g#ffa53a", [c + 0.2, 1.15, 6.06], [c, 1.35, 6.06], 0.07);
        }
      }
  }); // arrow boards turn the traffic back
  M.digger({ dev: io(0.6, 0.9, 2.6, 2.9), mnt: io(0.7, 1, 2.2, 2.5) }, mid - 5.2, 2.4, -PI / 2, 0.7, C.yellow, 0, 1.15);
  M.digger({ dev: io(4.3, 4.6, 5.3, 5.6), mnt: io(4.2, 4.5, 5.0, 5.2) }, mid - 5.2, 2.4, -PI / 2, 0.7, C.orange, 0, 1.15);
  M.dump({ dev: io(0.7, 1, 2.4, 2.7), mnt: io(0.8, 1.1, 2.1, 2.4) }, mid - 1.4, 2, 0);
  M.dump({ dev: io(4.3, 4.6, 5.2, 5.5), mnt: io(4.2, 4.5, 5.2, 5.5) }, mid - 1.4, 2, 0, C.sand);
  M.mover(
    { dev: io(5.0, 5.2, 5.8, 5.95), mnt: io(5.0, 5.2, 5.75, 5.9) },
    (w) => {
      w.box(C.yellow, -0.9, 0.9, 0.5, 1.0, -0.55, 0.55)
        .box(C.dark, -0.4, 0.5, 1, 1.75, -0.5, 0.5)
        .box(C.yellow, -0.55, 0.65, 1.75, 1.85, -0.6, 0.6);
      for (const x of [-1.05, 1.05]) w.tube("t#8d939b", [x, 0.45, -0.62], [x, 0.45, 0.62], 0.45, 0.45, 12);
      w.box(C.amber, -0.1, 0.1, 1.85, 2.02, -0.1, 0.1);
    },
    (o, t, a) => {
      o.x = mid + (dev ? 16 : 6.5) * Math.sin(t * 0.35) * a.busy;
    },
    { y: 0, z: 6.2 },
  ); // the roller goes over the new road
  const ducts = (q, x0, x1, y) => {
    for (const [z, dy] of [
      [-0.3, 0],
      [0.3, 0],
      [0, 0.5],
    ])
      q.tube("t#6f8797", [x0, y + dy, z], [x1, y + dy, z], 0.27, 0.27, 12);
  };
  M.crane({ dev: io(1.9, 2.2, 4.8, 5.1), mnt: io(1.6, 1.9, 4.7, 5) }, mid + 5.4, 2.3, 0, 8.5, -PI * 0.42, -PI * 0.88, (w) =>
    ducts(w, -1.3, 1.3, -1.2),
  );
  M.truck({ dev: io(2.6, 2.9, 4.4, 4.7), mnt: io(2.2, 2.5, 4.3, 4.6) }, mid - 0.4, 2, PI, (q) => ducts(q, -2.5, 1.5, 0.9));
  // a big drum of cable is drawn off into the tunnel in step 4
  {
    const reel = { dev: io(3.3, 3.5, 4.2, 4.4), mnt: io(3, 3.2, 4.2, 4.4) };
    M.part(
      reel,
      "pop",
      (w) => {
        for (const x of [-1, 1])
          w.bar(C.steel, [mid - 7.4 + x * 0.55, 0, 2.6], [mid - 7.4 + x * 0.55, 1.15, 2.2], 0.12).bar(
            C.steel,
            [mid - 7.4 + x * 0.55, 0, 1.8],
            [mid - 7.4 + x * 0.55, 1.15, 2.2],
            0.12,
          );
        w.bar("t#1f232c", [mid - 7.4, 0.3, 2.9], [mid - 7.4, -0.2, 4.2], 0.12).bar(
          "t#1f232c",
          [mid - 7.4, -0.2, 4.2],
          [mid - 4.4, B + 1.4, 8.6],
          0.12,
        );
      },
      { at: [mid - 7.4, 0, 2.2] },
    );
    M.mover(
      reel,
      (w) => {
        for (const x of [-0.42, 0.42]) w.tube(C.ply, [x - 0.05, 0, 0], [x + 0.05, 0, 0], 1.05, 1.05, 14);
        w.tube("t#1f232c", [-0.4, 0, 0], [0.4, 0, 0], 0.78, 0.78, 14);
        for (const x of [-0.5, 0.5]) w.bar(C.white, [x, -0.8, 0], [x, 0.8, 0], 0.09);
      },
      (o, t, a) => {
        o.rx = t * 0.8 * a.busy;
      },
      { x: mid - 7.4, y: 1.15, z: 2.2 },
    );
  }
  if (dev) {
    M.part({ dev: gone(0.5, 0.9) }, "rise", (w) => {
      for (let x = D0 + 1.5; x < D1 - 3; x += 4)
        for (const z of [zP, 9])
          w.box(C.ply, x - 0.08, x + 0.08, 0, 0.8, z - 0.08, z + 0.08)
            .box(C.red, x - 0.1, x + 0.1, 0.66, 0.84, z - 0.1, z + 0.1)
            .bar("g#ffd27a", [x, 0.6, z], [Math.min(x + 4, D1 - 1), 0.6, z], 0.035);
    });
    M.person({ dev: gone(0.5, 0.9) }, [[mid + 2.6, 6.4]], { ry: PI, coat: "t#d8dd3a" });
    M.person({ dev: gone(0.5, 0.9) }, [
      [mid - 7, 5],
      [mid - 1, 5],
      [mid - 1, 8],
    ]);
  }
  const low = { dev: io(2.9, 3, 4.1, 4.2), mnt: io(1.9, 2, 4.2, 4.3) },
    f = B + 0.28;
  M.person(
    low,
    [
      [mid - 4.6, 7.4],
      [mid + 0.6, 7.4],
    ],
    { y: f, pole: true },
  );
  M.person(low, [[mid + 2.6, 9.6]], { y: f, tool: true, ry: 2 });
  M.person(low, [[mid - 2, 9.6]], { y: f, tool: true, ry: 1.2 });
  M.person(
    low,
    [
      [mid + 6.4, 7.4],
      [mid + 3.4, 7.4],
    ],
    { y: f, coat: "t#d8dd3a" },
  );
  M.person(work, [
    [mid + 1.8, 1.5],
    [mid + 8, 1.4],
  ]);
  M.person(work, [[mid + 1.6, 3.3]], { ry: -1.6, coat: "t#d8dd3a", hat: "t#f4f2ea", wave: true });
  M.person(work, [[D0 + 0.4, 1.6]], { wave: true, ry: 2.8, coat: "t#d8dd3a" });
  M.weld({ dev: io(3.2, 3.3, 4.2, 4.3), mnt: io(3.2, 3.3, 4.3, 4.4) }, [
    [mid - 1.6, B + 1.1, 9.4],
    [mid + 1.6, B + 1.4, 9.4],
    [mid + 4.8, B + 1.1, 9.4],
  ]);
  // once it runs, a small inspection cart goes up and down the tunnel
  M.mover(
    { dev: io(5.5, 5.8), mnt: (p) => (p > 0.1 && p < 5.8 ? 0 : 1) },
    (w) =>
      w
        .box(C.yellow, -0.6, 0.6, 0.14, 0.5, -0.32, 0.32)
        .box("t#2e333d", -0.2, 0.3, 0.5, 0.85, -0.22, 0.22)
        .box("g#fff6e2", 0.6, 0.64, 0.24, 0.4, -0.2, 0.2)
        .box("g#ffa53a", -0.05, 0.12, 0.85, 0.96, -0.08, 0.08),
    (o, t) => {
      const k = Math.sin(t * 0.12);
      o.x = (x0 + x1) / 2 + (x1 - x0 - 6) * 0.5 * k;
      o.ry = Math.cos(t * 0.12) > 0 ? 0 : PI;
    },
    { y: f, z: 7.35 },
  );
}

export function buildModel(kind, mode, dims = {}) {
  const M = new Model(mode, dims.accent);
  ({ building, room, network })[kind](M, dims);
  return M;
}
