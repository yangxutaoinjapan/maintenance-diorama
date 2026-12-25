// Geometry for the service models, as plain arrays (no three.js here).
// A colour is "<kind>#rrggbb"; the kind picks the material the triangles end up in:
//   t toon with outline   f toon with a fine outline   n toon without outline
//   y the crown of a tree that turns with the season: white here, coloured by its material
//   g glow, always lit    p glow that follows the service: lit when it is up, dark while it is down
//   w a lit window: the room behind it is drawn by look.js    v the netting on a scaffold
// People are 1.2 units tall.
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const cache = new Map();
function rgb(c) {
  let v = cache.get(c);
  if (!v) {
    const n = parseInt(c.slice(2), 16);
    v = [lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)];
    cache.set(c, v);
  }
  return v;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export const rnd = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

// What a colour is made of: a number that look.js draws (stone, brick, asphalt ...). Anything not named is plain paint.
const MADE = {
  1: "c4b8a2 aca08c b9a68c a08d74 c9a578 b08d64 6f727c d0c2a8 6f675b 5e5a54 655c50 857b6c 77746d 5d5b57 9a948a cbbd9f",
  2: "9c5a45",
  3: "b3b6ba 8f959d a7adb5 8d939b b4bbc2 9aa1a8 cdd3d8 9a9184 3c4049 4a4f58 8c8478",
  4: "2c2f37",
  5: "8d8375 9a9082 857b6e b9b0a0 aca392 b9bbbf e8e8e0 e0b83a 454a55",
  6: "6b4f38 59412e a79777 6d6459 6a4c31 7d6040 59442f 6d655c 4c4a4d 3a3a42 6e5238 604630 543c28 48331f 4e3823 33251a 45311f 7a6248 6b543d 5b4632 745539 5f452f 563d29 503824 553d29 4d3623 4a3423",
  7: "6f8797 9aa3a8 97a1ae cfd6de cbd3dd f0b01e e0692a 94604c 7d5140 7a4b36 7d8691 a2a8af 8d97a4 6d7580 39414f cbd4dc 4f8fbe 2f6b98 8d7a68 6e5a4a d9a62e 59606c b08050 2f6fb0 9aa3b0 8a939e 5f6771",
  8: "b98f55 a87848 d9b176 8a6a48 5b4636 8d765c 4e3626",
  9: "2b4160 34507a 2f4661 2c5560 3b3a40 3c4552 24344e 2c2b2e 263850 6f97bd 3c5674 8fc0e6 59615f",
  10: "46683f 5c8a48 6f9a4e ffffff f0f0f0 9c9c9c",
  11: "a9adb0 d6d2c8 bcb8ae e2ddd0 5f9c88 4d8272 d3d8dc c9a45a",
};
const SURF = new Map(Object.entries(MADE).flatMap(([k, v]) => v.split(" ").map((c) => [c, +k])));
const surfaceOf = (col) => (col[0] === "y" ? 10 : SURF.get(col.slice(2)) === 10 && col[0] !== "y" && col.slice(2) === "ffffff" ? 0 : SURF.get(col.slice(2)) || 0);

// Triangles collected by material kind: bag.k.t = { p, n, c }
export class Bag {
  constructor() {
    this.k = {};
  }
  // a pen that draws in its own frame: moved to x, y, z, turned by ry, scaled by s
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    return new Pen(this, x, y, z, ry, s);
  }
}

