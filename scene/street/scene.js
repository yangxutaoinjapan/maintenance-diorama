// A square in the business district, cut open along its front. The buildings stand round
// it, one for each service, and turn their doors to it; a place nobody has taken yet is
// a shopping house. The tunnel and the halls under the street are what they all run on.
// Each follows its own schedule. This file lays them out, turns models.js into meshes and
// keeps light, camera and weather in the look of scene/tower.js.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Bag, C, rnd, ginkgo } from "./kit.js";
import { buildModel, topOf, HALL } from "./models.js";
import { buildMall, buildFountain, mallTop, officesBehind } from "./plaza.js";
import { bridge, rimAt, lookOf, floorY } from "./offices.js";
import { ACCENTS } from "../../src/schedule.ts";
import { makeBackdrop } from "./backdrop.js";
import { closed as closedKit, works as worksKit } from "./warn.js";
import { LAMPS, makeLook } from "./look.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ease = (x) => x * x * (3 - 2 * x);
const HALF = 6, // plots are 12 wide
  PLACES = 6; // how many stand round the square at least
// from a plot's own frame to the ground: moved to x, z and turned by a
const toWorld = (q, x, z) => [q.x + x * Math.cos(q.a) + z * Math.sin(q.a), q.z - x * Math.sin(q.a) + z * Math.cos(q.a)];
const cornersOf = (q, e = HALF, f = e) => [[-e, -f], [e, -f], [e, f], [-e, f]].map(([x, z]) => toWorld(q, x, z));
// the widest gap between two plots along either one's sides; below nought they overlap
function gapOf(A, B) {
  let g = -1e9;
  for (const q of [A, B])
    for (const k of [0, Math.PI / 2]) {
      const n = [Math.sin(q.a + k), Math.cos(q.a + k)],
        on = (Q) => cornersOf(Q).map((v) => v[0] * n[0] + v[1] * n[1]),
        a = on(A),
        b = on(B);
      g = Math.max(g, Math.min(...a) - Math.max(...b), Math.min(...b) - Math.max(...a));
    }
  return g;
}
// places on a bow open to the viewer, as tight as the plots allow; the outer ones turn a little towards the viewer
function bow(m) {
  for (let r = 14; ; r += 0.25) {
    const Q = Array.from({ length: m }, (_, i) => {
      const t = ((i / (m - 1)) * 2 - 1) * 1.396;
      return { x: Math.sin(t) * r, z: -Math.cos(t) * r * 1.05, a: -t * 0.65 };
    });
    if (Q.every((q, i) => !i || gapOf(Q[i - 1], q) > 0.4)) {
      const front = Math.max(...Q.flatMap((q) => cornersOf(q).map((v) => v[1])));
      for (const q of Q) q.z += -2.7 - front;
      return { Q, r, z: -2.7 - front };
    }
  }
}
// light round the edge of each plot: what a visitor can read without a word
export const LIGHTS = { wait: 0x7f9ff0, run: 0xffa53a, late: 0xff4a34, done: 0x4fe0b4, down: 0xff4a34 };

// the ground behind each plot, shared out between neighbours: everything up to the street behind and the edge of the
// block, less a passage between one and the next. In each plot's own frame, back left corner first.
const PASSAGE = 1.05;
function yardsOf(Q, x0, x1, zr) {
  const cutBy = (P, m, n) => {
    // keep the part of P on the side of m that n points to
    const out = [],
      on = (p) => (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        ka = on(a),
        kb = on(b);
      if (ka >= 0) out.push(a);
      if (ka >= 0 !== kb >= 0) out.push([a[0] + ((b[0] - a[0]) * ka) / (ka - kb), a[1] + ((b[1] - a[1]) * ka) / (ka - kb)]);
    });
    return out;
  };
  const back = (q) => [-Math.sin(q.a), -Math.cos(q.a)];
  return Q.map((q, i) => {
    const b = back(q);
    let P = [[x0 + 1.3, zr], [x0 + 1.3, -3], [x1 - 1.3, -3], [x1 - 1.3, zr]];
    P = cutBy(P, toWorld(q, 0, -4.78), b);
    P = cutBy(P, toWorld(q, 0, -15), [-b[0], -b[1]]);
    for (const [k, s] of [[i - 1, -1], [i + 1, 1]]) {
      const o = Q[k];
      if (!o) continue;
      const A = toWorld(q, s * HALF, -2),
        B = toWorld(o, -s * HALF, -2),
        c = back(o),
        l = Math.hypot(b[0] + c[0], b[1] + c[1]),
        d = [(b[0] + c[0]) / l, (b[1] + c[1]) / l],
        n = s > 0 ? [d[1], -d[0]] : [-d[1], d[0]],
        k0 = (q.x - A[0]) * n[0] + (q.z - A[1]) * n[1] > 0 ? 1 : -1,
        N = [n[0] * k0, n[1] * k0];
      P = cutBy(P, [(A[0] + B[0]) / 2 + N[0] * PASSAGE, (A[1] + B[1]) / 2 + N[1] * PASSAGE], N);
    }
    if (P.length < 3) return null;
    const co = Math.cos(q.a),
      si = Math.sin(q.a);
    let Y = P.map(([x, z]) => [(x - q.x) * co - (z - q.z) * si, (x - q.x) * si + (z - q.z) * co]).filter((p, j, all) => Math.hypot(p[0] - all[(j + 1) % all.length][0], p[1] - all[(j + 1) % all.length][1]) > 0.3);
    const area = Y.reduce((a, p, j) => a + p[0] * Y[(j + 1) % Y.length][1] - Y[(j + 1) % Y.length][0] * p[1], 0) / 2;
    if (Math.abs(area) < 14) return null; // too little to build on
    if (area > 0) Y.reverse();
    return Y;
  });
}

// where each service goes: buildings round the square, halls under the street in front, one tunnel through all
export function layout(works) {
  const net = works.find((w) => w.model === "network"),
    halls = works.filter((w) => w.model === "room"),
    rest = works.filter((w) => w.model === "building"),
    n = rest.length,
    { Q, r, z: zc } = bow(Math.max(PLACES, n)),
    all = Q.flatMap((q) => cornersOf(q)),
    W = Math.max(...all.map((v) => v[0])) * 2 + 2.4,
    x0 = -W / 2,
    x1 = W / 2,
    first = Math.floor((Q.length - n) / 2); // services take the middle places, shops the ends
  const rear = Math.min(...all.map((v) => v[1])) - 6.5; // where the street behind begins
  yardsOf(Q, x0, x1, rear + 1).forEach((yard, i) => (Q[i].yard = yard));
  const plots = rest.map((work, i) => ({
    ...Q[first + i],
    work,
    look: work.look ?? i,
    top: topOf(work.look ?? i),
    color: work.color || ACCENTS[(work.look ?? i) % ACCENTS.length],
  }));
  const shops = Q.filter((_, i) => i < first || i >= first + n).map((q, i, all) => {
    const k = all.length - 1 - i,
      kind = k && 1 + ((k - 1) % 2); // the one with the glass hall first, the rest in turn
    return { ...q, kind, top: mallTop(kind) };
  });
  const heart = { x: 0, z: (zc - r * 1.05 + 7 - 1.5) / 2 - 0.6, r: 4.2 }; // the fountain
  const step = W / Math.max(1, halls.length),
    w = Math.min(22, step - 5),
    rooms = halls.map((work, i) => ({ x: x0 + step * (i + 0.5), w, work, kind: work.kind ?? i }));
  // one line for each building, in its own colour, from the halls it runs on: up in the middle, across the road,
  // round the fountain and out to its door
  const lanes = plots.map((q, i) => {
    const f = rooms.filter((h) => !q.work.uses || q.work.uses.includes(h.work.id)),
      x = (i - (n - 1) / 2) * Math.min(0.9, 8 / n),
      door = toWorld(q, 0, 5.9),
      turn = Math.atan2(door[0] - heart.x, door[1] - heart.z), // 0 towards the viewer
      ring = heart.r + 0.75 + 0.36 * Math.round((1 - Math.abs(turn) / Math.PI) * n * 0.9),
      path = [[x, -1.5]],
      from = Math.asin(Math.max(-1, Math.min(1, x / ring))),
      steps = Math.max(2, Math.ceil(Math.abs(turn - from) / 0.16));
    for (let k = 0; k <= steps; k++) {
      const a = from + ((turn - from) * k) / steps;
      path.push([heart.x + Math.sin(a) * ring, heart.z + Math.cos(a) * ring]);
    }
    path.push(door);
    return { x, color: q.color, y: -3.78 + i * 0.14, path, from: f.map((h) => ({ x: h.x + (i - (n - 1) / 2) * 0.34, id: h.work.id })) };
  });
  // a bridge wherever two neighbours belong together
  const bridges = [];
  for (let i = 1; i < n; i++) {
    const A = plots[i - 1],
      B = plots[i],
      kin = (a, b) => (a.work.links || []).includes(b.work.id);
    if (!kin(A, B) && !kin(B, A)) continue;
    const storey = 3 + (bridges.length % 2),
      a = toWorld(A, 0, -1.6),
      b = toWorld(B, 0, -1.6),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      own = (q, s) => [s * (d[0] * Math.cos(q.a) - d[1] * Math.sin(q.a)), s * (d[0] * Math.sin(q.a) + d[1] * Math.cos(q.a))],
      ra = rimAt(lookOf(A.look), storey, own(A, 1)) - 0.25,
      rb = rimAt(lookOf(B.look), storey, own(B, -1)) - 0.25;
    bridges.push({ a: A, b: B, x: a[0] + d[0] * ra, z: a[1] + d[1] * ra, y: floorY(storey) + 0.06, turn: Math.atan2(-d[1], d[0]), len: l - ra - rb });
  }
  return {
    bridges,
    strip: net,
    plots,
    shops,
    rooms,
    lanes,
    cross: [-13.4, 13.4].filter((x) => Math.abs(x) < W / 2 - 4),
    heart,
    x0,
    x1,
    rear,
    back: rear - 21,
    front: 10,
    depth: halls.length ? 12.9 : 7.4,
    high: Math.max(6, ...plots.map((q) => q.top), ...shops.map((q) => q.top)),
  };
}

// the cut face below the tunnel: soils that thin and swell, stones, a crack or two, and one old shell
function earthFace(w, { x0, x1, back, floor, B, front, rooms }) {
  const soils = ["n#6a4c31", "n#7d6040", "n#59442f", "n#6d655c", "n#4c4a4d", "n#3a3a42"],
    T0 = B,
    H = B - floor,
    cut = [0, 0.13, 0.3, 0.47, 0.66, 0.84, 1],
    wave = (i, u) => (i === 0 || i === 6 ? 0 : 0.26 * Math.sin(u * 0.31 + i * 1.9) + 0.13 * Math.sin(u * 0.83 + i * 3.1)),
    lvl = (i, u) => T0 - cut[i] * H + wave(i, u),
    { y0, y1 } = HALL;
  const strip = (a, b, z, side) => {
    const n = Math.max(1, Math.ceil((b - a) / 1.3));
    for (let k = 0; k < n; k++) {
      const u = a + ((b - a) * k) / n,
        v = a + ((b - a) * (k + 1)) / n,
        m = (u + v) / 2,
        hole = !side && rooms.some((r) => Math.abs(m - r.x) < r.w / 2);
      for (const [hi, lo] of hole
        ? [
            [T0, y1],
            [y0, floor],
          ]
        : [[T0, floor]])
        for (let i = 0; i < 6; i++) {
          const c = (y) => Math.max(lo, Math.min(hi, y)),
            p = [c(lvl(i, u)), c(lvl(i, v)), c(lvl(i + 1, v)), c(lvl(i + 1, u))];
          if (p[0] - p[3] < 0.01 && p[1] - p[2] < 0.01) continue;
          const P = side ? (s, y) => [z, y, s] : (s, y) => [s, y, z];
          w.quad(soils[i], P(u, p[0]), P(v, p[1]), P(v, p[2]), P(u, p[3]), side ? [side, 0, 0] : [0, 0, 1]);
        }
    }
  };
  const edges = [x0, ...rooms.flatMap((r) => [r.x - r.w / 2, r.x + r.w / 2]), x1];
  for (let i = 0; i < edges.length - 1; i++) strip(edges[i], edges[i + 1], front + 0.012);
  strip(back, front, x1 + 0.012, 1);
  strip(back, front, x0 - 0.012, -1);
  const q = rnd(5),
    free = (x, y, m) => y > y1 + m || y < y0 - m || !rooms.some((r) => Math.abs(x - r.x) < r.w / 2 + m);
  for (let i = 0; i < 130; i++) {
    const x = x0 + 0.6 + q() * (x1 - x0 - 1.2),
      d = q(),
      y = B - 0.25 - d * (H - 0.6),
      k = (0.08 + q() * 0.16) * (0.7 + d),
      a = q() * 6;
    if (!free(x, y, k + 0.12)) continue;
    w.poly(
      ["n#8f7a60", "n#a08c70", "n#77726c", "n#2c2620", "n#8a8a92"][i % 5],
      Array.from({ length: 6 }, (_, j) => [
        x + Math.cos(a + j * 1.047) * k * (0.8 + (0.35 * ((j * 7 + i) % 3)) / 2),
        y + Math.sin(a + j * 1.047) * k * 0.62,
      ]),
      front + 0.02,
    );
  }
  for (let i = 0; i < 7; i++) {
    const x = x0 + 2 + q() * (x1 - x0 - 4),
      y = floor + 0.4 + q() * 1.2;
    if (free(x, y, 0.5))
      w.poly(
        "n#25252c",
        [
          [x, y],
          [x + 0.9, y + 0.28],
          [x + 1.5, y + 0.2],
          [x + 0.8, y + 0.2],
        ],
        front + 0.021,
      );
  }
  const gap = edges.length > 3 ? (edges[2] + edges[3]) / 2 : x1 - 2.4,
    y = B - H * 0.6; // the shell
  for (let j = 0; j < 26; j++) {
    const a = j * 0.42,
      r = 0.12 + j * 0.021,
      b = a + 0.42,
      s = r + 0.021,
      P = (t, k) => [gap + Math.cos(t) * k, y + Math.sin(t) * k];
    w.poly(j % 2 ? "n#d8c39a" : "n#c4ac80", [P(a, r), P(a, r + 0.1), P(b, s + 0.1), P(b, s)], front + 0.024);
  }
}

