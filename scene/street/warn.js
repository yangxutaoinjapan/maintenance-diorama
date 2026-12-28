// What stands round a plot when its service is not running as usual, drawn at real size and without a word:
//   works()   planned maintenance: black and yellow stripes on the hoarding, cones joined by bars, a yellow diamond sign
//   closed()  an outage: no scaffold and no hoarding, only a red and white line across the front and a red triangle
// Same pens and colour kinds as models.js, in the plot's own frame (front is +z). One unit is about 1.4 m.
import { Bag, C } from "./kit.js";

const Y = "t#ffc21a", K = "t#17181c", RED = "t#e23a28", WHITE = "t#f4f1ea";
const E = 5.85; // where the hoarding stands (kit.js, site())

// slanted stripes on an upright face from a to b; put(u, y) gives the point, n the normal
function stripes(w, a, b, y0, y1, put, n, one, two, step = 0.44, lean = 0.4) {
  const face = (c, u0, u1, k) => {
    const l = Math.max(a, u0), r = Math.min(b, u1), l2 = Math.max(a, Math.min(b, u0 + k)), r2 = Math.max(a, Math.min(b, u1 + k));
    if (r - l > 0.01 || r2 - l2 > 0.01) w.quad(c, put(Math.min(l, b), y0), put(Math.max(r, a), y0), put(r2, y1), put(l2, y1), n);
  };
  for (let u = a - lean, i = 0; u < b; u += step, i++) face(i % 2 ? one : two, u, u + step, lean);
}
const cone = (w, x, z) => w.box(K, x - 0.2, x + 0.2, 0.1, 0.15, z - 0.2, z + 0.2).tube("t#ff6a1f", [x, 0.15, z], [x, 0.78, z], 0.15, 0.04, 9).tube(WHITE, [x, 0.38, z], [x, 0.54, z], 0.106, 0.076, 9);
const post = (w, x, z, h, back = 0.05) => w.tube("t#8d939b", [x, 0.1, z - back], [x, h, z - back], 0.035, 0.035, 6).box(K, x - 0.24, x + 0.24, 0.1, 0.16, z - 0.24, z + 0.16);

export function works(gate = -2.4) {
  const bag = new Bag(), w = bag.at(), a = new Bag(), b = new Bag(), halos = [];
  // the hoarding: a striped band all along the top, in front and on both sides
  const front = (u, y) => [u, y, E + 0.052];
  for (const [p, q] of [[-E, gate - 1.36], [gate + 1.36, E]]) stripes(w, p, q, 0.5, 0.98, front, [0, 0, 1], "n#ffc21a", "n#17181c");
  stripes(w, -E, E, 0.5, 0.98, (u, y) => [E + 0.052, y, -u], [1, 0, 0], "n#ffc21a", "n#17181c");
  stripes(w, -E, E, 0.5, 0.98, (u, y) => [-E - 0.052, y, u], [-1, 0, 0], "n#ffc21a", "n#17181c");
  // lamps on it, one lit after the other
  const lamp = (x, z, i) => {
    w.box(K, x - 0.06, x + 0.06, 1.05, 1.14, z - 0.06, z + 0.06);
    (i % 2 ? a : b).at().cyl("g#ffffff", x, 1.14, z, 0.1, 0.2, 8, 0.075);
    halos.push([x, 1.26, z + 0.1, i % 2]);
  };
  [-5.7, -3.9, -0.9, 1.3, 3.5, 5.7].forEach((x, i) => lamp(x, E, i));
  for (const s of [-1, 1]) [2, -2.2].forEach((z, i) => lamp(s * E, z, i + (s > 0 ? 1 : 0)));
  // cones across the front, joined by striped bars
  const X = [-2.7, -0.9, 0.9, 2.7, 4.5], z = 6.85;
  for (const x of X) cone(w, x, z);
  for (let i = 0; i < X.length - 1; i++) for (let k = 0; k < 8; k++) w.bar(k % 2 ? K : Y, [X[i] + (k / 8) * 1.8, 0.7, z], [X[i] + ((k + 1) / 8) * 1.8, 0.7, z], 0.065);
  // the sign everybody knows: a yellow diamond, somebody at work with a shovel
  for (const [x, zz] of [[5.5, 6.7]]) {
    const r = 0.62, y = 1.62, f = zz + 0.02, D = (k, d) => [[x, y - k, f + d], [x + k, y, f + d], [x, y + k, f + d], [x - k, y, f + d]], N = [0, 0, 1];
    post(w, x, zz, 2.05);
    w.quad("n#17181c", ...D(r, 0), N); w.quad("n#ffc21a", ...D(r * 0.88, 0.008), N); w.quad("n#17181c", ...D(r, -0.02).reverse(), [0, 0, -1]);
    const ink = "n#17181c", P = (u, v) => [x + u, y + v, f + 0.02];
    w.bar(ink, P(-0.02, 0.1), P(-0.12, -0.12), 0.1).bar(ink, P(-0.12, -0.12), P(-0.2, -0.32), 0.065).bar(ink, P(-0.12, -0.12), P(0.0, -0.32), 0.065)
      .bar(ink, P(0.0, 0.08), P(0.14, -0.04), 0.05).bar(ink, P(-0.05, 0.05), P(0.26, -0.22), 0.035).ball(ink, x + 0.04, y + 0.23, f + 0.02, 0.07, 0.07, 0.02, 8, 6).ball(ink, x + 0.27, y - 0.27, f + 0.02, 0.12, 0.06, 0.02, 8, 5);
  }
  return { bag, lamps: [a, b], halos, color: 0xffa21f };
}