export class Pen {
  constructor(bag, x, y, z, ry, s) {
    Object.assign(this, { bag, x, y, z, c: Math.cos(ry), s: Math.sin(ry), k: s });
  }
  // the same pen, moved within its own frame
  sub(x = 0, y = 0, z = 0, ry = 0, k = 1) {
    const q = new Pen(
        this.bag,
        this.x + this.k * (x * this.c + z * this.s),
        this.y + this.k * y,
        this.z + this.k * (-x * this.s + z * this.c),
        0,
        this.k * k,
      ),
      a = Math.atan2(this.s, this.c) + ry;
    q.c = Math.cos(a);
    q.s = Math.sin(a);
    return q;
  }
  tri(col, a, b, c, na, nb, nc, uv) {
    const g = cross(sub(b, a), sub(c, a));
    nb = nb || na;
    nc = nc || na;
    if (dot(g, add(add(na, nb), nc)) < 0) {
      [b, c] = [c, b];
      [nb, nc] = [nc, nb];
      if (uv) uv = [uv[0], uv[2], uv[1]];
    }
    const q = this.bag.k[col[0]] || (this.bag.k[col[0]] = { p: [], n: [], c: [], s: [] }),
      v = rgb(col),
      made = surfaceOf(col);
    let i = 0;
    for (const [P, N] of [
      [a, na],
      [b, nb],
      [c, nc],
    ]) {
      if (uv) q.s.push(...uv[i++]);
      else q.s.push(1, 0, made, 0);
      q.p.push(
        this.x + this.k * (P[0] * this.c + P[2] * this.s),
        this.y + this.k * P[1],
        this.z + this.k * (-P[0] * this.s + P[2] * this.c),
      );
      q.n.push(N[0] * this.c + N[2] * this.s, N[1], -N[0] * this.s + N[2] * this.c);
      q.c.push(v[0], v[1], v[2]);
    }
  }
  quad(col, a, b, c, d, n) {
    if (col[0] === "w") {
      // where each corner lies in the window, how wide and high it is, and a number of its own
      const T = [n[2], 0, -n[0]],
        U = [a, b, c, d].map((p) => dot(p, T)),
        V = [a, b, c, d].map((p) => p[1]),
        u0 = Math.min(...U),
        v0 = Math.min(...V),
        W = Math.max(...U) - u0,
        H = Math.max(...V) - v0,
        k = Math.floor(Math.abs(Math.sin(u0 * 12.98 + v0 * 78.23 + (this.x + a[2]) * 3.7) * 43758.5) % 97),
        uv = U.map((u, i) => [u - u0, V[i] - v0, W, H + 10 * k]);
      this.tri(col, a, b, c, n, n, n, [uv[0], uv[1], uv[2]]);
      this.tri(col, a, c, d, n, n, n, [uv[0], uv[2], uv[3]]);
      return;
    }
    this.tri(col, a, b, c, n);
    this.tri(col, a, c, d, n);
  }
  box(col, x0, x1, y0, y1, z0, z1) {
    const P = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
    for (const [i, j, k, l, n] of [
      [0, 1, 3, 2, [0, 0, -1]],
      [4, 5, 7, 6, [0, 0, 1]],
      [0, 2, 6, 4, [-1, 0, 0]],
      [1, 3, 7, 5, [1, 0, 0]],
      [2, 3, 7, 6, [0, 1, 0]],
      [0, 1, 5, 4, [0, -1, 0]],
    ])
      this.quad(col, P(i), P(j), P(k), P(l), n);
    return this;
  }
  // a box without the faces nobody can see: keep is any of f front, b back, l left, r right, t top, d underside
  open(col, x0, x1, y0, y1, z0, z1, keep = "flrt") {
    const P = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0],
      F = {
        b: [0, 1, 3, 2, [0, 0, -1]],
        f: [4, 5, 7, 6, [0, 0, 1]],
        l: [0, 2, 6, 4, [-1, 0, 0]],
        r: [1, 3, 7, 5, [1, 0, 0]],
        t: [2, 3, 7, 6, [0, 1, 0]],
        d: [0, 1, 5, 4, [0, -1, 0]],
      };
    for (const q of keep) {
      const [i, j, k, l, n] = F[q];
      this.quad(col, P(i), P(j), P(k), P(l), n);
    }
    return this;
  }
  // a flat outline standing up and facing +z, given anticlockwise and convex
  poly(col, pts, z) {
    for (let i = 1; i < pts.length - 1; i++) this.tri(col, [...pts[0], z], [...pts[i], z], [...pts[i + 1], z], [0, 0, 1]);
    return this;
  }
  // a round (or square, seg 4) bar from A to B
  tube(col, A, B, ra, rb = ra, seg = 10, flat = false) {
    const d = unit(sub(B, A)),
      u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(d, u),
      off = flat ? 0.5 : 0;
    const dir = (i) => {
      const a = ((i + off) / seg) * Math.PI * 2;
      return add([u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)], v, Math.sin(a));
    };
    for (let i = 0; i < seg; i++) {
      const n0 = dir(i),
        n1 = dir(i + 1),
        nf = flat ? unit(add(n0, n1)) : null,
        a0 = add(A, n0, ra),
        a1 = add(A, n1, ra),
        b0 = add(B, n0, rb),
        b1 = add(B, n1, rb);
      this.tri(col, a0, a1, b1, nf || n0, nf || n1, nf || n1);
      this.tri(col, a0, b1, b0, nf || n0, nf || n1, nf || n0);
      if (ra > 0.001) this.tri(col, A, a0, a1, [-d[0], -d[1], -d[2]]);
      if (rb > 0.001) this.tri(col, B, b0, b1, d);
    }
    return this;
  }
  bar(col, A, B, t) {
    return this.tube(col, A, B, t * 0.7071, t * 0.7071, 4, true);
  }
  cyl(col, x, y, z, r, h, seg = 12, rt = r) {
    return this.tube(col, [x, y, z], [x, y + h, z], r, rt, seg);
  }
  ball(col, x, y, z, rx, ry = rx, rz = rx, seg = 9, rows = 6, from = 0) {
    const P = (i, j) => {
        const a = (i / seg) * Math.PI * 2,
          b = (from + (1 - from) * (j / rows)) * Math.PI - Math.PI / 2;
        return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
      },
      W = (q) => [x + q[0] * rx, y + q[1] * ry, z + q[2] * rz],
      N = (q) => unit([q[0] / rx, q[1] / ry, q[2] / rz]);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < seg; i++) {
        const a = P(i, j),
          b = P(i + 1, j),
          c = P(i + 1, j + 1),
          d = P(i, j + 1);
        if (j > 0 || from) this.tri(col, W(a), W(b), W(c), N(a), N(b), N(c));
        if (j < rows - 1) this.tri(col, W(a), W(c), W(d), N(a), N(c), N(d));
      }
    return this;
  }
  // a curved plate standing on the ground: radius r, from angle a0 to a1 (0 faces +x, PI/2 faces +z)
  arc(col, r, a0, a1, y0, y1, seg = 6, th = 0.1, inner = col) {
    for (let i = 0; i < seg; i++) {
      const A = a0 + ((a1 - a0) * i) / seg,
        B = a0 + ((a1 - a0) * (i + 1)) / seg,
        P = (a, q, y) => [Math.cos(a) * q, y, Math.sin(a) * q],
        n0 = [Math.cos(A), 0, Math.sin(A)],
        n1 = [Math.cos(B), 0, Math.sin(B)],
        m = (n) => [-n[0], 0, -n[2]],
        q = r - th;
      this.tri(col, P(A, r, y0), P(B, r, y0), P(B, r, y1), n0, n1, n1);
      this.tri(col, P(A, r, y0), P(B, r, y1), P(A, r, y1), n0, n1, n0);
      this.tri(inner, P(A, q, y0), P(B, q, y0), P(B, q, y1), m(n0), m(n1), m(n1));
      this.tri(inner, P(A, q, y0), P(B, q, y1), P(A, q, y1), m(n0), m(n1), m(n0));
      this.quad(col, P(A, q, y1), P(B, q, y1), P(B, r, y1), P(A, r, y1), [0, 1, 0]);
    }
    for (const [a, s] of [
      [a0, -1],
      [a1, 1],
    ]) {
      const P = (q, y) => [Math.cos(a) * q, y, Math.sin(a) * q];
      this.quad(col, P(r - th, y0), P(r, y0), P(r, y1), P(r - th, y1), [-Math.sin(a) * s, 0, Math.cos(a) * s]);
    }
    return this;
  }
  // a flat ring facing up, or standing up facing +z
  ring(col, x, y, z, r0, r1, seg = 28, up = true) {
    for (let i = 0; i < seg; i++) {
      const A = (i / seg) * 6.2832,
        B = ((i + 1) / seg) * 6.2832,
        P = (a, r) => (up ? [x + Math.cos(a) * r, y, z + Math.sin(a) * r] : [x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
      this.quad(col, P(A, r0), P(A, r1), P(B, r1), P(B, r0), up ? [0, 1, 0] : [0, 0, 1]);
    }
    return this;
  }
  heap(col, x, z, r, h, seed = 3) {
    // spoil, sand, gravel
    const q = rnd(seed),
      n = 9,
      rim = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 6.2832,
          k = r * (0.82 + q() * 0.3);
        return [x + Math.cos(a) * k, 0, z + Math.sin(a) * k * 0.85];
      }),
      mid = rim.map((p) => [x + (p[0] - x) * 0.52, h * (0.62 + q() * 0.18), z + (p[2] - z) * 0.52]),
      top = [x + r * 0.05, h, z];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        N = (a, b, c) => {
          const g = unit(cross(sub(b, a), sub(c, a)));
          return g[1] < 0 ? [-g[0], -g[1], -g[2]] : g;
        };
      this.tri(col, rim[i], rim[j], mid[j], N(rim[i], rim[j], mid[j]));
      this.tri(col, rim[i], mid[j], mid[i], N(rim[i], mid[j], mid[i]));
      this.tri(col, mid[i], mid[j], top, N(mid[i], mid[j], top));
    }
    return this;
  }
}
