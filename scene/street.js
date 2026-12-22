// The street page: every service in config.works is a building going through its
// own works on one street, the network is the tunnel under it, databases and
// compute are machine halls below. scene/street/scene.js draws it; this module
// runs the page around it: the timetable, going closer and back, and the zoom.
//
// Each service follows its own time and steps (src/schedule.ts). Nothing here can
// be dragged through time: the page shows what is happening now.
//
// Preview overrides: ?progress=0..1.2 (where in the whole timetable "now" is),
// ?season=spring|summer|autumn|winter, ?still=1.
import { startStreet } from "./street/scene.js";
import { axisOf, statusOf } from "../src/schedule.ts";
import { barStyle, barsOf, clockOf, noteOf, summaryOf, timetable } from "../src/street-view.ts";
import "./overlay.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement, stage = $("stage"), plan = $("plan");
const { works = [], street: copy = {}, timeZone = "UTC" } = window.MAINTENANCE || {};
const query = new URLSearchParams(location.search), clock = clockOf(timeZone);
const byId = new Map(works.map((w) => [w.id, w])), lone = works.length < 2;

// ---------- time ----------
const planned = axisOf(works, -Infinity, clock.offset(Date.now())), forced = parseFloat(query.get("progress") ?? "");
const now = () => (isNaN(forced) || !planned ? Date.now() : planned.from + forced * (planned.to - planned.from));

// Kept for the session, so that the 5-minute refresh carries on where the visitor
// was, and a service that was finished in between still gets its moment.
const KEY = "maintenance-street";
let kept = {};
try { kept = JSON.parse(sessionStorage.getItem(KEY) || "{}") || {}; } catch { kept = {}; }
const view = { focus: null, near: false, close: false, touched: false }; // near: at the notice board; close: zoomed in by hand
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ focus: view.focus, near: view.near, touched: view.touched, status: Object.fromEntries(works.map((w) => [w.id, statusOf(w, now()).status])) })); } catch {} };

// ---------- the timetable ----------
let street = null, drawn = "";
const rowOf = (id) => [...plan.querySelectorAll(".row")].find((r) => r.dataset.id === id);
function paint() {
  const t = now(), axis = axisOf(works, t, clock.offset(t)), key = axis ? `${axis.from}-${axis.to}` : "steps";
  if (key !== drawn) { plan.innerHTML = timetable({ works, now: t, copy, timeZone }); drawn = key; }
  for (const w of works) {
    const s = statusOf(w, t), r = rowOf(w.id), bars = barsOf(w, s, t, axis), track = r.querySelector(".track"), have = track.querySelectorAll("i");
    r.className = `row ${s.status}${r.classList.contains("gap") ? " gap" : ""}${view.focus === w.id ? " sel" : ""}${r.classList.contains("hot") ? " hot" : ""}`;
    r.querySelector(".who").setAttribute("aria-pressed", String(view.focus === w.id));
    r.querySelector("b").textContent = s.status === "run" || s.status === "late" ? s.name : "";
    r.querySelector("em").textContent = noteOf(works, w, s, t, copy, clock, !!axis?.dates);
    if (have.length === bars.length) bars.forEach((b, i) => { have[i].style.cssText = barStyle(b); });
    else { for (const i of have) i.remove(); for (const b of [...bars].reverse()) { const i = document.createElement("i"); i.style.cssText = barStyle(b); if (b.over) i.className = "over"; track.prepend(i); } }
    if (street) street.set(w.id, s.p, s.status);
  }
  if (axis) {
    const at = ((t - axis.from) / (axis.to - axis.from)) * 100, line = plan.querySelector(".now"), box = plan.querySelector(".axis"), room = 5200 / Math.max(120, box.clientWidth || 700);
    line.hidden = at < 0 || at > 100; line.style.left = `${at}%`; line.firstElementChild.textContent = clock.hm(t);
    [...box.children].forEach((e, i) => e.classList.toggle("by", !line.hidden && Math.abs(((axis.marks[i] - axis.from) / (axis.to - axis.from)) * 100 - at) < room)); // the hour gives way to the time that is shown
  }
  $("sum").textContent = summaryOf(works, t, copy);
  const w = byId.get(view.focus), s = w && statusOf(w, t);
  if (view.near && s?.status === "done") { view.near = false; focus(view.focus); return; } // its board has been taken away
  root.classList.toggle("near", (!!w && !lone) || view.near || view.close);
  $("all").hidden = !view.near && !view.close && (!w || lone);
  $("read").hidden = !w || view.near || s.status === "done";
  const say = w && (view.near || !lone) ? [w.name, w.content, noteOf(works, w, s, t, copy, clock, !!axis?.dates)].filter(Boolean).join(copy.sep || ", ") : "";
  if ($("say").textContent !== say) $("say").textContent = say;
}

