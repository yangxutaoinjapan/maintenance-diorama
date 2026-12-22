// The maintenance page's scene: a 40-floor office tower going up in a business
// district on a rainy night (scene/tower.js), built as the maintenance window
// runs. The tower tops out at the planned end; if the work runs over, the
// overtime finishes the block around it: forecourt, parks, lighting.
//
// Progress comes from the window on the page: <html data-from data-until>.
// Without a start time it counts from when this visitor first opened the
// page (kept for the session, so the 5-minute refresh doesn't reset it).
//
// Two modes, picked by the visitor with the switch at the top right (the
// config sets which one a visitor starts in, and can hide the switch):
//   clock  the tower follows the maintenance window, as above
//   free   the visitor drags a timeline (scene/timeline.js) from the empty
//          site to the finished block; the window no longer moves the tower
// The clock, countdown and notice board keep real time in both.
//
// Preview overrides: ?progress=0..2 (1 = topped out, 2 = everything done),
// ?mode=clock|free, ?season=spring|summer|autumn|winter, ?still=1.
import { startTower } from "./tower.js";
import { mountTimeline } from "./timeline.js";
import "./overlay.js";

const canvas = document.getElementById("c");
const root = document.documentElement;
const query = new URLSearchParams(location.search);
const small = Math.min(innerWidth, innerHeight) < 700;
// Text for the notice board; the page provides it (window.MAINTENANCE.notice).
const NOTICE = Object.assign({
  title: "工事のお知らせ",
  subject: "Example Cloud 基盤更新工事",
  lines: ["ただいまシステムの保守作業を", "行っております。", "ご迷惑をおかけしますが、", "ご理解とご協力を", "お願いいたします。"],
  eta: "",
  owner: "発注者　Example Cloud",
  plate: "Example Cloud",
  site: "Example Cloud 作業所",
  address: "本町 3-2",
}, (window.MAINTENANCE || {}).notice || {});

const SEASON = 40;
const season = { spring: 0, summer: SEASON, autumn: SEASON * 2, winter: SEASON * 3 }[query.get("season")] ?? 0;

// ---------- progress from the maintenance window ----------
const HOUR = 3600e3, FALLBACK_PLAN = 8 * HOUR, MIN_PLAN = HOUR;
const until = Date.parse(root.dataset.until || "");
const from = Date.parse(root.dataset.from || "");
function firstSeen() {
  const key = `maintenance-first-seen:${root.dataset.until || ""}`;
  try {
    const kept = Number(sessionStorage.getItem(key));
    if (kept > 0) return kept;
    const now = Date.now(); sessionStorage.setItem(key, String(now)); return now;
  } catch { return Date.now(); }
}
const seen = isNaN(from) ? firstSeen() : NaN;
// the planned window [start, end]
function windowOf() {
  if (!isNaN(from) && !isNaN(until) && until > from) return [from, until];
  if (!isNaN(from)) return [from, from + FALLBACK_PLAN];
  if (!isNaN(until)) return [Math.min(seen, until - MIN_PLAN), until];
  return [seen, seen + FALLBACK_PLAN];
}
const [start, end] = windowOf(), plan = end - start;
// 0..1 across the plan; past the end, the overtime runs at the same pace up to 2
const progressAt = (now) => Math.max(0, Math.min(2, (now - start) / plan));
const forced = parseFloat(query.get("progress") ?? "");

const tower = startTower({
  canvas,
  notice: NOTICE,
  small,
  still: query.has("still"),
  season,
});
const current = () => (isNaN(forced) ? progressAt(Date.now()) : Math.max(0, Math.min(2, forced)));

// ---------- mode: clock or free ----------
const DATA = window.MAINTENANCE || {};
const SCENE_CFG = Object.assign({ mode: "clock", switch: true }, DATA.scene || {});
const COPY = DATA.timeline || {};
const asMode = (m) => (m === "free" || m === "clock" ? m : null);
// kept for the session, per window, so the 5-minute refresh carries on where the visitor was
const stateKey = `maintenance-scene:${root.dataset.until || ""}`;
let state = {};
try { state = JSON.parse(sessionStorage.getItem(stateKey) || "{}") || {}; } catch { state = {}; }
let mode = asMode(query.get("mode")) || (SCENE_CFG.switch ? asMode(state.mode) : null) || asMode(SCENE_CFG.mode) || "clock";

const line = document.getElementById("tl-line"), read = document.getElementById("tl-read"), sw = document.getElementById("msw");
let timeline = null;
function save() {
  if (!timeline) return;
  state = { ...state, mode, p: timeline.value, playing: timeline.playing };
  try { sessionStorage.setItem(stateKey, JSON.stringify(state)); } catch {}
}
if (line && read) {
  const start = typeof state.p === "number" ? state.p : current();
  timeline = mountTimeline({
    line, read, copy: COPY, value: start, fresh: !state.touched,
    onChange: (v, why) => { if (mode === "free") tower.setProgress(v); if (why !== "play") save(); },
    onTouch: () => { state.touched = true; save(); },
  });
  addEventListener("pagehide", save);
}

const ICON = {
  clock: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.4 1.6"/></svg>',
  free: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h12M2 11h12"/><circle cx="10" cy="5" r="1.8"/><circle cx="5.5" cy="11" r="1.8"/></svg>',
};
const buttons = {};
if (sw && SCENE_CFG.switch && timeline) {
  sw.setAttribute("aria-label", COPY.group || "");
  for (const m of ["clock", "free"]) {
    const b = document.createElement("button");
    b.type = "button"; b.title = COPY[m] || m; b.setAttribute("aria-label", COPY[m] || m);
    b.innerHTML = `${ICON[m]}<span>${(COPY[m] || m).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])}</span>`;
    b.addEventListener("click", () => setMode(m));
    sw.appendChild(b); buttons[m] = b;
  }
  sw.hidden = false;
}

function setMode(m, first = false) {
  if (!timeline) m = "clock";
  const was = mode;
  mode = m;
  root.classList.toggle("free", m === "free");
  for (const k in buttons) buttons[k].setAttribute("aria-pressed", String(k === m));
  if (first) return;
  if (m === "free") {
    // switching over: start from where the clock had the tower, so it doesn't jump
    if (was !== "free") timeline.set(current());
    tower.setProgress(timeline.value);
  } else {
    timeline.setPlaying(false);
    tower.setProgress(current());
  }
  save();
}
setMode(mode, true);
tower.snapProgress(mode === "free" ? timeline.value : current());
if (mode === "free" && state.playing) timeline.setPlaying(true);
setInterval(() => { if (mode === "clock" && isNaN(forced)) tower.setProgress(current()); }, 5000);
