// The page of the square: every service in config.works is a building round it,
// the network is the tunnel under the road in front, databases and compute are
// machine halls below. scene/street/scene.js draws it; this module runs the page
// around it. A building and its icon are the same choice.
//
// Nothing here can be dragged through time: the page shows what is happening now,
// from the services' own times and steps (src/schedule.ts), the operator's
// announcements and the checks. At the platform's own address it asks for news
// once a minute; as a maintenance page it reloads itself (src/street.html).
//
// Preview overrides: ?progress=0..1.2 (where in the whole of the planned time "now"
// is), ?season=spring|summer|autumn|winter, ?still=1.
import { startStreet } from "./street/scene.js";
import { busy, statusOf, stretch } from "../src/schedule.ts";
import { clockOf, headFor, headOf, noteOf, notices, ringOf, textFor } from "../src/street-view.ts";
import "./overlay.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement, stage = $("stage"), dock = $("dock"), canvas = $("c");
const DATA = window.MAINTENANCE || {}, { copy, timeZone } = DATA;
let { works = [] } = DATA;
const query = new URLSearchParams(location.search), clock = clockOf(timeZone), still = query.has("still"), calmer = matchMedia("(prefers-reduced-motion: reduce)").matches;
const byId = (id) => works.find((w) => w.id === id), items = [...dock.children], iconOf = (id) => items.find((l) => l.dataset.id === id);

// ---------- time ----------
const planned = stretch(works), forced = parseFloat(query.get("progress") ?? "");
const now = () => (isNaN(forced) || !planned ? Date.now() : planned[0] + forced * (planned[1] - planned[0]));

// Kept for the session, so that a reload carries on where the visitor was, and a
// service that was finished in between still gets its moment.
const KEY = "maintenance-street";
let kept = {};
try { kept = JSON.parse(sessionStorage.getItem(KEY) || "{}") || {}; } catch { kept = {}; }
const view = { focus: null, over: null, near: false, close: false }; // near: at the notice board; close: zoomed in by hand
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ focus: view.focus, near: view.near, status: Object.fromEntries(works.map((w) => [w.id, statusOf(w, now()).status])) })); } catch {} };

// ---------- the words and the icons ----------
let street = null, listed = "", beatAt = 0;
const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
const forScene = (s) => (s.status === "ok" ? "done" : s.status);
function paint(snap = false) {
  const t = now(), f = byId(view.focus), s = f && statusOf(f, t), all = { ...DATA, works, now: t }, [title, sub] = headOf(all);
  if (view.near && (s.status === "done" || s.status === "ok")) { view.near = false; focus(view.focus); return; } // its board has been taken away
  street?.setCalm(works.every((w) => w.state !== "building" && !busy(statusOf(w, t))));
  for (const w of works) {
    const q = statusOf(w, t), li = iconOf(w.id), b = li?.firstElementChild;
    street?.set(w.id, q.p, forScene(q), snap, textFor(w, q, copy), headFor(q, copy));
    if (!li) continue;
    li.className = [li.classList.contains("gap") && "gap", q.status, view.focus === w.id ? "sel" : !view.focus && li.classList.contains("on") && "on"].filter(Boolean).join(" ");
    li.querySelector(".v").setAttribute("stroke-dasharray", `${ringOf(q)} 200`);
    b.setAttribute("aria-label", w.name + copy.sep + noteOf(works, w, q, t, copy, clock));
    b.setAttribute("aria-pressed", String(view.focus === w.id));
  }
  const note = f && noteOf(works, f, s, t, copy, clock), stepped = !!f && busy(s);
  put($("title"), f ? f.name : title);
  put($("sum"), f ? (s.status === "ok" ? note : textFor(f, s, copy)) : sub);
  $("steps").hidden = !stepped; $("foot").classList.toggle("late", s?.status === "late");
  if (stepped) {
    const box = $("steps"); if (box.childElementCount !== s.n + 1) box.replaceChildren(...f.steps.map(() => document.createElement("i")), document.createElement("span"));
    [...box.children].forEach((e, i) => { if (i < s.n) e.style.setProperty("--f", `${Math.round((s.status === "late" ? 1 : Math.max(0, Math.min(1, s.x - i))) * 100)}%`); else put(e, s.name + copy.sep + note); });
  }
  $("links").hidden = !f && !view.close; $("read").hidden = !f || view.near || s.status === "done" || s.status === "ok";
  // the line under the icons: the service whose icon is up, or a few words about the chosen one
  const on = f || byId(items.find((l) => l.classList.contains("on"))?.dataset.id), q = on && statusOf(on, t), name = document.createElement("b"), rest = document.createElement("em");
  if (on) { name.textContent = f ? "" : on.name; rest.textContent = f && s.status === "ok" ? "" : (busy(q) && (!f || narrow()) ? q.name + copy.sep : "") + noteOf(works, on, q, t, copy, clock); if (q.status === "late" || q.status === "down") rest.className = "bad"; }
  $("say").replaceChildren(...(on ? (f ? [rest] : [name, rest]) : [])); $("say").style.visibility = stepped && !narrow() ? "hidden" : "";
  put($("said"), f ? [f.name, textFor(f, s, copy), note].filter(Boolean).join(copy.sep) : "");
  if ($("sheet").classList.contains("open") || !listed) { const html = notices(all); if (html !== listed) $("list").innerHTML = listed = html; }
}
// one icon after another, the ones with news first; the building answers
function beat() {
  if (view.focus || view.close || view.over || document.hidden) return;
  const news = items.filter((l) => /run|late|down|wait/.test(l.className)), pool = news.length ? news : items;
  items.forEach((l) => l.classList.remove("on"));
  const l = pool[beatAt++ % pool.length]; if (!l) return;
  void l.offsetWidth; l.classList.add("on"); street?.hint(l.dataset.id); paint();
}
// a building under the pointer and its icon answer together
function over(id) {
  if (id === view.over) return;
  view.over = id;
  if (view.focus || view.close) return;
  items.forEach((l) => l.classList.toggle("on", l.dataset.id === id));
  street?.hover(id); paint();
}
const sheet = (open) => { $("sheet").classList.toggle("open", open); $("more").setAttribute("aria-expanded", String(open)); if (open) paint(); $(open ? "shut" : "more").focus({ preventScroll: true }); };