// ---------- closer and back ----------
const narrow = () => stage.clientWidth < 700;
function focus(id, { snap = false, near = false } = {}) {
  const w = byId.get(id), side = !near && (lone || !w); // the words stand to the left of the whole street, and above it on a phone
  view.focus = w ? id : null; view.near = near && !!w && statusOf(w, now()).status !== "done"; view.close = false;
  if (street) { street.setOffset(side && !narrow() ? -0.13 : 0, side && narrow() ? -0.08 : 0); street.focus(view.focus, snap, view.near); }
  paint(); save();
}
const home = () => focus(lone ? works[0].id : null);
function zoom(by, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  if (!street) return;
  view.touched = true; street.setOffset(0, 0);
  if (!street.zoom(x, y, by)) { home(); return; }
  if (!view.close || view.near) { view.close = true; view.near = false; if (!lone) view.focus = null; paint(); }
}
$("in").addEventListener("click", () => zoom(0.6));
$("out").addEventListener("click", () => zoom(1 / 0.6));
$("all").addEventListener("click", () => { view.touched = true; home(); });
$("read").addEventListener("click", () => { view.touched = true; focus(view.focus, { near: true }); });
plan.addEventListener("click", (e) => {
  const b = e.target.closest(".who"); if (!b || lone) return;
  const id = b.closest(".row").dataset.id; view.touched = true;
  if (view.focus === id && !view.near) home(); else focus(id);
});

// ---------- the pointer on the model ----------
const canvas = $("c");
function listen() {
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hot = (id) => plan.querySelectorAll(".row").forEach((r) => r.classList.toggle("hot", r.dataset.id === id));
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { view.touched = true; down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointermove", (e) => { if (e.buttons) return; const id = street.boardAt(...spot(e)) || (lone || view.close ? null : street.at(...spot(e))); canvas.classList.toggle("hit", !!id); hot(id); });
  canvas.addEventListener("pointerleave", () => hot(null));
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    down = null;
    const board = street.boardAt(...spot(e));
    if (board) { focus(board, { near: !(view.near && view.focus === board) }); return; }
    if (lone || view.close || view.near) return;
    const id = street.at(...spot(e)); if (id !== view.focus) focus(id);
  });
  // Pinch: a trackpad (it arrives as a wheel with ctrl), Safari's own gesture, or two
  // fingers. The plain wheel is left alone, because a long timetable makes the page scroll.
  canvas.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.012), ...spot(e)); }, { passive: false });
  let scale = 1;
  canvas.addEventListener("gesturestart", (e) => { e.preventDefault(); scale = 1; });
  canvas.addEventListener("gesturechange", (e) => { e.preventDefault(); zoom(scale / e.scale, ...spot(e)); scale = e.scale; });
  let apart = 0;
  const between = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 2) { apart = between(e.touches); down = null; } }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length !== 2 || !apart) return;
    if (e.cancelable) e.preventDefault();
    const [a, b] = e.touches, d = between(e.touches), r = canvas.getBoundingClientRect();
    zoom(apart / d, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top); apart = d;
  }, { passive: false });
}

// ---------- start ----------
view.touched = !!kept.touched;
paint();
if (!root.classList.contains("no-webgl")) {
  try {
    street = startStreet({
      canvas, works, notice: copy.notice || "", still: query.has("still"), season: query.get("season"),
      small: Math.min(innerWidth, innerHeight) < 700, font: getComputedStyle(document.body).fontFamily,
    });
  } catch (e) { root.classList.add("off"); console.error(e); } // the words and the timetable stay
}
if (street) {
  // everything stands as it is now, except what was finished since the last refresh: that one is lit up in front of the visitor
  const t = now(), working = (w) => ["run", "late"].includes(statusOf(w, t).status);
  for (const w of works) { const s = statusOf(w, t), fresh = s.status === "done" && ["run", "late"].includes(kept.status?.[w.id]); street.set(w.id, fresh ? 5.25 : s.p, fresh ? "run" : s.status, true); }
  listen();
  const first = byId.has(kept.focus) ? kept.focus : lone ? works[0].id : narrow() && !view.touched ? works.find((w) => working(w) && w.model === "building")?.id : null;
  focus(first ?? null, { snap: true, near: !!kept.near && first === kept.focus });
  root.classList.add("live");
  new IntersectionObserver(([e]) => street.setRunning(e.isIntersecting)).observe(stage);
  // on a phone the camera walks from one working service to the next until the visitor picks one
  let turn = 0;
  setInterval(() => { if (view.touched || lone || !narrow()) return; const w = works.filter((q) => ["run", "late"].includes(statusOf(q, now()).status)); if (w.length) focus(w[++turn % w.length].id); }, 7000);
}
setInterval(paint, 5000);
addEventListener("resize", paint);
addEventListener("pagehide", save);