export function closed() {
  const bag = new Bag(), w = bag.at(), a = new Bag(), b = new Bag(), halos = [];
  const F = 6.5, X = [-6, -4, -2, 0, 2, 4, 6], Z = [4.3, 2.1, -0.1, -2.3];
  const stand = (x, z) => w.tube(WHITE, [x, 0.1, z], [x, 1.0, z], 0.045, 0.045, 7).cyl(RED, x, 0.1, z, 0.2, 0.07, 9).tube(RED, [x, 0.42, z], [x, 0.66, z], 0.05, 0.05, 7).ball(RED, x, 1.02, z, 0.07, 0.07, 0.07, 7, 5);
  // red and white tape from stand to stand
  const tape = (A, B, n) => {
    for (let k = 0; k < n; k++) {
      const p = (q) => [A[0] + ((B[0] - A[0]) * q) / n, A[1] + ((B[1] - A[1]) * q) / n], [x0, z0] = p(k), [x1, z1] = p(k + 1), l = Math.hypot(B[0] - A[0], B[1] - A[1]), N = [-(B[1] - A[1]) / l, 0, (B[0] - A[0]) / l], c = k % 2 ? "n#f4f1ea" : "n#e23a28";
      for (const s of [1, -1]) w.quad(c, [x0 + N[0] * 0.05 * s, 0.76, z0 + N[2] * 0.05 * s], [x1 + N[0] * 0.05 * s, 0.76, z1 + N[2] * 0.05 * s], [x1 + N[0] * 0.05 * s, 0.93, z1 + N[2] * 0.05 * s], [x0 + N[0] * 0.05 * s, 0.93, z0 + N[2] * 0.05 * s], [N[0] * s, 0, N[2] * s]);
    }
  };
  X.forEach((x) => stand(x, F)); X.slice(1).forEach((x, i) => tape([X[i], F], [x, F], 6));
  for (const s of [-6, 6]) { let was = [s, F]; for (const z of Z) { stand(s, z); tape(s < 0 ? [s, z] : was, s < 0 ? was : [s, z], 6); was = [s, z]; } }
  // red lamps
  [-6, -2, 2, 6].forEach((x, i) => {
    w.box(K, x - 0.12, x + 0.12, 1.04, 1.12, F - 0.12, F + 0.12);
    (i % 2 ? a : b).at().cyl("g#ffffff", x, 1.12, F, 0.13, 0.26, 9, 0.1);
    halos.push([x, 1.28, F + 0.12, i % 2]);
  });
  // a white triangle with a red rim and a stroke and a dot
  {
    const x = 4.7, z = 7.1, y = 1.36, f = z + 0.02, r = 0.74, N = [0, 0, 1];
    post(w, x, z, 1.9);
    const T = (k, d) => [0, 1, 2].map((i) => [x + Math.sin((i * 2.0944) + Math.PI * 0) * k, y + 0.16 + Math.cos(i * 2.0944) * k, f + d]);
    const tri = (c, k, d) => { const [p, q, s] = T(k, d); w.tri(c, p, s, q, N); };
    tri("n#e23a28", r, 0); tri("n#f4f1ea", r * 0.7, 0.008);
    { const [p, q, s] = T(r, -0.02); w.tri("n#e23a28", p, q, s, [0, 0, -1]); }
    w.box("n#17181c", x - 0.045, x + 0.045, y + 0.1, y + 0.42, f + 0.012, f + 0.03).box("n#17181c", x - 0.045, x + 0.045, y - 0.03, y + 0.05, f + 0.012, f + 0.03);
  }
  return { bag, lamps: [a, b], halos, color: 0xff3a26 };
}
export { C };