export function startStreet({
  canvas,
  works,
  notice = "",
  font: family = "sans-serif",
  season = null,
  small = false,
  still = false,
  onFrame,
}) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches,
    L = layout(works);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 2));
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1a2238, 140, 360);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 900);
  const canvasTex = (w, h, paint) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // the far-away city, the clouds and the sky (backdrop.js). fair: 0 rain .. 1 a clear evening, while nothing is wrong or being worked on
  const backdrop = makeBackdrop({ small });
  scene.add(backdrop.mesh);
  let fair = 0,
    fairWant = 0;

  // ---------- materials: four for the whole block, plus one light material per plot ----------
  const gradientMap = (() => {
    const d = new Uint8Array([74, 74, 74, 255, 132, 132, 132, 255, 198, 198, 198, 255, 255, 255, 255, 255]),
      t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  })();
  const line = (m, o) => {
      m.userData.outlineParameters = o;
      return m;
    },
    glowMat = () => line(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false }), { visible: false });
  const look = makeLook({ small }),
    toon = () => look.solid(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap, vertexColors: true }));
  const MAT = {
    t: toon(),
    f: line(toon(), { thickness: 0.0015 }),
    n: line(toon(), { visible: false }),
    y: line(toon(), { thickness: 0.0015 }),
    g: glowMat(),
    w: line(look.room(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false })), { visible: false }), // the rooms behind the lit windows
    v: line(look.solid(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap, vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false }), true), { visible: false }), // netting
  }; // y: the ginkgos, which turn with the season
  let calls = 0,
    tris = 0;
  function meshes(bag, parent, power, fixedGlow) {
    const out = [];
    for (const k in bag.k) {
      const q = bag.k[k],
        g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(q.p), 3));
      g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(q.n), 3));
      g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(q.c), 3));
      g.setAttribute("aS", new THREE.BufferAttribute(new Float32Array(q.s), 4));
      const m = new THREE.Mesh(
          g,
          k === "p" ? power : k === "g" && parent.userData.own ? parent.userData.own : k === "g" && fixedGlow ? fixedGlow : MAT[k],
        ),
        lit = k === "p" || k === "g" || k === "w" || k === "v";
      if (k === "v") m.renderOrder = 2;
      if (lit && k !== "v" && !parent.userData.far) m.layers.enable(look.MIRROR); // the wet road shows it
      m.castShadow = !lit;
      m.receiveShadow = !lit;
      parent.add(m);
      out.push([k, m]);
      calls++;
      tris += q.p.length / 9;
    }
    return out;
  }
  const haloTex = canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.3, "rgba(255,255,255,.35)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  const halo = (x, y, z, color, size, parent, opacity = 0.7) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        opacity,
      }),
    );
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  };

  // light lying on wet ground: flat quads [x, z, half width, half depth, colour, y], added on top of what is there
  const poolMat = () =>
    line(
      new THREE.MeshBasicMaterial({
        map: haloTex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
      { visible: false },
    );
  const pool = (list, mat = poolMat()) => {
    const p = [],
      u = [],
      c = [],
      nn = [];
    for (const [x, z, a, b, col, y = 0.05] of list) {
      const q = new THREE.Color(col);
      for (const [i, j] of [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        p.push(x + i * a, y, z + j * b);
        u.push(i / 2 + 0.5, j / 2 + 0.5);
        c.push(q.r, q.g, q.b);
        nn.push(0, 1, 0);
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [k, v, n] of [
      ["position", p, 3],
      ["normal", nn, 3],
      ["color", c, 3],
      ["uv", u, 2],
    ])
      g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), n));
    return new THREE.Mesh(g, mat);
  };

  // ---------- one model on its plot ----------
  function plant(work, x, z, dims, a = 0) {
    const M = buildModel(work.model, work.state === "building" ? "dev" : "mnt", dims),
      root = new THREE.Group();
    root.position.set(x, 0, z);
    root.rotation.y = a;
    scene.add(root);
    const power = glowMat(),
      parts = M.parts.map((q) => {
        const g = new THREE.Group();
        meshes(q.bag, g, power);
        root.add(g);
        return { ...q, g, last: -1 };
      });
    // parts are drawn at their final place: rise and pop scale about y or a point, so the group is offset to match
    const movers = M.movers.map((q) => {
      const g = new THREE.Group();
      if (q.own) g.userData.own = glowMat();
      meshes(q.bag, g, power);
      root.add(g);
      return { ...q, g, mat: g.userData.own };
    });
    const layers = M.layers.map((q) => {
      const g = new THREE.Group(),
        made = meshes(q.bag, g, power);
      root.add(g);
      return { ...q, g, made, a: -1, b: -1 };
    });
    const halos = (M.halos || []).map(([a, b, c]) => halo(a, b, c, 0xffe2b8, 2.6, root)),
      auras = (M.aura || []).map(([a, b, c, col, size, k]) => ({ s: halo(a, b, c, col, size, root, 0), k }));
    return {
      work,
      x,
      z,
      a,
      root,
      parts,
      movers,
      layers,
      top: M.top || 0,
      halos,
      halosOn: M.halosOn,
      power,
      flash: 0,
      soon: 1,
      p: 0,
      want: 0,
      status: "wait",
      on: 0,
      busy: 0,
      auras,
      hint: 0,
      dev: M.mode === "dev",
    };
  }
  const units = [];
  if (L.strip) units.push(plant(L.strip, 0, 0, { x0: L.x0, x1: L.x1, lanes: L.lanes, cross: L.cross }));
  for (const q of L.rooms) units.push(Object.assign(plant(q.work, q.x, 0, { w: q.w, kind: q.kind }), { hall: q }));
  for (const q of L.plots) units.push(Object.assign(plant(q.work, q.x, q.z, { look: q.look, accent: q.color, yard: q.yard }, q.a), { plot: q }));
  const byId = new Map(units.map((u) => [u.work.id, u])),
    strip = L.strip ? byId.get(L.strip.id) : null;
  const raw = strip && strip.dev; // the whole block starts as bare ground when the platform itself is being built

  function pose(u) {
    for (const q of u.layers) {
      // storeys: move the ends of the drawn range
      const [f, g] = q.r(u.p, u.on),
        a = Math.max(0, Math.min(q.n, Math.floor(f + 1e-6))),
        b = Math.max(a, Math.min(q.n, Math.floor(g + 1e-6)));
      if (a === q.a && b === q.b) continue;
      q.a = a;
      q.b = b;
      for (const [k, m] of q.made) {
        const i = q.stops[a][k] || 0,
          j = q.stops[b][k] || 0;
        m.visible = j > i;
        m.geometry.setDrawRange(i, j - i);
      }
    }
    for (const q of u.parts) {
      const e = q.e(u.p);
      if (e === q.last) continue;
      q.last = e;
      const g = q.g;
      g.visible = e > 0.012;
      if (!g.visible) continue;
      if (q.style === "rise") {
        g.scale.y = Math.max(0.02, e);
        g.position.y = q.y * (1 - g.scale.y);
      } else if (q.style === "drop") {
        g.position.y = (1 - e) * q.h;
        const s = 0.6 + 0.4 * Math.min(1, e * 3);
        g.scale.set(1, s, 1);
      } else if (q.style === "row") {
        const s = Math.max(0.02, e);
        g.scale.x = s;
        g.position.x = q.at[0] * (1 - s);
      } else {
        const s = Math.max(0.02, e);
        g.scale.setScalar(s);
        g.position.set(q.at[0] * (1 - s), q.at[1] * (1 - s), q.at[2] * (1 - s));
      }
    }
  }

  // ---------- the ground everything stands on ----------
  // a level sheet with holes in it
  const sheetOf = (w, c, rim, holes, y) => {
    const V = (l) => l.map((q) => new THREE.Vector2(q[0], q[1])),
      all = [...rim, ...holes.flat()];
    for (const t of THREE.ShapeUtils.triangulateShape(V(rim), holes.map(V))) w.tri(c, ...t.map((i) => [all[i][0], y, all[i][1]]), [0, 1, 0]);
  };
  // the pit of a new building lies a little back on its plot
  const inside = (q, x, z, e) => {
    const c = Math.cos(q.a),
      n = Math.sin(q.a),
      u = (x - q.x) * c - (z - q.z) * n,
      v = (x - q.x) * n + (z - q.z) * c;
    return Math.abs(u) < e && Math.abs(v) < e;
  };
  const pit = (q) => {
    const [x, z] = toWorld(q, 0, -1.3);
    return { x, z };
  };
  const fixed = new Bag(),
    W = fixed.at(),
    road = new Bag(),
    R = road.at();
  {
    const { x0, x1, back, front, depth } = L,
      B = -5.7,
      T = -2.3,
      H = L.rooms.length,
      holes = L.plots.filter((q) => q.work.state === "building");
    // everything above -2.6 leaves room for the basements that are still to be dug
    const strips = [
      ["n#7a6248", -0.02, -0.18],
      ["n#6e5238", -0.18, -1.6],
      ["n#604630", -1.6, -2.6],
    ];
    for (const [c, hi, lo] of strips) {
      W.open(c, x0, x1, lo, hi, back, 3.9, "lrb");
      for (const q of holes) {
        const P = cornersOf({ ...q, ...pit(q) }, 5.4, 4.1);
        P.forEach((a, i) => {
          const b = P[(i + 1) % 4],
            l = Math.hypot(P[(i + 2) % 4][0] - b[0], P[(i + 2) % 4][1] - b[1]),
            n = [(P[(i + 2) % 4][0] - b[0]) / l, 0, (P[(i + 2) % 4][1] - b[1]) / l];
          W.quad(c, [a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], n);
        });
      }
    }
    sheetOf(W, "n#7a6248", [[x0, back], [x1, back], [x1, 3.9], [x0, 3.9]], holes.map((q) => cornersOf({ ...q, ...pit(q) }, 5.4, 4.1)), -0.02);
    W.box("n#604630", x0, x1, -3.4, -2.6, back, 3.9).box("n#543c28", x0, x1, B, -3.4, back, 3.9).box("n#543c28", x0, x1, B, T, 3.9, 5);
    // under the tunnel: earth and rock between the halls
    const { y0, y1, z0 } = HALL,
      floor = -depth,
      ys = H ? [B, y1, y0, floor] : [B, floor];
    W.box("n#48331f", x0, x1, floor, B, back, H ? z0 : front);
    if (H) {
      W.box("n#4e3823", x0, x1, y1, B, z0, front).box("n#33251a", x0, x1, floor, y0, z0, front);
      const g = [x0, ...L.rooms.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2]), x1];
      for (let i = 0; i < g.length; i += 2) W.box("n#45311f", g[i], g[i + 1], y0, y1, z0, front);
    }
    earthFace(W, { x0, x1, back, floor, B, front, rooms: L.rooms });
    {
      const e = 0.45;
      W.box("n#4e3626", x0 - e, x1 + e, floor - 0.6, floor, back - e, front + e).box(
        "n#121317",
        x0 - e * 2,
        x1 + e * 2,
        floor - 1.0,
        floor - 0.6,
        back - e * 2,
        front + e * 2,
      );
      W.open("n#c9a45a", x0 - e - 0.02, x1 + e + 0.02, floor - 0.2, floor - 0.1, back - e, front + e + 0.02, "flr");
    }
    if (!strip) {
      const m = buildModel("network", "mnt", { x0, x1, lanes: L.lanes, cross: L.cross }),
        g = new THREE.Group(),
        pw = glowMat();
      for (const q of m.parts) if (q.e(6) > 0.5) meshes(q.bag, g, pw);
      scene.add(g);
    } // no work on the network: the tunnel is simply there, in service
    {
      const a = strip && strip.dev ? null : [Math.max(x0 + 2, -9.5), Math.min(x1 - 2, 9.5)];
      if (a)
        for (const [p, q] of [
          [x0, a[0]],
          [a[1], x1],
        ]) {
          for (const [c, u, v] of [
            ["n#745539", -0.18, -1.2],
            ["n#5f452f", -1.2, T],
          ])
            W.box(c, p, q, v, u, 3.9, front);
          W.box(C.asphalt, p, q, -0.18, 0, 3.9, 8.4)
            .box(C.kerb, p, q, -0.18, 0.12, 8.4, 8.6)
            .box(C.paving, p, q, -0.18, 0.1, 8.6, front)
            .box("n#e0b83a", p, q, 0, 0.012, 8.1, 8.2);
          for (let u = p; u < q - 0.2; u += 1.06)
            W.open(Math.round(u) & 1 ? "n#9a9082" : "n#857b6e", u + 0.02, Math.min(q, u + 1.04), 0.1, 0.108, 8.66, front - 0.04, "t");
          for (let u = p + 0.6; u < q - 1.6; u += 3.2) W.open(C.paint, u, u + 1.7, 0, 0.012, 4.55, 4.67, "t");
        }
    }
    if (raw) {
      const q = rnd(12);
      for (let i = 0; i < 18; i++) {
        const x = x0 + 1 + q() * (x1 - x0 - 2),
          z = -3.8 + q() * 5,
          k = 0.5 + q() * 1.4;
        W.box("n#6b543d", x - k, x + k, -0.02, -0.01, z - k * 0.4, z + k * 0.4);
      }
      for (const z of [1.4, 2.2]) for (let x = x0 + 0.5; x < x1 - 0.5; x += 0.7) W.box("n#5b4632", x, x + 0.4, -0.02, -0.008, z, z + 0.24);
    }
    R.box(C.asphalt, x0, x1, -0.02, 0, 0.6, 3.9).box(C.kerb, x0, x1, -0.02, 0.12, 0.4, 0.6).box(C.paint, x0, x1, 0, 0.012, 0.85, 0.95);
    for (let x = x0 + 1; x < x1 - 1; x += 3.2) R.box(C.paint, x, x + 1.7, 0, 0.012, 3.8, 3.9);
    const { rear, heart } = L,
      placesAll = [...L.plots, ...L.shops];
    sheetOf(R, C.paving, [[x0, rear + 0.1], [x1, rear + 0.1], [x1, 0.4], [x0, 0.4]], placesAll.map((q) => cornersOf(q)), 0.1);
    R.open(C.paving, x0, x1, -0.02, 0.1, rear, 0.4, "lr");
    for (const q of placesAll) {
      const P = cornersOf(q);
      P.forEach((a, i) => {
        const b = P[(i + 1) % 4],
          m = P[(i + 2) % 4];
        R.quad(C.kerb, [a[0], -0.02, a[1]], [b[0], -0.02, b[1]], [b[0], 0.1, b[1]], [a[0], 0.1, a[1]], [(m[0] - b[0]) / 12, 0, (m[1] - b[1]) / 12]);
      });
    }
    // the square itself: rings of light and dark stone round the fountain, and spokes to the doors
    for (const [r, k, c] of [
      [heart.r + 0.35, 0.18, "n#b9b0a0"],
      [heart.r + 3.6, 0.5, "n#b9b0a0"],
      [heart.r + 4.3, 0.16, "n#aca392"],
      [heart.r + 6.6, 0.3, "n#b9b0a0"],
    ])
      R.ring(c, heart.x, 0.106, heart.z, r, r + k, 72);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.2832 + 0.13,
        P = (r, d) => [heart.x + Math.sin(a) * r + Math.cos(a) * d, 0.106, heart.z + Math.cos(a) * r - Math.sin(a) * d];
      R.quad("n#aca392", P(heart.r + 4.5, -0.07), P(heart.r + 4.5, 0.07), P(heart.r + 6.6, 0.07), P(heart.r + 6.6, -0.07), [0, 1, 0]);
    }
    for (let x = x0, k = 0; x < x1 - 0.2; x += 1.1, k++)
      for (const [j, a, b] of [
        [0, -1.48, -0.56],
        [1, -0.52, 0.36],
      ])
        R.open((k + j) & 1 ? "n#9a9082" : "n#857b6e", x + 0.02, Math.min(x1, x + 1.08), 0.1, 0.108, a, b, "t");
    for (const x of L.cross) {
      for (let z = 1.1; z < 3.8; z += 0.72) R.open(C.paint, x - 1, x + 1, 0, 0.016, z, z + 0.4, "t");
      R.open(C.paint, x + 1.5, x + 1.72, 0, 0.016, 1, 3.7, "t");
      for (const [px, pz, c] of [
        [x - 1.3, 0.05, "p#5fe0a0"],
        [x + 1.4, 0.05, "p#ff5a44"],
      ])
        R.bar(C.dark, [px, 0, pz], [px, 2.5, pz], 0.09)
          .box("t#1b1f29", px - 0.14, px + 0.14, 1.75, 2.5, pz + 0.02, pz + 0.2)
          .open(c, px - 0.08, px + 0.08, c === "p#5fe0a0" ? 1.84 : 2.24, c === "p#5fe0a0" ? 2.0 : 2.4, pz + 0.2, pz + 0.22, "f");
    }
    // ginkgos in a wide ring, with benches between them, open where the square meets the road
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.2832 + 0.2244,
        r = heart.r + 8.3,
        x = heart.x + Math.sin(a) * r,
        z = heart.z + Math.cos(a) * r * 0.86;
      if (z > -3 || (Math.abs(x) < 4 && z > heart.z) || placesAll.some((q) => inside(q, x, z, 7))) continue;
      const w = R.sub(x, 0, z, a);
      if (i % 2) {
        w.box("t#5d5b57", -0.62, 0.62, 0.1, 0.42, -0.62, 0.62);
        ginkgo(w, 0, 0, 1.0, 0.4);
        w.open("g#ffd9a0", -0.64, 0.64, 0.13, 0.17, -0.64, 0.64, "flrb");
      } else {
        w.box("t#a87848", -1, 1, 0.5, 0.58, -0.24, 0.24);
        for (const u of [-0.8, 0.8]) w.box(C.dark, u - 0.05, u + 0.05, 0.1, 0.5, -0.18, 0.18);
      }
    }
    // bare ground where a wing is going to stand, and small lights along the passages
    for (const q of L.plots)
      if (q.work.state === "building" && q.yard) {
        const P = q.yard.map((p) => toWorld(q, p[0], p[1]));
        for (let i = 1; i < P.length - 1; i++) R.tri("n#7a6248", [P[0][0], 0.115, P[0][1]], [P[i][0], 0.115, P[i][1]], [P[i + 1][0], 0.115, P[i + 1][1]], [0, 1, 0]);
      }
    const row = [...placesAll].sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) {
      const A = row[i - 1],
        B = row[i],
        p = toWorld(A, HALF, -3),
        q = toWorld(B, -HALF, -3),
        d = [-Math.sin(A.a) - Math.sin(B.a), -Math.cos(A.a) - Math.cos(B.a)],
        l = Math.hypot(...d);
      for (let k = 0; k < 7; k++) {
        const x = (p[0] + q[0]) / 2 + (d[0] / l) * k * 2,
          z = (p[1] + q[1]) / 2 + (d[1] / l) * k * 2;
        if (z < rear + 0.6 || Math.abs(x) > x1 - 1) break;
        R.box("g#ffd9a0", x - 0.12, x + 0.12, 0.1, 0.16, z - 0.12, z + 0.12);
      }
    }
    for (const q of L.shops) R.sub(q.x, 0, q.z, q.a).box(C.paving, -HALF, HALF, -0.02, 0.1, -HALF, HALF);
    for (const q of L.plots) if (q.work.state !== "building") R.sub(q.x, 0, q.z, q.a).box("n#9a9184", -HALF, HALF, -0.02, 0, -HALF, HALF);
    // the street behind, and the district that was there before: same stone, same cornice line, fewer lights
    W.box(C.asphalt, x0, x1, -0.02, 0, rear - 4.8, rear - 0.8)
      .box(C.paving, x0, x1, -0.02, 0.1, rear - 0.8, rear)
      .box(C.paving, x0, x1, -0.02, 0.1, back, rear - 4.8);
    for (let x = x0 + 1; x < x1 - 1; x += 2.4) W.box(C.paint, x, x + 1.2, 0, 0.012, rear - 2.85, rear - 2.75);
    officesBehind(W, x0, x1, rear - 6.4);
    for (let u = x0 + 2; u < x1 - 1; u += 4.4) ginkgo(W, u, rear - 5.6, 0.9, 0, "y#9c9c9c");
  }
  // lamps along the road, and globes round the square
  const lampPts = [-0.42, -0.2, 0.2, 0.42].map((k) => [k * (L.x1 - L.x0), -0.9]),
    globes = [];
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.3 + (1.4 * i) / 6),
      x = L.heart.x + Math.sin(a) * (L.heart.r + 6.1),
      z = L.heart.z + Math.cos(a) * (L.heart.r + 6.1);
    if (z < -2.4) globes.push([x, z]);
  }
  for (const [x, z] of globes)
    R.cyl(C.dark, x, 0.1, z, 0.13, 0.3, 8)
      .tube(C.dark, [x, 0.1, z], [x, 2.5, z], 0.06, 0.045, 6)
      .ball("p#ffe6ba", x, 2.68, z, 0.22, 0.22, 0.22, 8, 6);
  for (const [x, z] of lampPts)
    R.tube(C.dark, [x, 0, z], [x, 3.6, z], 0.07, 0.05, 6)
      .bar(C.dark, [x, 3.6, z], [x, 3.7, z + 0.9], 0.07)
      .box("p#ffe2ae", x - 0.16, x + 0.16, 3.56, 3.66, z + 0.6, z + 1.1);
  {
    const g = new THREE.Group();
    g.userData.far = true;
    meshes(fixed, g, MAT.g);
    scene.add(g);
  }
  const roadG = new THREE.Group(),
    roadPower = glowMat();
  meshes(road, roadG, roadPower);
  scene.add(roadG);
  {
    const q = rnd(23),
      list = [];
    for (const [x, z] of lampPts)
      list.push([x, z + 0.9, 2.2, 1.6, 0x4a3518, 0.13]);
    for (const [x, z] of globes) list.push([x, z, 2.4, 2.4, 0x5a4020, 0.13]);
    for (let i = 0; i < (small ? 6 : 0); i++) {
      const x = L.x0 + 2 + q() * (L.x1 - L.x0 - 4);
      list.push([x, 1.4 + q() * 1.8, 0.16 + q() * 0.22, 0.9 + q() * 1.2, [0x4a3a22, 0x1f3f4a, 0x4a2a1c, 0x2a3350][i % 4]]);
    }
    roadG.add(pool(list));
  }
  // on the near pavement: a bus stop, benches, planters, bicycles
  const front = new Bag(),
    FR = front.at();
  {
    const q = rnd(3),
      clear = (x) => Math.abs(x) > 11.3 && Math.abs(x) < L.x1 - 1.5 && !L.cross.some((c) => Math.abs(c - x) < 2),
      at = (x, f) => {
        if (clear(x)) f(x);
      };
    at(15.2, (x) => {
      FR.box("t#39414f", x - 1.7, x + 1.7, 2.1, 2.2, 8.7, 9.8);
      for (const u of [-1.6, 1.6]) FR.bar(C.steel, [x + u, 0.1, 9.7], [x + u, 2.1, 9.7], 0.09);
      FR.open("p#ffe9c4", x - 1.5, x + 1.5, 2.06, 2.1, 9.0, 9.2, "fd")
        .box("t#232936", x + 1.0, x + 1.55, 0.35, 1.9, 9.62, 9.72)
        .open("p#8fd8ff", x + 1.05, x + 1.5, 0.42, 1.84, 9.72, 9.74, "f")
        .open("p#8fd8ff", x + 1.05, x + 1.5, 0.42, 1.84, 9.6, 9.62, "b")
        .box("t#a87848", x - 1.2, x + 0.6, 0.45, 0.53, 9.3, 9.65);
      for (const u of [-1.0, 0.4]) FR.box(C.dark, x + u - 0.05, x + u + 0.05, 0.1, 0.45, 9.35, 9.6);
      FR.bar(C.steel, [x - 2.3, 0.1, 9.0], [x - 2.3, 2.3, 9.0], 0.08).tube(
        "p" + "#ffd27a",
        [x - 2.3, 2.3, 8.96],
        [x - 2.3, 2.3, 9.04],
        0.28,
        0.28,
        12,
      );
    });
    for (const x of [-15, 26.6, -26.6])
      at(x, () => {
        FR.box("t#a87848", x - 0.9, x + 0.9, 0.48, 0.56, 9.25, 9.65);
        for (const u of [-0.7, 0.7]) FR.box(C.dark, x + u - 0.05, x + u + 0.05, 0.1, 0.48, 9.3, 9.6);
        FR.cyl("t#3f6b4f", x + 1.5, 0.1, 9.45, 0.2, 0.62, 8, 0.22);
      });
    for (let x = L.x0 + 2.4; x < L.x1 - 2; x += 5.9)
      at(x, () => {
        FR.box("t#6d6a66", x - 0.8, x + 0.8, 0.1, 0.46, 9.45, 9.9);
        for (let k = 0; k < 4; k++)
          FR.ball(k % 2 ? "f#5c8a48" : "f#6f9a4e", x - 0.6 + k * 0.4, 0.6, 9.67, 0.26, 0.22 + q() * 0.1, 0.2, 6, 4);
      });
    for (const x of [-13, -13.7, 28.9, 29.6])
      at(x, () => {
        const c = x > 0 ? "t#c9573e" : "t#4d7fa8";
        for (const u of [-0.36, 0.36]) FR.ring(C.ink, x + u, 0.4, 9.05, 0.24, 0.3, 12, false);
        FR.bar(c, [x - 0.36, 0.4, 9.05], [x + 0.05, 0.72, 9.05], 0.06)
          .bar(c, [x + 0.05, 0.72, 9.05], [x + 0.36, 0.4, 9.05], 0.06)
          .bar(c, [x + 0.24, 0.85, 9.05], [x + 0.36, 0.4, 9.05], 0.05)
          .bar(C.ink, [x + 0.1, 0.87, 9.05], [x + 0.32, 0.87, 9.05], 0.06);
      });
  }
  const frontG = new THREE.Group();
  meshes(front, frontG, roadPower);
  scene.add(frontG);
  for (const h of roadG.children) if (h.isMesh) h.userData.road = true;
  const lampHalos = [
    ...lampPts.map(([x, z]) => halo(x, 3.55, z + 0.85, 0xffc98a, 2.3, roadG, 0.5)),
    ...globes.map(([x, z]) => halo(x, 2.68, z, 0xffd09a, 2.0, roadG, 0.5)),
  ];
  // the lines to the doors, let into the paving: each is lit while its service is up
  L.lanes.forEach((q, i) => {
    const b = new Bag(),
      w = b.at(),
      e = 0.07,
      P = q.path;
    const side = P.map((_, k) => {
      const A = P[Math.max(0, k - 1)],
        B = P[Math.min(P.length - 1, k + 1)],
        l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      return [((B[1] - A[1]) / l) * e, (-(B[0] - A[0]) / l) * e];
    });
    for (let k = 0; k < P.length - 1; k++) {
      const V = (j, d) => [P[j][0] + side[j][0] * d, 0.122, P[j][1] + side[j][1] * d];
      w.quad("p" + q.color, V(k, -1), V(k, 1), V(k + 1, 1), V(k + 1, -1), [0, 1, 0]);
    }
    const g = new THREE.Group();
    meshes(b, g, byId.get(L.plots[i].work.id).power);
    roadG.add(g);
  });
  // shops on the places nobody has taken, and the fountain in the middle
  const spans = L.bridges.map((q) => {
    const bag = new Bag(),
      g = new THREE.Group(),
      power = glowMat();
    bridge(bag.at(), q.len, q.a.color, q.b.color);
    meshes(bag, g, power);
    g.position.set(q.x, q.y, q.z);
    g.rotation.y = q.turn;
    scene.add(g);
    return { g, power, a: byId.get(q.a.work.id), b: byId.get(q.b.work.id) };
  });
  for (const q of L.shops) {
    const g = new THREE.Group(),
      M = buildMall(q.kind, q.yard);
    meshes(M.bag, g, roadPower);
    for (const [x, y, z, c, size, o] of M.halos || []) lampHalos.push(Object.assign(halo(x, y, z, c, size, g, o), { k0: o }));
    g.add(pool([[0, 4.6, 6.2, 2.6, 0x8a6638, 0.12]]));
    g.position.set(q.x, 0, q.z);
    g.rotation.y = q.a;
    roadG.add(g);
  }
  const heartMat = glowMat(),
    heartG = new THREE.Group();
  heartG.userData.own = heartMat;
  meshes(buildFountain(L.heart.r), heartG, roadPower);
  heartG.position.set(L.heart.x, 0, L.heart.z);
  roadG.add(heartG);
  const heartPool = pool([[0, 0, L.heart.r * 1.9, L.heart.r * 1.9, 0xffffff, 0.13]]),
    heartHalo = halo(0, 1.3, 0, 0xffffff, 7, heartG, 0.3);
  heartG.add(heartPool);
  const heartTint = new THREE.Color();
  // water: a tall jet in the middle and a ring of small ones
  const JETS = small ? 13 : 19,
    DROPS = small ? 16 : 26,
    jp = new Float32Array(JETS * DROPS * 3),
    jg = new THREE.BufferGeometry(),
    jm = line(new THREE.PointsMaterial({ map: haloTex, size: 0.62, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 }), { visible: false });
  jg.setAttribute("position", new THREE.BufferAttribute(jp, 3));
  const jets = new THREE.Points(jg, jm);
  jets.frustumCulled = false;
  heartG.add(jets);
  function moveWater() {
    for (let j = 0; j < JETS; j++) {
      const a = (j / (JETS - 1)) * 6.2832,
        r = j ? L.heart.r * 0.74 : 0,
        top = j ? 1.25 + 0.35 * Math.sin(t * 0.9 + a * 2) : 3.9,
        inw = j ? 1.35 : 0;
      for (let i = 0; i < DROPS; i++) {
        const u = (i / DROPS + t * (j ? 0.55 : 0.42) + j * 0.37) % 1,
          w = j ? 0 : 0.5 * u * u,
          b = i * 2.4 + j;
        jp.set([Math.sin(a) * (r - inw * u) + Math.sin(b) * w, 0.5 + 4 * top * u * (1 - u), Math.cos(a) * (r - inw * u) + Math.cos(b) * w], (j * DROPS + i) * 3);
      }
    }
    jg.attributes.position.needsUpdate = true;
  }
  // the light round each plot
  const edges = units.map((u) => {
    const b = new Bag(),
      w = b.at(),
      white = "g#ffffff";
    if (u === strip) {
      w.box(white, L.x0, L.x1, -5.92, -5.72, 9.98, 10.1);
    } else if (u.hall) {
      const a = u.hall.w / 2,
        { y0, y1 } = HALL;
      w.box(white, -a, a, y0 - 0.05, y0 + 0.03, 9.98, 10.1)
        .box(white, -a, a, y1 - 0.03, y1 + 0.05, 9.98, 10.1)
        .box(white, -a - 0.04, -a + 0.04, y0, y1, 9.98, 10.1)
        .box(white, a - 0.04, a + 0.04, y0, y1, 9.98, 10.1);
    } else {
      const e = 6.12,
        t = 0.05;
      w.box(white, -e, e, 0.02, 0.16, e - t, e + t)
        .box(white, -e, e, 0.02, 0.16, -e - t, -e + t)
        .box(white, -e - t, -e + t, 0.02, 0.16, -e, e)
        .box(white, e - t, e + t, 0.02, 0.16, -e, e);
    }
    const g = new THREE.Group();
    g.userData.own = glowMat();
    meshes(b, g);
    g.position.set(u.x, 0, u.z);
    g.rotation.y = u.a;
    scene.add(g);
    u.edge = g.userData.own;
    return g;
  });
  // the warnings round a plot: one set for planned work, another for an outage; drawn only while they are needed
  for (const u of units) {
    if (!u.plot) continue;
    u.warn = [["run", worksKit], ["down", closedKit]].map(([kind, kit]) => {
      const K = kit(),
        g = new THREE.Group();
      meshes(K.bag, g);
      const mats = K.lamps.map((b) => {
        const q = new THREE.Group();
        q.userData.own = glowMat();
        meshes(b, q);
        g.add(q);
        return q.userData.own;
      });
      const hs = K.halos.map(([x, y, z, i]) => ({ i, s: halo(x, y, z, K.color, kind === "down" ? 2.4 : 1.7, g, 0) }));
      const glow = pool([[0, 7.4, 8.4, 3.2, K.color, 0.135]]);
      g.add(glow);
      g.position.set(u.x, 0, u.z);
      g.rotation.y = u.a;
      g.visible = false;
      scene.add(g);
      return { kind, g, mats, hs, glow, c: new THREE.Color(K.color), k: 0 };
    });
  }
  function moveWarnings(dt) {
    for (const u of units)
      for (const q of u.warn || []) {
        const want = q.kind === "down" ? u.status === "down" : (u.status === "run" || u.status === "late") && u.p > 0.35 && u.p < 5.55;
        q.k = still ? +want : Math.max(0, Math.min(1, q.k + (want ? dt : -dt) * 1.6));
        q.g.visible = q.k > 0.02;
        if (!q.g.visible) continue;
        q.g.scale.set(1, Math.max(0.02, ease(q.k)), 1);
        const speed = q.kind === "down" ? 5.2 : 3.1,
          on = [0, 1].map((i) => (reduced ? 1 : 0.16 + 0.84 * clamp(Math.sin(t * speed + i * Math.PI) * 3 + 0.5)));
        q.mats.forEach((m, i) => m.color.copy(q.c).multiplyScalar(0.25 + 1.5 * on[i]));
        for (const { i, s } of q.hs) s.material.opacity = 0.75 * on[i] * q.k;
        q.glow.material.opacity = (q.kind === "down" ? 0.55 : 0.3) * q.k * (0.75 + 0.25 * on[0]);
      }
  }
  // status beacon: turns over a plot that has run past its time
  units.forEach((u) => {
    u.beacon = halo(
      u === strip ? 0 : u.hall ? u.hall.w / 2 - 0.6 : -5.85,
      u === strip ? 1.6 : u.hall ? HALL.y1 - 0.7 : 2.1,
      u === strip ? 0.8 : u.hall ? 10 : 5.85,
      0xff4a34,
      3.4,
      u.root,
      0,
    );
  });

  // traffic on the two roads, stopped in front while the road is dug up
  const cars = [];
  {
    const q = rnd(8),
      tints = ["t#d9d5cb", "t#9aa0a8", "t#b8432f", "t#3d5f86", "t#4a7a5c"],
      beam = poolMat(),
      wheels = (w, xs, z, r) => {
        for (const a of xs)
          for (const s of [-1, 1])
            w.tube(C.ink, [a, r, s * (z - 0.14)], [a, r, s * (z + 0.04)], r, r, 9).tube(
              "t#8d939b",
              [a, r, s * (z + 0.04)],
              [a, r, s * (z + 0.05)],
              r * 0.5,
              r * 0.5,
              7,
            );
      };
    const kinds = {
      car(w, c) {
        w.box(c, -1.15, 1.15, 0.2, 0.62, -0.5, 0.5)
          .box(C.glass, -0.62, 0.62, 0.62, 1, -0.43, 0.43)
          .box(c, -0.52, 0.45, 1, 1.06, -0.41, 0.41);
        wheels(w, [-0.7, 0.7], 0.5, 0.23);
        return 1.15;
      },
      taxi(w) {
        w.box("t#e9b52e", -1.2, 1.2, 0.2, 0.64, -0.5, 0.5)
          .box(C.glass, -0.75, 0.65, 0.64, 1.04, -0.43, 0.43)
          .box("t#e9b52e", -0.65, 0.5, 1.04, 1.1, -0.41, 0.41)
          .box("g#fff0c0", -0.22, 0.1, 1.1, 1.24, -0.2, 0.2)
          .open("t#2b2f3a", -1.2, 1.2, 0.38, 0.46, -0.51, 0.51, "fb");
        wheels(w, [-0.72, 0.72], 0.5, 0.23);
        return 1.2;
      },
      van(w, c) {
        w.box("t#ece8de", -1.5, 0.75, 0.25, 1.5, -0.56, 0.56)
          .box(c, 0.75, 1.45, 0.25, 0.85, -0.54, 0.54)
          .box(C.glass, 0.75, 1.2, 0.85, 1.35, -0.5, 0.5)
          .open(c, -1.5, 0.75, 0.7, 0.95, -0.57, 0.57, "fb");
        wheels(w, [-0.95, 0.9], 0.54, 0.25);
        return 1.45;
      },
      bus(w) {
        w.box("t#e8e4da", -3, 3, 0.3, 1.95, -0.66, 0.66)
          .open("t#3f8f86", -3, 3, 0.3, 0.72, -0.67, 0.67, "fblr")
          .box("t#c9c4b8", -2.6, 2.4, 1.95, 2.08, -0.5, 0.5);
        for (let k = 0; k < 6; k++) w.open("g#e9c98e", -2.8 + k * 0.9, -2.02 + k * 0.9, 0.98, 1.62, -0.68, 0.68, "fb");
        w.open(C.glass, 2.9, 3.02, 0.9, 1.7, -0.58, 0.58, "r").open("g#ffb04a", 2.9, 3.03, 1.74, 1.88, -0.4, 0.4, "r");
        wheels(w, [-1.9, 1.9], 0.66, 0.3);
        return 3;
      },
    };
    const run = [
      ["car", L.rear - 1.8, 1, 0],
      ["taxi", L.rear - 3.8, -1, 0],
      ["bus", 7.1, 1, 1],
      ["car", 5.4, 1, 1],
      ["taxi", 2.9, -1, 1],
      ["van", 1.75, -1, 1],
      ["car", 5.4, 1, 1],
      ["car", L.rear - 1.8, 1, 0],
      ["car", 2.9, -1, 1],
      ["van", L.rear - 3.8, -1, 0],
    ].slice(0, small ? 7 : 10);
    run.forEach(([kind, z, d, front], i) => {
      const b = new Bag(),
        w = b.at(),
        l = kinds[kind](w, tints[i % 5]);
      w.open(C.lamp, l, l + 0.03, 0.38, 0.52, -0.42, -0.2, "r")
        .open(C.lamp, l, l + 0.03, 0.38, 0.52, 0.2, 0.42, "r")
        .open(C.tail, -l - 0.35 + (kind === "bus" || kind === "car" || kind === "taxi" ? 0.32 : 0), -l, 0.38, 0.52, -0.42, 0.42, "l");
      const g = new THREE.Group();
      meshes(b, g);
      g.add(
        pool(
          [
            [l + 1.9, 0, 2.1, 0.75, 0x6f644c, 0.04],
            [-l - 0.8, 0, 0.9, 0.45, 0x4a1410, 0.04],
          ],
          beam,
        ),
      );
      g.rotation.y = d > 0 ? 0 : Math.PI;
      scene.add(g);
      cars.push({
        g,
        z,
        d,
        front,
        l,
        side: i % 2 ? 1 : -1,
        s: 6 + i * 6.3,
        x: L.x0 + ((i * 0.37 + q() * 0.12) % 1) * (L.x1 - L.x0),
        v: kind === "bus" ? 3.1 : z === 2.9 || z === 5.4 ? 4.4 : 3.8 + q() * 0.5,
        a: 1,
      });
    });
  }

  // passers-by under umbrellas, all in two draws
  const N = small ? 24 : 48,
    walk = [];
  {
    const q = rnd(12),
      geo = (draw) => {
        const b = new Bag();
        draw(b.at(0, 0, 0, 0, 1.3));
        const o = { p: [], n: [], c: [] };
        for (const k in b.k) for (const m in o) o[m] = o[m].concat(b.k[k][m]);
        const g = new THREE.BufferGeometry();
        for (const [a, m] of [
          ["position", "p"],
          ["normal", "n"],
          ["color", "c"],
        ])
          g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(o[m]), 3));
        return g;
      };
    const body = new THREE.InstancedMesh(
      geo((w) => {
        w.open("n#232c40", -0.1, 0.1, 0, 0.36, -0.12, -0.01, "fblr")
          .open("n#232c40", -0.1, 0.1, 0, 0.36, 0.02, 0.13, "fblr")
          .open("n#5f6b86", -0.13, 0.13, 0.33, 0.7, -0.18, 0.18, "fblrt")
          .ball("n#d9b592", 0, 0.8, 0, 0.11, 0.12, 0.11, 6, 4)
          .bar("n#20242e", [0.08, 0.5, 0.12], [0.03, 1.12, 0.04], 0.025);
      }),
      MAT.n,
      N,
    );
    const brolly = new THREE.InstancedMesh(
        geo((w) => w.cyl("n#ffffff", 0.02, 0.98, 0.03, 0.46, 0.22, 8, 0.02)),
        MAT.n,
        N,
      ),
      tone = [0xc8553d, 0xe0b24a, 0x5f8fb8, 0xd9d5cb, 0x8a6fa8, 0x6f9a6a, 0x3a4152].map((c) => new THREE.Color(c));
    for (let i = 0; i < N; i++) {
      brolly.setColorAt(i, tone[i % 7]);
      const r = i % 5;
      if (i % 3) {
        // round the square, some close to the water, some past the doors; a few stand and look
        const d = q() < 0.5 ? 1 : -1;
        walk.push({ ring: L.heart.r + [1.9, 3.1, 5.2, 7.2][i % 4] + q() * 0.7, s: q() * 6.283, d, v: i % 7 === 1 ? 0 : 0.5 + q() * 0.45, ph: q() * 6 });
        continue;
      }
      walk.push({
        x: L.x0 + 1 + q() * (L.x1 - L.x0 - 2),
        z: [-0.5, -0.05, 8.7, -0.3, -0.2][r] + (q() - 0.5) * 0.25,
        d: q() < 0.5 ? 1 : -1,
        v: 0.55 + q() * 0.45,
        ph: q() * 6,
        front: r === 2,
      });
    }
    for (const m of [body, brolly]) {
      m.frustumCulled = false;
      m.castShadow = m === brolly;
      m.receiveShadow = true;
      scene.add(m);
    }
    walk.body = body;
    walk.brolly = brolly;
  }
  function moveWalkers(dt, open) {
    walk.forEach((w, i) => {
      let c = w.d,
        n = 0,
        k = open;
      if (w.ring) {
        w.s += ((w.d * w.v) / w.ring) * dt;
        w.x = L.heart.x + Math.sin(w.s) * w.ring;
        w.z = L.heart.z + Math.cos(w.s) * w.ring;
        c = Math.cos(w.s) * w.d; // facing along the ring
        n = -Math.sin(w.s) * w.d;
        k *= clamp((-0.9 - w.z) * 1.5);
      } else {
        w.x += w.d * w.v * dt;
        if (w.x > L.x1 - 0.6) w.d = -1;
        if (w.x < L.x0 + 0.6) w.d = 1;
        k *= (w.front && shut && Math.abs(w.x) < 11.2 ? 0 : 1) * Math.min(1, (L.x1 - 0.6 - Math.abs(w.x)) * 1.5 + 0.02);
      }
      if (near && !near.hall) k *= clamp((Math.hypot(w.x - near.notice.at[0], w.z - near.notice.at[2]) - 5) / 0.8); // nobody walks in front of the board being read
      const y = 0.1 + 0.05 * Math.abs(Math.sin(t * 6 * w.v + w.ph)),
        m = [c * k, 0, n * k, 0, 0, k, 0, 0, -n * k, 0, c * k, 0, w.x, k > 0.03 ? y : -300, w.z, 1];
      walk.body.instanceMatrix.array.set(m, i * 16);
      if (((i * 7) % 10) / 10 >= wet) m[13] = -300;
      walk.brolly.instanceMatrix.array.set(m, i * 16);
    });
    walk.body.instanceMatrix.needsUpdate = walk.brolly.instanceMatrix.needsUpdate = true;
  }

  // ---------- light, sky, rain: as in scene/tower.js ----------
  const hemi = new THREE.HemisphereLight(0x8493c4, 0x1c1a24, 0.5);
  scene.add(hemi);
  const span = Math.max(L.x1 - L.x0, 40) * 0.72,
    midZ = L.rear / 2;
  const moon = new THREE.DirectionalLight(0xb4c0e4, 0.6);
  moon.position.set(-34, 60, midZ + 44);
  moon.target.position.set(0, 0, midZ);
  scene.add(moon.target);
  moon.castShadow = true;
  moon.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 190 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.04;
  scene.add(moon);
  const fill = new THREE.DirectionalLight(0xa9b8e8, 0.3);
  fill.position.set(24, 18, 46);
  scene.add(fill);
  // the big work light: warm, from the front left, with real shadows; it stands over whatever is being worked on
  const big = new THREE.SpotLight(0xffbf80, 0, 150, 0.6, 0.9, 0.6);
  big.position.set(-20, 27, 31);
  big.target.position.set(2, 2, -3);
  big.castShadow = !small;
  big.shadow.mapSize.set(2048, 2048);
  big.shadow.bias = -0.0004;
  big.shadow.normalBias = 0.05;
  big.shadow.camera.near = 8;
  scene.add(big, big.target);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 1.0);
  rim.position.set(-14, 34, -52);
  scene.add(rim);
  {
    const t = canvasTex(256, 256, (g, w) => {
        const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        gr.addColorStop(0, "rgba(52,62,96,0.55)");
        gr.addColorStop(0.35, "rgba(32,40,68,0.32)");
        gr.addColorStop(1, "rgba(26,34,56,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, w);
      }),
      f = new THREE.Mesh(
        new THREE.CircleGeometry(60, 48),
        line(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }), { visible: false }),
      );
    f.rotation.x = -Math.PI / 2;
    f.position.y = -L.depth - 1.05;
    scene.add(f);
  }
  const dot = canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,0.9)");
    gr.addColorStop(0.75, "rgba(255,255,255,0.35)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2, 0, 7);
    g.fill();
  });
  const RAIN = small ? 1200 : 2600,
    rp = new Float32Array(RAIN * 6),
    rc = new Float32Array(RAIN * 6),
    rv = new Float32Array(RAIN),
    rr = rnd(9),
    TOPY = 40,
    sx = (L.x1 - L.x0) / 2 + 4,
    place = (i, y) => {
      const x = (rr() * 2 - 1) * sx,
        z = L.rear + rr() * (12 - L.rear);
      rp.set([x, y, z, x + 0.05, y - 0.45, z + 0.02], i * 6);
    };
  for (let i = 0; i < RAIN; i++) {
    place(i, rr() * TOPY);
    rv[i] = 14 + rr() * 6;
    const b = 0.55 + rr() * 0.45;
    rc.set([0, 0, 0, 0.74 * b, 0.82 * b, b], i * 6);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  rg.setAttribute("color", new THREE.BufferAttribute(rc, 3));
  const rain = new THREE.LineSegments(
    rg,
    line(
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      { visible: false },
    ),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  // ---------- four seasons, as in scene/tower.js ----------
  // Each holds for SEASON seconds and hands over to the next in FADE: sky light, the
  // ginkgos, petals, falling leaves or snow.
  const SEASON = 40,
    FADE = 8,
    SEASONS = ["spring", "summer", "autumn", "winter"];
  const flake = (paint) =>
    canvasTex(64, 64, (g) => {
      g.fillStyle = "#fff";
      paint(g);
    });
  const falling = (count, map, size, colors, seed) => {
    const r = rnd(seed),
      n = small ? Math.round(count * 0.4) : count,
      pos = new Float32Array(n * 3),
      col = new Float32Array(n * 3),
      ph = new Float32Array(n),
      c = new THREE.Color();
    const put = (i, y) => pos.set([(r() * 2 - 1) * sx, y, -16 + r() * 32], i * 3);
    for (let i = 0; i < n; i++) {
      put(i, r() * TOPY);
      c.setHex(colors[Math.floor(r() * colors.length)]);
      col.set([c.r, c.g, c.b], i * 3);
      ph[i] = r() * 6.28;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = line(
        new THREE.PointsMaterial({ map, size, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, alphaTest: 0.05 }),
        { visible: false },
      ),
      points = new THREE.Points(g, m);
    points.frustumCulled = false;
    points.visible = false;
    scene.add(points);
    return {
      points,
      m,
      drift(dt, fall, sway, spin) {
        for (let i = 0; i < n; i++) {
          const k = i * 3;
          ph[i] += dt * spin;
          pos[k] += (Math.sin(ph[i]) + 0.25) * sway * dt;
          pos[k + 1] -= fall * dt * (0.7 + (i % 7) * 0.06);
          pos[k + 2] += Math.cos(ph[i] * 0.7) * sway * 0.6 * dt;
          if (pos[k + 1] < 0.1) put(i, TOPY * (0.7 + r() * 0.3));
          if (pos[k] > sx) pos[k] = -sx;
        }
        g.attributes.position.needsUpdate = true;
      },
    };
  };
  const petals = falling(
    700,
    flake((g) => {
      g.beginPath();
      g.ellipse(32, 32, 14, 24, 0.5, 0, 7);
      g.fill();
      g.clearRect(28, 4, 8, 10);
    }),
    0.42,
    [0xffc8dc, 0xffb0cc, 0xfff0f4],
    51,
  );
  const leaves = falling(
    600,
    flake((g) => {
      g.beginPath();
      g.ellipse(32, 32, 26, 13, 0.6, 0, 7);
      g.fill();
    }),
    0.46,
    [0xe8b42a, 0xf2ca4a, 0xd8982a],
    52,
  );
  const snow = falling(
    2000,
    flake((g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.5, "rgba(255,255,255,.7)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    }),
    0.3,
    [0xffffff, 0xeef4ff],
    53,
  );
  const table = (...hex) => hex.map((h) => new THREE.Color(h)); // one colour for each season
  const FOG = table(0x2c2640, 0x1a2238, 0x2c2430, 0x323a50),
    SKY = table(0x988fc0, 0x8493c4, 0xa38f98, 0xa2b1d8),
    CROWN = table(0x9ab84a, 0x5f8a3e, 0xe4b334, 0x7a6a50),
    tint2 = new THREE.Color();
  const blend = (w, list, out) => {
    out.setRGB(0, 0, 0);
    list.forEach((c, i) => out.add(tint2.copy(c).multiplyScalar(w[i])));
  };
  let wet = 1;
  function moveSeasons(dt, live) {
    const i = Math.floor(t / SEASON) % 4,
      f = Math.max(0, ((t % SEASON) - (SEASON - FADE)) / FADE),
      k = f * f * (3 - 2 * f),
      w = [0, 0, 0, 0];
    w[i] = 1 - k;
    w[(i + 1) % 4] = k;
    const [sp, su, au, wi] = w;
    blend(w, FOG, scene.fog.color);
    blend(w, SKY, hemi.color);
    blend(w, CROWN, MAT.y.color);
    hemi.intensity = 0.5 + wi * 0.2;
    rain.material.opacity = 0.16 * (su + sp * 0.35 + au * 0.25);
    wet = su + wi * 0.85 + sp * 0.4 + au * 0.35; // umbrellas: all of them in the summer rain, some in spring and autumn
    for (const [q, on, ...how] of [
      [petals, sp, 1.2, 1.4, 1.4],
      [leaves, au, 1.6, 1.6, 2.2],
      [snow, wi, 1.5, 0.5, 0.8],
    ]) {
      q.points.visible = on > 0.01;
      q.m.opacity = on * 0.92;
      if (on > 0.01) q.drift(dt * live, ...how);
    }
  }

  const FAIRFOG = new THREE.Color(0x35588c),
    FAIRSKY = new THREE.Color(0xa9c4f0);
  function moveSky(dt) {
    fair = still ? fairWant : fair + Math.sign(fairWant - fair) * Math.min(Math.abs(fairWant - fair), dt * 0.55);
    backdrop.set(t, fair, hemi.color);
    scene.fog.color.lerp(FAIRFOG, fair);
    hemi.color.lerp(FAIRSKY, fair);
    hemi.intensity += 1.15 * fair;
    moon.intensity = 0.6 + 1.0 * fair;
    rain.material.opacity *= 1 - fair;
    rain.visible = fair < 0.98;
    wet *= 1 - fair; // the umbrellas are put away
  }

  // what travels through it all: from a hall, along the building's own line, up to its door
  const routes = [];
  L.lanes.forEach((q, i) => {
    const from = q.from.length ? q.from : [{ x: L.x0 + 1, id: null }];
    for (const h of from) {
      const P = [[h.x, h.id ? HALL.y1 - 0.6 : q.y, 10.2], [h.x, q.y, 10.2], [q.x, q.y, 10.2], [q.x, 0.25, 10.1], ...q.path.map(([x, z]) => [x, 0.25, z])],
        len = P.slice(1).map((a, k) => Math.hypot(a[0] - P[k][0], a[1] - P[k][1], a[2] - P[k][2]));
      routes.push({ P, len, sum: len.reduce((a, b) => a + b), color: q.color, from: h.id && byId.get(h.id), to: byId.get(L.plots[i].work.id), ph: routes.length * 0.37 });
    }
  });
  const DOTS = 8,
    fp = new Float32Array(routes.length * DOTS * 3).fill(-200),
    fc = new Float32Array(routes.length * DOTS * 3),
    fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
  fg.setAttribute("color", new THREE.BufferAttribute(fc, 3));
  routes.forEach((r, k) => {
    const c = new THREE.Color(r.color);
    for (let i = 0; i < DOTS; i++) fc.set([c.r, c.g, c.b], (k * DOTS + i) * 3);
  });
  const flow = new THREE.Points(
    fg,
    line(
      new THREE.PointsMaterial({
        map: haloTex,
        size: 1.35,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
      { visible: false },
    ),
  );
  flow.frustumCulled = false;
  scene.add(flow);
  function moveFlow() {
    routes.forEach((r, k) => {
      const up = Math.min(r.to.on, r.from ? r.from.on : 1, strip ? strip.on : 1) > 0.5;
      for (let i = 0; i < DOTS; i++) {
        const o = (k * DOTS + i) * 3;
        if (!up) {
          fp[o + 1] = -200;
          continue;
        }
        let u = (t * 5.5 + (i / DOTS + r.ph) * r.sum) % r.sum,
          j = 0;
        while (j < r.len.length - 1 && u > r.len[j]) u -= r.len[j++];
        const f = u / (r.len[j] || 1);
        for (let c = 0; c < 3; c++) fp[o + c] = r.P[j][c] + (r.P[j + 1][c] - r.P[j][c]) * f;
      }
    });
    fg.attributes.position.needsUpdate = true;
  }
  // paper confetti over a roof the moment its service is back
  const CONF = small ? 60 : 120,
    kp = new Float32Array(CONF * 3).fill(-300),
    kc = new Float32Array(CONF * 3),
    kv = [],
    kg = new THREE.BufferGeometry();
  kg.setAttribute("position", new THREE.BufferAttribute(kp, 3));
  kg.setAttribute("color", new THREE.BufferAttribute(kc, 3));
  let party = 0;
  const confetti = new THREE.Points(
    kg,
    line(new THREE.PointsMaterial({ map: dot, size: 0.42, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }), {
      visible: false,
    }),
  );
  confetti.frustumCulled = false;
  confetti.visible = false;
  scene.add(confetti);
  function cheer(u) {
    if (!u.plot) return;
    const q = rnd(7 + Math.round(u.x * 3 + 500)),
      cs = [u.plot.color, "#fff3da", "#ffd27a", u.plot.color, "#ffffff"].map((c) => new THREE.Color(c));
    party = 6;
    confetti.visible = true;
    for (let i = 0; i < CONF; i++) {
      const a = q() * 6.283,
        r = 1.5 + q() * 4.5;
      kp.set([u.x + (q() - 0.5) * 5, u.top + 1, u.z + 1], i * 3);
      kv[i] = [Math.cos(a) * r, 5 + q() * 6, Math.sin(a) * r * 0.7 + 1.2, q() * 6];
      const c = cs[i % 5];
      kc.set([c.r, c.g, c.b], i * 3);
    }
    kg.attributes.color.needsUpdate = true;
  }
  function moveParty(dt) {
    if (party <= 0) {
      confetti.visible = false;
      return;
    }
    party -= dt;
    for (let i = 0; i < CONF; i++) {
      const v = kv[i];
      v[1] = Math.max(-2.4 - (i % 5) * 0.3, v[1] - 9 * dt);
      v[0] *= 1 - dt * 0.6;
      v[2] *= 1 - dt * 0.6;
      kp[i * 3] += (v[0] + Math.sin(t * 4 + v[3]) * 0.8) * dt;
      kp[i * 3 + 1] += v[1] * dt;
      kp[i * 3 + 2] += v[2] * dt;
      if (kp[i * 3 + 1] < 0.2) kp[i * 3 + 1] = -300;
    }
    kg.attributes.position.needsUpdate = true;
    confetti.material.opacity = Math.min(1, party * 0.8);
  }
  // nothing is written on a building: the only words in the scene are on the notice boards
  const board = (tex, x, y, z, w, parent, k = 0.25, clear = true) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, w * k),
      line(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: clear, depthWrite: !clear }), { visible: false }),
    );
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  for (const u of units) {
    if (!u.plot) continue;
    u.spill = pool([
      [0, 4.3, 5.6, 2.0, 0x8a6638, 0.12],
      [0, 6.9, 5.2, 1.2, 0x5c4424, 0.125],
    ]);
    u.root.add(u.spill);
  }

  // ---------- the notice board beside each piece of work: what it is, and what is being done ----------
  const BW = 1.5,
    BH = 1.1,
    TW = 1050,
    TH = 770,
    PAPER = "#f4efe2",
    INK = "#1d2536"; // a person here is 1.2 tall, so this is about 2.1 m by 1.5 m
  // whole words where the language has spaces, otherwise after a comma when that gives two good lines
  function wrap(g, all, room, words) {
    const fits = (t) => g.measureText(t).width <= room,
      lines = [""];
    if (fits(all)) return [all];
    for (const w of words ? all.match(/\S+\s*/g) : [...all]) {
      const stays = !words && /[、。，．！？）」』·・ー]/.test(w); // never the first of a line
      if (!stays && !fits((lines[lines.length - 1] + w).trimEnd()) && lines[lines.length - 1]) lines.push("");
      lines[lines.length - 1] += w;
    }
    if (!words && lines.length === 2) {
      const k = all.search(/[，,、]/) + 1;
      if (k > 0 && fits(all.slice(0, k)) && fits(all.slice(k))) return [all.slice(0, k), all.slice(k)];
    }
    return lines;
  }
  // the band on top says the state, in the colours of the marks on the page; the popup on the page is the same board
  const BAND = { run: ["#ffc21a", "#17181c"], late: ["#ffc21a", "#17181c"], down: ["#d93a28", "#ffffff"], wait: ["#2f4a94", "#ffffff"], done: ["#1f7a5a", "#ffffff"] };
  function paintNotice(g, c, [band, on]) {
    const m = 74,
      room = TW - m * 2,
      font = (w, px) => {
        g.font = `${w} ${px}px ${family}`;
      },
      H = 176;
    g.globalAlpha = 1;
    g.fillStyle = PAPER;
    g.fillRect(0, 0, TW, TH);
    g.fillStyle = band;
    g.fillRect(0, 0, TW, H);
    g.textBaseline = "alphabetic";
    g.textAlign = "left";
    g.fillStyle = on;
    font(700, 84);
    g.fillText(c.head || notice, m, 118, room);
    let px = 150;
    do {
      font(700, px);
      px -= 4;
    } while (g.measureText(c.name).width > room && px > 50);
    g.fillStyle = INK;
    g.fillText(c.name, m - 6, 392);
    // the work in one or two lines, broken after a comma where there is one
    const all = c.content || "",
      latin = !/[\u3040-\u9fff\uac00-\ud7af]/.test(all);
    let size = 88,
      lines;
    do {
      size -= 6;
      font(400, size);
      lines = wrap(g, all, room, latin || /[\uac00-\ud7af]/.test(all));
      // smaller while there are too many lines, or while only a character or two is left for the last one
    } while ((lines.length > (size < 64 ? 3 : 2) && size > 46) || (lines.length > 1 && !latin && lines[lines.length - 1].trim().length < 3 && size > 66));
    g.fillStyle = "#3b4150";
    lines.slice(0, 3).forEach((l, i) => g.fillText(l, m, 552 + i * size * 1.4, room));
  }
  let near = null; // the service whose board is being read
  for (const u of units) {
    // two posts, a frame, a hood with a strip light; beside a hall it is a plate on the cut face
    if (!u.work.name) continue;
    const plate = !!u.hall,
      b = new Bag(),
      w = b.at(),
      a = BW / 2,
      y0 = plate ? 0 : 0.52,
      y1 = y0 + BH,
      frame = "f#39414f";
    if (!plate)
      for (const x of [-a - 0.06, a + 0.06])
        w.box("f#7d8691", x - 0.035, x + 0.035, 0, y1 + 0.06, -0.06, 0.01).box("f#a2a8af", x - 0.12, x + 0.12, 0, 0.06, -0.2, 0.15);
    else
      for (const x of [-a + 0.1, a - 0.1])
        for (const y of [y0 + 0.12, y1 - 0.12]) w.box("n#7d8691", x - 0.04, x + 0.04, y - 0.04, y + 0.04, -0.1, -0.03);
    w.box(frame, -a - 0.035, a + 0.035, y0 - 0.035, y1 + 0.035, -0.04, -0.006)
      .box(frame, -a - 0.08, a + 0.08, y1 + 0.05, y1 + 0.085, -0.08, 0.2)
      .open("g#fff0cf", -a + 0.06, a - 0.06, y1 + 0.03, y1 + 0.05, 0.13, 0.17, "fd");
    const g = new THREE.Group();
    g.userData.own = glowMat();
    meshes(b, g);
    const tex = canvasTex(TW, TH, (c) => {
      c.fillStyle = PAPER;
      c.fillRect(0, 0, TW, TH);
    });
    tex.anisotropy = 8;
    const face = board(tex, 0, y0 + BH / 2, 0.002, BW, g, BH / BW, false);
    // on the pavement by the hoarding; for the tunnel, by the barrier at the end of the hole
    const at = u.plot
      ? ((v) => [v[0], 0.1, v[1]])(toWorld(u.plot, -4.5, 6.35))
      : u.hall
        ? [u.x - u.hall.w / 2 - 1.05, (HALL.y0 + HALL.y1) / 2 - BH / 2, L.front + 0.12]
        : u.dev
          ? [L.x0 + 2.2, 0.1, -0.6]
          : [-11.95, 0.1, 9.35];
    g.position.set(...at);
    const face0 = plate ? 0 : u.plot ? u.plot.a : 0.12;
    g.rotation.y = face0;
    g.visible = false;
    scene.add(g);
    u.notice = {
      g,
      face,
      tex,
      at,
      turn: face0,
      lamp: g.userData.own,
      glow: halo(0, y1 + 0.02, -0.2, 0xffdca0, 1.5, g, 0), // behind the board, so that it never washes out the words
      dirty: true,
      box: [-a, a].flatMap((x) => [y0, y1].map((y) => [at[0] + x * Math.cos(face0), at[1] + y, at[2] - x * Math.sin(face0)])),
      s: 1,
    };
  }
  // one board is repainted in a frame, so that dragging the time stays smooth
  let turn = 0;
  const signsUp = units.filter((u) => u.notice);
  function moveNotices() {
    let done = false;
    turn++;
    for (let i = 0; i < signsUp.length; i++) {
      const u = signsUp[(i + turn) % signsUp.length],
        q = u.notice;
      const want = u.status === "done" ? 0 : 1;
      q.s = still || !q.ready ? want : q.s + (want - q.s) * 0.08;
      q.ready = true;
      q.g.visible = q.s > 0.02;
      q.g.scale.setScalar(q.s); // taken away when the work is done
      const on = 0.55 + 0.45 * u.busy;
      q.face.material.color.setScalar(0.92 * on);
      q.lamp.color.setScalar(0.15 + 0.95 * u.busy);
      q.glow.material.opacity = 0.3 * u.busy;
      if (q.dirty && (!done || still)) {
        paintNotice(q.tex.image.getContext("2d"), u.work, BAND[u.status] || BAND.done);
        q.tex.needsUpdate = true;
        q.dirty = false;
        done = true;
      }
    }
  }

  // the lamps every surface knows about (look.js): one for each street lamp and one for each site or hall
  const spots = [{ heart: 1 }, ...L.shops.map((shop) => ({ shop })), ...globes.filter((_, i) => i % 2 === 0).map((globe) => ({ globe })), ...lampPts.map((p) => ({ lamp: p })), ...units.map((u) => ({ u })), { x: L.x0 * 0.62 }, { x: L.x1 * 0.62 }].slice(0, LAMPS);
  function moveLamps(on) {
    look.lamps(spots.map(({ lamp, u, x, heart, shop, globe }) => {
      if (heart) return [L.heart.x, 1.6, L.heart.z, 13, heartMat.color.getHex(), 1.5 * on];
      if (globe) return [globe[0], 2.6, globe[1], 9, 0xffbe78, 1.5 * on];
      if (shop) return [...((v) => [v[0], 2.4, v[1]])(toWorld(shop, 0, 4.8)), 10, 0xffa850, 2.0 * on];
      if (lamp) return [lamp[0], 3.3, lamp[1] + 0.9, 8.5, 0xffbe78, 1.5 * on];
      else if (!u) return [x, -2.7, 8.8, 13, 0xffd9ac, 0.55]; // the tunnel's own strip lights
      else if (u === strip) return [0, -1.6, 9.2, 14, 0xffb870, 2.2 * u.busy + 0.25];
      else if (u.hall) return [u.x, HALL.y1 - 0.9, 9.4, 11, 0xffe6c4, 0.3 + 0.6 * Math.max(u.busy, u.on)];
      else {
        const b = u.busy; // a site is lit from the ground up, an open building by its own shop windows
        const v = toWorld(u.plot, -1.5 * b, 4.6 + 4.2 * b);
        if (u.status === "down") return [v[0], 2.6, v[1], 13, 0xff4a30, 2.6]; // the windows are dark: only the red lamps
        return [v[0], 1.7 + 3.6 * b, v[1], 8 + 11 * b, b > 0.5 ? 0xffb066 : 0xffa850, Math.max(3.4 * b, 1.6 * u.on)];
      }
    }), controls.target);
  }

  // ---------- rendering ----------
  const outline = new OutlineEffect(renderer, { defaultThickness: 0.0021, defaultColor: [0.045, 0.05, 0.1], defaultAlpha: 0.85 });
  class ToonPass extends Pass {
    constructor() {
      super();
      this.needsSwap = false;
    }
    render(r, w, read) {
      r.setRenderTarget(ink);
      r.clear();
      r.render(scene, camera);
      if (!small) outline.renderOutline(scene, camera); // too thin to see on a phone, and it draws everything a second time
      look.finish(r, ink, read, camera);
    }
  }
  const ink = new THREE.WebGLRenderTarget(1, 1, { samples: small ? 2 : 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
  composer.addPass(new ToonPass());
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.36, 0.55, 0.9);
  if (small) bloom.setSize = (w, h) => UnrealBloomPass.prototype.setSize.call(bloom, w / 2, h / 2); // the glow is soft anyway
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  canvas.style.touchAction = "pan-y";
  /* one finger still scrolls the page */ controls.enablePan = false;
  controls.enableZoom = false;
  controls.maxPolarAngle = 1.4;
  controls.minPolarAngle = 0.35;
  controls.autoRotate = !reduced && !still;
  controls.autoRotateSpeed = 0.3;
  let idle;
  let dragging = false;
  controls.addEventListener("start", () => {
    dragging = true;
    turnTo = null;
    controls.autoRotate = false;
    clearTimeout(idle);
  });
  controls.addEventListener("end", () => {
    dragging = false;
    clearTimeout(idle);
    idle = setTimeout(() => {
      controls.autoRotate = !reduced && !still;
    }, 6000);
  });

  // ---------- camera: the whole block, or one plot ----------
  const HOME = new THREE.Vector3(),
    dirOf = (az, pitch, out = new THREE.Vector3()) => out.set(Math.sin(az), Math.tan(pitch), Math.cos(az)).normalize(),
    HOME_AZ = 0.13,
    SWAY = 0.22;
  let azMid = HOME_AZ;
  controls.minAzimuthAngle = HOME_AZ - 1.3;
  controls.maxAzimuthAngle = HOME_AZ + 1.3; // the backs of the houses stay out of sight
  // where to stand: before the whole square, half turned to one building's front, or straight before a board
  function viewOf(u) {
    if (near && near === u) return dirOf(u.notice.turn + 0.12, 0.2);
    if (u && u.plot) return dirOf(u.a * 0.62 + 0.1, 0.3);
    if (u) return dirOf(0.28, 0.24);
    return dirOf(HOME_AZ, camera.aspect < 1 ? 0.7 : 0.52);
  }
  let focus = null,
    offset = [0, 0],
    shift = [0, 0],
    free = null,
    turnTo = null,
    fit;
  // what to keep in view, and from where
  function fitFor(u) {
    const n = near === u && u && u.notice.box,
      D = viewOf(u),
      P = [],
      box = (x0, x1, y0, y1, z0, z1) => {
        for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) P.push([x, y, z]);
      };
    if (n) for (const v of n) P.push([v[0], v[1] - 0.5, v[2]], [v[0], v[1] + 0.4, v[2]]);
    else if (!u) {
      for (const q of [...L.plots, ...L.shops]) for (const [x, z] of cornersOf(q, 5)) P.push([x, 0, z], [x, q.top + 1, z]);
      box(L.x0, L.x1, -L.depth - 0.6, 0, L.front, L.front);
    } else if (u === strip) box(-10, 10, -7, 4, 0, 10);
    else if (u.hall) box(u.x - u.hall.w / 2 - 0.6, u.x + u.hall.w / 2 + 0.6, HALL.y0 - 1.9, 0.5, 8, 10);
    else
      for (const [x, z] of [[-6.3, 6.5], [6.3, 6.5], [-5, -4], [5, -4]]) {
        const v = toWorld(u.plot, x, z);
        P.push([v[0], -0.6, v[1]], [v[0], camera.aspect < 1 ? 8 : 10.5, v[1]]); // the lower floors, where the hoarding, the signs and the board stand
      }
    // corners in the camera's own axes; then the distance and the centre that make them just fit
    const tv = Math.tan((camera.fov * Math.PI) / 360),
      th = tv * camera.aspect,
      mx = 1 - Math.abs(offset[0]) * 2,
      my = 1 - Math.abs(offset[1]) * 2,
      r = new THREE.Vector3(D.z, 0, -D.x).normalize(),
      up = new THREE.Vector3().crossVectors(D, r),
      pts = P.map((q) => {
        const v = new THREE.Vector3(...q);
        return [v.dot(r), v.dot(up), v.dot(D)];
      }),
      f0 = pts.reduce((a, q) => a + q[2], 0) / pts.length;
    let lo = 2,
      hi = 400,
      X = 0,
      Y = 0;
    const span2 = (k, tan, d) => {
      let a = -1e9,
        z = 1e9;
      for (const q of pts) {
        const w = (f0 + d - q[2]) * tan;
        a = Math.max(a, q[k] - w);
        z = Math.min(z, q[k] + w);
      }
      return [a, z];
    }; // the centre must lie between a and z
    for (let i = 0; i < 40; i++) {
      const d = (lo + hi) / 2,
        h = span2(0, th * mx, d),
        v = span2(1, tv * my, d);
      if (h[0] <= h[1] && v[0] <= v[1] && pts.every((q) => f0 + d - q[2] > 2)) {
        hi = d;
        X = (h[0] + h[1]) / 2;
        Y = (v[0] + v[1]) / 2;
      } else lo = d;
    }
    const c = new THREE.Vector3().addScaledVector(r, X).addScaledVector(up, Y).addScaledVector(D, f0);
    return { c: [c.x, c.y, c.z], d: hi * (u ? 1.06 : 1.0), dir: D };
  }
  const aim = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (Math.abs(shift[0]) + Math.abs(shift[1]) > 1e-4) camera.setViewOffset(w, h, shift[0] * w, shift[1] * h, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    const k = renderer.getPixelRatio();
    ink.setSize(Math.round(w * k), Math.round(h * k));
    look.size(Math.round(w * k), Math.round(h * k));
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 40 : 30;
    aim();
    fit = free || fitFor(focus);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  fit = fit || fitFor(null);
  const snapView = () => {
    fit = fitFor(focus);
    shift = [...offset];
    aim();
    controls.target.set(...fit.c);
    camera.position.copy(controls.target).addScaledVector(HOME.copy(fit.dir || viewOf(focus)), fit.d);
    azMid = Math.atan2(HOME.x, HOME.z);
    controls.update();
  };
  snapView();

  // ---------- frame ----------
  let t = Math.max(0, SEASONS.indexOf(season)) * SEASON + 1,
    last = performance.now(),
    running = true,
    shut = 0;
  const v3 = new THREE.Vector3();
  const lightCol = Object.fromEntries(Object.entries(LIGHTS).map(([k, c]) => [k, new THREE.Color(c)]));
  function step(dt) {
    const live = reduced ? 0 : 1;
    t += dt * live;
    for (const u of units) {
      if (Math.abs(u.want - u.p) > 1e-4) {
        const d = u.want - u.p;
        u.p += Math.sign(d) * Math.min(Math.abs(d), Math.max(dt * 0.9, Math.abs(d) * dt * 3));
      }
      pose(u);
      const work = u.status === "run" || u.status === "late" || u.status === "down",
        k = Math.min(1, dt * 2.5),
        whole = u.status !== "down" && (u.dev ? u.p > 5.6 : u.p < 0.12 || u.p > 5.75); // out of order: dark, whatever the building looks like
      u.busy += ((work ? 1 : 0) - u.busy) * k;
      if (whole && u.on < 0.02 && u.status === "done" && !u.told) {
        u.told = true;
        u.flash = 1;
      }
      if (!whole) u.told = false;
      u.on = whole ? Math.min(1, u.on + dt / 2.6) : Math.max(0, u.on - dt / 1.4);
      if (u.told && u.on >= 1) {
        u.told = null;
        cheer(u);
      }
      u.flash = Math.max(0, u.flash - dt / 3.4); // storey by storey, then the paper
      u.power.color.setScalar(0.1 + 0.9 * clamp(u.on * 1.6));
      const s = { p: u.p, on: u.on, busy: u.busy };
      if (u.spill) {
        u.spill.visible = u.on > 0.02;
        u.spill.material.opacity = 0.75 * u.on;
      }
      for (const q of u.movers) {
        const e = q.e(u.p),
          o = q.o,
          g = q.g;
        if (e <= 0.02) {
          g.visible = false;
          continue;
        }
        q.anim(o, t, s);
        g.visible = o.v > 0.02;
        if (!g.visible) continue;
        g.position.set(o.x, o.y, o.z);
        g.rotation.set(o.rx, o.ry, o.rz);
        g.scale.set((o.sx ?? 1) * e, (o.sy ?? 1) * e, (o.sz ?? 1) * e);
        if (q.mat) q.mat.color.setScalar(Math.max(0, o.k) * (q.o.fade ? e : 1));
      }
      const h = u.halosOn ? u.halosOn(u.p) * (0.25 + 0.75 * u.busy) : 0;
      for (const x of u.halos) x.material.opacity = 0.42 * h;
      for (const a of u.auras) a.s.material.opacity = a.k * u.on;
      const pulse =
        u.status === "late" || u.status === "down" ? 0.7 + 0.5 * Math.max(0, Math.sin(t * 3)) : u.status === "run" ? 0.85 + 0.12 * Math.sin(t * 1.4 + u.x) : 1;
      u.edge.color.copy(lightCol[u.status]).multiplyScalar(pulse * (u.status === "wait" ? 0.85 : 1) * (1 + 2.2 * u.flash) * (u.status === "done" ? 0.8 : 0.62) * (1 + 2.4 * u.hint) + ((held === u || focus === u) ? 0.5 : 0));
      u.hint = (held === u || focus === u) ? 1 : Math.max(0, u.hint - dt / 1.6);
      u.beacon.material.opacity = u.status === "late" || u.status === "down" ? 0.25 + 0.6 * Math.max(0, Math.sin(t * 3)) : 0;
    }
    const rp0 = raw ? clamp((strip.p - 4.9) / 0.8) : 1;
    roadG.visible = rp0 > 0.01;
    roadG.scale.y = Math.max(0.02, ease(rp0));
    const lampOn = raw ? clamp((strip.p - 5.4) / 0.4) : 1;
    roadPower.color.setScalar(0.08 + 0.92 * lampOn);
    for (const h of lampHalos) h.material.opacity = (h.k0 ?? 0.5) * lampOn;
    for (const q of spans) {
      // open while both ends are; dark while one is being worked on; not there before both buildings stand
      q.g.visible = (!q.a.dev || q.a.p > 4.7) && (!q.b.dev || q.b.p > 4.7);
      q.power.color.setScalar(0.07 + 0.93 * Math.min(q.a.on, q.b.on));
    }
    moveWater();
    {
      // the water takes the colour of the worst thing going on: warm white when all is well
      const bad = units.some((u) => u.status === "down" || u.status === "late"),
        busy = units.some((u) => u.status === "run");
      heartTint.set(bad ? 0xff4a34 : busy ? 0xffa53a : 0xffe2b4);
      heartMat.color.lerp(heartTint, still ? 1 : Math.min(1, dt * 2));
      jm.color.copy(heartMat.color);
      heartPool.material.color.copy(heartMat.color).multiplyScalar(0.3 * lampOn);
      heartHalo.material.color.copy(heartMat.color);
      heartHalo.material.opacity = 0.3 * lampOn;
    }
    shut = strip ? (strip.dev ? strip.p < 5.85 : strip.p > 0.05 && strip.p < 5.85) : false;
    for (const c of cars) {
      const turn = c.front && shut ? 1 : 0,
        open = rp0 > 0.95 && !(turn && (raw || L.x1 < 17));
      c.turn ??= turn;
      c.a += ((open && c.turn === turn ? 1 : 0) - c.a) * Math.min(1, dt * 3);
      if (c.turn !== turn && c.a < 0.03) c.turn = turn;
      let edge,
        ry = c.d > 0 ? 0 : Math.PI,
        z = c.z,
        x;
      if (c.turn) {
        // the road is up ahead: in on one side, round at the cones, and out again
        const zi = c.l > 2 ? 7 : 5.6,
          r = (zi - 2.7) / 2,
          m = L.x1 - 13.9,
          arc = Math.PI * r,
          sum = 2 * m + arc;
        c.s = (c.s + c.v * dt * live) % sum;
        const u = c.s,
          right = c.side > 0;
        if (u < m) {
          x = -L.x1 + u;
          z = zi;
          ry = 0;
        } else if (u < m + arc) {
          const a = (u - m) / r;
          x = -L.x1 + m + Math.sin(a) * r;
          z = 2.7 + r + Math.cos(a) * r;
          ry = a;
        } else {
          x = -L.x1 + m - (u - m - arc);
          z = 2.7;
          ry = Math.PI;
        }
        if (right) {
          x = -x;
          z = zi + 2.7 - z;
          ry += Math.PI;
        }
        edge = clamp((Math.min(u, sum - u) - c.l) / 1.2);
      } else {
        const e = c.l + 0.1;
        c.x += c.d * c.v * dt * live;
        if (c.x > L.x1 - e) c.x = L.x0 + e;
        if (c.x < L.x0 + e) c.x = L.x1 - e;
        x = c.x;
        edge = clamp(Math.min(c.x - L.x0 - e, L.x1 - e - c.x) / 1.2);
      }
      const s = c.a * edge;
      c.g.visible = s > 0.03;
      c.g.scale.setScalar(Math.max(0.01, s));
      c.g.position.set(x, 0.02, z);
      c.g.rotation.y = ry;
    }
    for (let i = 0; i < RAIN; i++) {
      const k = i * 6,
        d = rv[i] * dt * live;
      rp[k + 1] -= d;
      rp[k + 4] -= d;
      if (rp[k + 4] < 0) place(i, TOPY * (0.7 + rr() * 0.3));
    }
    rg.attributes.position.needsUpdate = true;
    frontG.visible = rp0 > 0.95;
    moveSeasons(dt, live);
    moveSky(dt);
    moveWalkers(dt * live, clamp(rp0 * 4 - 3));
    moveFlow();
    moveParty(dt * live);
    moveNotices();
    moveWarnings(dt);
  }
  // the first thing a line from the eye meets: a building, a shop, a hall or the tunnel
  function pick(px, py) {
    const o = camera.position,
      d = new THREE.Vector3((px / canvas.clientWidth) * 2 - 1, 1 - (py / canvas.clientHeight) * 2, 0.5).unproject(camera).sub(o).normalize();
    let best = null,
      far = 1e9;
    const test = (q, b, u) => {
      const c = Math.cos(q.a || 0),
        n = Math.sin(q.a || 0),
        turn = (x, z) => [x * c - z * n, x * n + z * c],
        [ox, oz] = turn(o.x - q.x, o.z - q.z),
        [dx, dz] = turn(d.x, d.z);
      let a = 0,
        z = 1e9;
      [[ox, dx], [o.y, d.y], [oz, dz]].forEach(([s0, v], i) => {
        const k0 = (b[i * 2] - s0) / (v || 1e-9),
          k1 = (b[i * 2 + 1] - s0) / (v || 1e-9);
        a = Math.max(a, Math.min(k0, k1));
        z = Math.min(z, Math.max(k0, k1));
      });
      if (a <= z && a < far) {
        far = a;
        best = { u, at: [o.x + d.x * a, o.y + d.y * a, o.z + d.z * a] };
      }
    };
    const wing = (q, h, u) => {
      // the low part behind: an upright block with the yard's outline
      if (!q.yard) return;
      const P = q.yard.map((p) => toWorld(q, p[0], p[1]));
      let a = Math.max(0, (d.y < 0 ? h - o.y : -o.y) / (d.y || 1e-9)),
        z = (d.y < 0 ? -o.y : h - o.y) / (d.y || 1e-9);
      P.forEach((A, i) => {
        const B = P[(i + 1) % P.length],
          n = [-(B[1] - A[1]), B[0] - A[0]], // outwards
          v = d.x * n[0] + d.z * n[1],
          k = ((A[0] - o.x) * n[0] + (A[1] - o.z) * n[1]) / (v || 1e-9);
        if (v < 0) a = Math.max(a, k);
        else z = Math.min(z, k);
      });
      if (a <= z && a < far) {
        far = a;
        best = { u, at: [o.x + d.x * a, o.y + d.y * a, o.z + d.z * a] };
      }
    };
    for (const u of units)
      if (u.plot) {
        test(u, [-5.4, 5.4, 0, u.top * (u.dev ? 0.5 : 1), -5, 3], u);
        wing(u.plot, 9, u);
      }
      else if (u.hall) test({ x: u.x, z: 0 }, [-u.hall.w / 2, u.hall.w / 2, HALL.y0, HALL.y1, 9, 10], u);
      else test({ x: 0, z: 0 }, [L.x0, L.x1, -5.7, -0.3, 9, 10], u);
    for (const q of L.shops) {
      test(q, [-5.4, 5.4, 0, q.top, -5, 3], null);
      wing(q, 5.4, null);
    }
    return best;
  }
  let tick = 0,
    held = null;
  // a device that cannot keep up gets a slightly softer picture instead of a jerky one
  const FULL = renderer.getPixelRatio();
  let slow = 0,
    grade = 0,
    warm = 0;
  function pace(ms) {
    if (still || ms > 400 || ++warm < 30) return;
    slow += ((ms > (small ? 45 : 30) ? 1 : 0) - slow) * 0.03;
    if (slow > 0.7 && grade < 3) {
      grade++;
      slow = 0;
      warm = 0;
      renderer.setPixelRatio(Math.max(0.75, FULL * [1, 0.8, 0.65, 0.5][grade]));
      composer.setPixelRatio(renderer.getPixelRatio());
      resize();
    }
  }
  // on a phone the rain and the cars are drawn 30 times a second, which saves half of the battery; the camera moves at full speed
  const moving = () => turnTo || dragging || Math.abs(fit.d - camera.position.distanceTo(controls.target)) > fit.d * 0.01;
  function frame(now) {
    if (small && now - last < 28 && !moving()) {
      if (alive) requestAnimationFrame(frame);
      return;
    }
    pace(now - last);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (running) {
      step(dt);
      const k = Math.min(1, dt * 2.6);
      if (Math.abs(offset[0] - shift[0]) + Math.abs(offset[1] - shift[1]) > 1e-4) {
        shift = shift.map((v, i) => v + (offset[i] - v) * k);
        aim();
      }
      const from = camera.position.clone().sub(controls.target);
      v3.set(...fit.c);
      controls.target.lerp(v3, k);
      v3.copy(from);
      const cur = v3.length() || 1;
      camera.position.copy(controls.target).addScaledVector(v3, 1 + (fit.d / cur - 1) * k);
      if (turnTo) {
        v3.copy(camera.position).sub(controls.target);
        const m = v3.length();
        v3.normalize().lerp(turnTo, k).normalize();
        camera.position.copy(controls.target).addScaledVector(v3, m);
        if (v3.dot(turnTo) > 0.9999) turnTo = null;
      }
      const away = camera.position.distanceTo(controls.target);
      scene.fog.near = Math.max(30, away);
      scene.fog.far = Math.max(90, away * 2.1);
      const u = focus || units.find((x) => x.status === "late" || x.status === "run" || x.status === "down");
      if (u) {
        // it leans towards the site in question, but never leaves the street in the dark
        v3.set(u.x * 0.45, 2, u.plot ? u.z * 0.7 : -3);
        big.target.position.lerp(v3, k * 0.5);
      }
      big.intensity += ((u ? 20 : 6) - big.intensity) * k;
      moveLamps(roadPower.color.r);
      if (controls.autoRotate) {
        const az = controls.getAzimuthalAngle();
        if (az > azMid + SWAY) controls.autoRotateSpeed = Math.abs(controls.autoRotateSpeed);
        if (az < azMid - SWAY) controls.autoRotateSpeed = -Math.abs(controls.autoRotateSpeed);
      }
      const sway = controls.autoRotate;
      if (near || free) controls.autoRotate = false;
      controls.update();
      controls.autoRotate = sway;
      // two shadow pictures, one a frame in turn; the mirror every other frame
      tick++;
      if (tick > 3 && big.castShadow) {
        moon.shadow.autoUpdate = tick % 2 === 0;
        big.shadow.autoUpdate = tick % 2 === 1;
      }
      if (small && tick > 3) moon.shadow.autoUpdate = tick % 5 === 0;
      if (tick < 4 || tick % (small ? 4 : grade ? 3 : 2) === 0) look.reflect(renderer, scene, camera);
      look.U.uMirrorOn.value = 1;
      renderer.info.reset();
      composer.render();
      onFrame && onFrame();
    }
    if (alive) requestAnimationFrame(frame);
  }
  let alive = true;
  requestAnimationFrame(frame);
  return {
    // p: 0..6 along the six steps; status: wait, run, late or done
    set(id, p, status, snap, content, head) {
      const u = byId.get(id);
      if (!u) return;
      if (content !== undefined && u.notice && (content !== u.work.content || head !== u.work.head)) {
        u.work.content = content;
        u.work.head = head;
        u.notice.dirty = true;
      }
      u.want = clamp(p, 0, 6);
      if (u.status !== status && u.notice) u.notice.dirty = true;
      u.status = status;
      if (near === u && status === "done") {
        near = null;
        fit = fitFor(focus);
      }
      if (snap) {
        u.p = u.want;
        u.busy = status === "run" || status === "late" || status === "down" ? 1 : 0;
        u.on = status !== "down" && (u.dev ? u.p > 5.6 : u.p < 0.12 || u.p > 5.75) ? 1 : 0;
        u.told = null;
        u.flash = 0;
        pose(u);
      }
    },
    // one service, or with board = true its notice board; no id: the whole street
    focus(id, snap, board = false) {
      focus = byId.get(id) || null;
      near = board && focus && focus.notice && focus.status !== "done" ? focus : null;
      free = null;
      fit = fitFor(focus);
      turnTo = fit.dir.clone();
      azMid = Math.atan2(turnTo.x, turnTo.z);
      if (snap) {
        snapView();
        turnTo = null;
      }
    },
    // closer (by < 1) or further away, keeping what is under the point where it is; true while closer than the whole street
    zoom(px, py, by) {
      v3.set((px / canvas.clientWidth) * 2 - 1, 1 - (py / canvas.clientHeight) * 2, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      const o = camera.position,
        hit = (k, at) => {
          const m = (at - o.getComponent(k)) / v3.getComponent(k);
          return m > 0 ? [o.x + v3.x * m, o.y + v3.y * m, o.z + v3.z * m] : null;
        };
      const under = pick(px, py);
      let P = under ? under.at : hit(1, 0);
      if (!P || P[2] > L.front) P = hit(2, L.front) || P || fit.c;
      const all = ((f, n) => {
          near = null;
          const a = fitFor(null);
          near = n;
          return a;
        })(focus, near),
        d = Math.max(3.4, fit.d * by);
      if (by > 1 && d >= all.d * 0.97) {
        free = near = focus = null;
        fit = all;
        return false;
      }
      const m = d / fit.d,
        lim = [
          [L.x0, L.x1],
          [-L.depth, L.high],
          [L.rear, L.front],
        ];
      free = fit = { d, dir: null, c: fit.c.map((c, i) => clamp(P[i] + (c - P[i]) * m, ...lim[i])) };
      near = null;
      turnTo = null;
      return true;
    },
    // is the notice board of a service under this point, with a little room for a finger
    boardAt(px, py) {
      let best = null,
        far = 1e9;
      for (const u of signsUp) {
        if (u.status === "done") continue;
        let x0 = 1e9,
          x1 = -1e9,
          y0 = 1e9,
          y1 = -1e9;
        for (const c of u.notice.box) {
          v3.set(...c).project(camera);
          const X = ((v3.x + 1) / 2) * canvas.clientWidth,
            Y = ((1 - v3.y) / 2) * canvas.clientHeight;
          x0 = Math.min(x0, X);
          x1 = Math.max(x1, X);
          y0 = Math.min(y0, Y);
          y1 = Math.max(y1, Y);
        }
        const px0 = Math.max(4, (26 - (x1 - x0)) / 2),
          d = Math.hypot(px - (x0 + x1) / 2, py - (y0 + y1) / 2);
        if (px >= x0 - px0 && px <= x1 + px0 && py >= y0 - 4 && py <= y1 + 4 && d < far) {
          far = d;
          best = u.work.id;
        }
      }
      return best;
    },
    // where the board of a service stands in the picture, in CSS pixels: the page's popup grows out of it
    boardRect(id) {
      const u = byId.get(id);
      if (!u || !u.notice) return null;
      const P = u.notice.box.map((c) => (v3.set(...c).project(camera), [((v3.x + 1) / 2) * canvas.clientWidth, ((1 - v3.y) / 2) * canvas.clientHeight])),
        X = P.map((p) => p[0]),
        Y = P.map((p) => p[1]);
      return { x: Math.min(...X), y: Math.min(...Y), w: Math.max(...X) - Math.min(...X), h: Math.max(...Y) - Math.min(...Y) };
    },
    // is the notice board of a service under this point, with a little room for a finger
    boardAt(px, py) {
      let best = null,
        far = 1e9;
      for (const u of signsUp) {
        if (u.status === "done") continue;
        let x0 = 1e9,
          x1 = -1e9,
          y0 = 1e9,
          y1 = -1e9;
        for (const c of u.notice.box) {
          v3.set(...c).project(camera);
          const X = ((v3.x + 1) / 2) * canvas.clientWidth,
            Y = ((1 - v3.y) / 2) * canvas.clientHeight;
          x0 = Math.min(x0, X);
          x1 = Math.max(x1, X);
          y0 = Math.min(y0, Y);
          y1 = Math.max(y1, Y);
        }
        const px0 = Math.max(4, (26 - (x1 - x0)) / 2),
          d = Math.hypot(px - (x0 + x1) / 2, py - (y0 + y1) / 2);
        if (px >= x0 - px0 && px <= x1 + px0 && py >= y0 - 4 && py <= y1 + 4 && d < far) {
          far = d;
          best = u.work.id;
        }
      }
      return best;
    },
    // which service is under a point of the canvas; a shop in front hides what is behind it
    at(px, py) {
      const q = pick(px, py);
      return q && q.u ? q.u.work.id : null;
    },
    // the light round one plot swells for a moment, in step with its icon on the page
    hint(id) {
      const u = byId.get(id);
      if (u) u.hint = 1;
    },
    // the building under the pointer keeps its light up
    hover(id) {
      held = byId.get(id) || null;
    },
    // 1: nothing is wrong or being worked on, a dry evening; 0: rain
    setFair(k) {
      fairWant = k;
    },
    setOffset(x, y) {
      offset = [x, y];
      fit = free || fitFor(focus);
    },
    setRunning(on) {
      running = on;
      last = performance.now();
    },
    dispose() {
      alive = false;
      running = false;
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    stats: () => ({ calls, tris: Math.round(tris) }),
  };
}