// ---------- closer and back ----------
const narrow = () => stage.clientWidth < 700;
function focus(id, { snap = false, near = false } = {}) {
  const w = byId(id), s = w && statusOf(w, now()).status;
  view.focus = w ? id : null; view.near = near && !!w && s !== "done" && s !== "ok"; view.close = false; view.over = null;
  if (street) { street.hover(null); street.setOffset(...(view.near ? [0, 0.04] : narrow() ? [0, 0.13] : w ? [-0.12, 0.05] : [-0.1, 0.055])); street.focus(view.focus, snap, view.near); }
  items.forEach((l) => l.classList.remove("on"));
  paint(); save();
}
function zoom(by, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  if (!street) return;
  street.setOffset(0, 0);
  if (!street.zoom(x, y, by)) { focus(null); return; }
  if (!view.close) { view.close = true; view.near = false; view.focus = null; paint(); }
}
$("in").addEventListener("click", () => zoom(0.6));
$("out").addEventListener("click", () => zoom(1 / 0.6));
$("all").addEventListener("click", () => focus(null));
$("read").addEventListener("click", () => focus(view.focus, { near: true }));
$("more").addEventListener("click", () => sheet(!$("sheet").classList.contains("open")));
$("shut").addEventListener("click", () => sheet(false));
addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if ($("sheet").classList.contains("open")) sheet(false); else if (view.focus || view.close) focus(null); });
const idUnder = (e) => e.target.closest("li")?.dataset.id || null;
dock.addEventListener("click", (e) => { const id = idUnder(e); if (id) focus(view.focus === id && !view.near ? null : id); });
dock.addEventListener("pointerover", (e) => { if (e.pointerType !== "touch") over(idUnder(e)); });
dock.addEventListener("pointerleave", () => over(null));

// ---------- the pointer on the model ----------
function listen() {
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointermove", (e) => {
    if (e.buttons || e.pointerType === "touch") return;
    const id = street.boardAt(...spot(e)) || (view.close || view.near ? null : street.at(...spot(e)));
    canvas.classList.toggle("hit", !!id); over(id);
  });
  canvas.addEventListener("pointerleave", () => over(null));
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    down = null;
    const board = street.boardAt(...spot(e));
    if (board) { focus(board, { near: !(view.near && view.focus === board) }); return; }
    if (view.close || view.near) return;
    const id = street.at(...spot(e)); if (id !== view.focus) focus(id);
  });
  // Pinch: a trackpad (it arrives as a wheel with ctrl), Safari's own gesture, or two
  // fingers. The plain wheel is left alone.
  canvas.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.012), ...spot(e)); }, { passive: false });
  let scale = 1, apart = 0;
  canvas.addEventListener("gesturestart", (e) => { e.preventDefault(); scale = 1; });
  canvas.addEventListener("gesturechange", (e) => { e.preventDefault(); zoom(scale / e.scale, ...spot(e)); scale = e.scale; });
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
paint();
if (!root.classList.contains("no-webgl")) {
  try {
    street = startStreet({
      canvas, still, season: query.get("season"), notice: copy.notice || "",
      works: works.map((w) => ({ ...w, content: textFor(w, statusOf(w, now()), copy) })),
      small: Math.min(innerWidth, innerHeight) < 700, font: getComputedStyle(document.body).fontFamily,
    });
  } catch (e) { root.classList.add("off"); console.error(e); } // the words, the icons and the notices stay
}
if (street) {
  paint(true);
  // everything stands as it is now, except what was finished since the last visit: that one is lit up in front of the visitor
  for (const w of works) { const s = statusOf(w, now()); if (s.status === "done" && ["run", "late"].includes(kept.status?.[w.id])) street.set(w.id, 5.25, "run", true); }
  listen();
  const first = byId(kept.focus) ? kept.focus : null;
  focus(first, { snap: true, near: !!kept.near });
  root.classList.add("live");
  let seen = true;
  const run = () => street.setRunning(seen && !document.hidden);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(stage);
  document.addEventListener("visibilitychange", run);
}
if (!still) { beat(); if (!calmer) setInterval(beat, 2600); }
setInterval(paint, 5000);
addEventListener("resize", () => paint());
addEventListener("pagehide", save);

// ---------- news ----------
if (DATA.live) {
  let asked = Date.now();
  const ask = async () => {
    if (document.hidden) return;
    asked = Date.now();
    try {
      const r = await fetch(`${DATA.live}?lang=${encodeURIComponent(DATA.lang)}`, { cache: "no-store" });
      if (!r.ok) return;
      const news = await r.json();
      // a deploy may have changed the services themselves: then the square is another one
      const shape = (list) => JSON.stringify(list.map((w) => [w.id, w.model, w.look, w.color, w.links, w.uses, w.name, w.state]));
      if (shape(news.works) !== shape(works)) { location.reload(); return; }
      Object.assign(DATA, news); works = news.works; paint(); save();
    } catch {} // no connection: the page keeps what it knows
  };
  setInterval(ask, 60e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - asked > 60e3) ask(); });
}
