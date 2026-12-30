// The page of the square: every service in config.works is a building round it,
// the network is the tunnel under the road in front, databases and compute are
// machine halls below. scene/street/scene.js draws it; this module runs the page
// around it. A building and its entry in the tray are the same choice: the camera
// goes there and the notice board at its door opens up to be read.
//
// Nothing here can be dragged through time: the page shows what is happening now,
// from the services' own times and steps (src/schedule.ts), the operator's
// announcements and the checks. At the platform's own address it asks for news
// once a minute; as a maintenance page it reloads itself (src/street.html).
//
// ?from=<id>: a service has sent its visitor here. The page goes straight to that
// building, and once the service is available again it takes the visitor back, to
// the address in the config and never to one from the link.
//
// Preview overrides: ?progress=0..1.2 (where in the whole of the planned time "now"
// is), ?season=spring|summer|autumn|winter, ?still=1.
import { startStreet } from "./street/scene.js";
import { statusOf, stretch } from "../src/schedule.ts";
import { boardOf, clockOf, dockItem, headFor, headHtml, headOf, kindOf, noteOf, notices, rollItem, textFor, wordOf } from "../src/street-view.ts";
import "./overlay.js";
import { startRail } from "./rail.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement, stage = $("stage"), dock = $("dock"), canvas = $("c"), box = $("board");
const DATA = window.MAINTENANCE || {}, { copy, timeZone } = DATA;
let { works = [] } = DATA;
const query = new URLSearchParams(location.search), still = query.has("still"), calmer = matchMedia("(prefers-reduced-motion: reduce)").matches;
const byId = (id) => works.find((w) => w.id === id), items = [...dock.children], guest = DATA.live && byId(query.get("from")) ? query.get("from") : null;

// ---------- time ----------
const planned = stretch(works), forced = parseFloat(query.get("progress") ?? "");
const now = () => (isNaN(forced) || !planned ? Date.now() : planned[0] + forced * (planned[1] - planned[0]));
const all = () => ({ ...DATA, works, now: now() });

// Kept for the session, so that a reload carries on where the visitor was, and a
// service that was finished in between still gets its moment.
const KEY = "maintenance-street", BACK = "maintenance-back";
const read = (key) => { try { return JSON.parse(sessionStorage.getItem(key) || "{}") || {}; } catch { return {}; } };
const write = (key, value) => { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {} };
const kept = read(KEY);
const view = { focus: null, over: null, close: false }; // close: zoomed in by hand
const save = () => write(KEY, { focus: view.focus, status: Object.fromEntries(works.map((w) => [w.id, statusOf(w, now()).status])) });

// ---------- the words ----------
let street = null, listed = "", said = "", beatAt = 0, rolled = null, later = 0;
const html = (e, s, was) => { if (s !== was) e.innerHTML = s; return s; };
const forScene = (s) => (s.status === "ok" ? "done" : s.status);
// planned work changes nothing yet: at the page's own address the building stands as it always does, with a notice at its door
const stageOf = (w, s) => (DATA.live && s.status === "wait" && w.state !== "building" ? 6 : s.p);
const entries = new Map(); // what each entry of the tray says now
function paint(snap = false) {
  const v = all(), t = v.now;
  said = html($("say"), headHtml(headOf(v)), said);
  street?.setFair(works.some((w) => ["run", "down"].includes(kindOf(statusOf(w, t)))) ? 0 : 1);
  for (const w of works) { const s = statusOf(w, t); street?.set(w.id, stageOf(w, s), forScene(s), snap, textFor(w, s, copy), headFor(s, copy)); }
  for (const li of items) {
    const w = byId(li.dataset.id); if (!w) continue;
    entries.set(w.id, html(li, dockItem(v, w), entries.get(w.id)));
    li.firstElementChild.setAttribute("aria-pressed", String(view.focus === w.id));
  }
  const row = $("roll").querySelector(".in"), w = row && byId(row.dataset.id);
  if (w) row.said = html(row, rollItem(v, w), row.said);
  if (!box.hidden) fillBoard();
  if ($("sheet").classList.contains("open") || !listed) listed = html($("list"), notices(v), listed);
  goBack();
}
// the logo, the name, the state and the time move together: the old ones leave upwards, the new ones come from below
function roll(id) {
  if (id === rolled) return;
  rolled = id;
  const at = $("roll"), w = byId(id);
  at.querySelectorAll(".gone").forEach((e) => e.remove());
  for (const e of [...at.children]) { if (calmer || !w) { e.remove(); continue; } e.className = "gone"; e.addEventListener("animationend", (a) => { if (a.target === e) e.remove(); }); }
  if (!w) return;
  const row = document.createElement("div");
  row.className = "in"; row.dataset.id = id; row.innerHTML = row.said = rollItem(all(), w);
  at.append(row);
}
function light(id) {
  for (const li of items) { const on = li.dataset.id === id; if (on && !li.classList.contains("on")) void li.offsetWidth; li.classList.toggle("on", on); }
  if (id) roll(id);
}
// one service after another, those with news first; when there are several of them, only those
const RANK = ["down", "run", "wait", "ok"];
function beat() {
  if (view.focus || view.close || view.over || document.hidden) return;
  const t = now(), rank = (li) => RANK.indexOf(kindOf(statusOf(byId(li.dataset.id), t))), news = items.filter((li) => rank(li) < 3).sort((a, b) => rank(a) - rank(b));
  const pool = news.length > 1 ? news : [...news, ...items.filter((li) => !news.includes(li))], id = pool[beatAt++ % pool.length]?.dataset.id;
  if (!id) return;
  light(null); light(id); street?.hint(id);
}
// a building under the pointer and its entry answer together
function over(id) {
  if (id === view.over) return;
  view.over = id;
  if (view.focus || view.close) return;
  if (id) light(id);
  street?.hover(id);
}
const narrow = () => stage.clientWidth < 700;
function fold(open) { $("tray").classList.toggle("open", open); stage.classList.toggle("listed", open); $("every").setAttribute("aria-expanded", String(open)); $("every").firstElementChild.textContent = open ? copy.close : copy.every; }
const sheet = (open) => { $("sheet").classList.toggle("open", open); $("more").setAttribute("aria-expanded", String(open)); if (open) paint(); $(open ? "shut" : "more").focus({ preventScroll: true }); };

// ---------- the notice board: it grows out of the one in the model ----------
let board = "";
function fillBoard() {
  const w = byId(view.focus); if (!w) return;
  const at = box.contains(document.activeElement) && document.activeElement.className; // an update must not take the focus away
  const next = boardOf(all(), w, w.id === guest);
  if (next === board) return;
  board = html(box, next, board);
  if (at) box.getElementsByClassName(at)[0]?.focus({ preventScroll: true });
  box.setAttribute("aria-label", box.querySelector("h2").textContent);
}
function shutBoard() { clearTimeout(later); box.hidden = true; box.replaceChildren(); board = ""; }
function openBoard(id, quick, byKey) {
  if (view.focus !== id) return;
  box.hidden = false; fillBoard();
  const paper = box.querySelector(".paper"), from = street?.boardRect(id);
  if (!quick && !calmer && box.animate) {
    const c = stage.getBoundingClientRect(), o = box.getBoundingClientRect(), b = paper.getBoundingClientRect(), mx = b.left + b.width / 2, my = b.top + b.height / 2;
    box.style.transformOrigin = `${mx - o.left}px ${my - o.top}px`;
    const start = from && b.width ? `translate(${from.x + from.w / 2 - (mx - c.left)}px,${from.y + from.h / 2 - (my - c.top)}px) scale(${Math.max(0.08, Math.min(1, from.w / b.width))})` : "translateY(40px)";
    box.animate([{ transform: start, opacity: 0.3 }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }], { duration: 620, easing: "cubic-bezier(.2,.85,.25,1)" });
  }
  if (byKey) box.querySelector(".x").focus({ preventScroll: true });
}

// ---------- closer and back ----------
const offset = () => (narrow() ? [0, view.focus ? 0.17 : -0.085] : view.focus ? [-0.2, 0.03] : [-0.135, 0.03]);
function focus(id, { snap = false, wait = 700, byKey = false } = {}) {
  const w = byId(id), had = view.focus;
  if (had && !w && homeward > 0) giveUp(); // closing the board while it counts down means: stay
  view.focus = w ? id : null; view.close = false; view.over = null;
  shutBoard(); fold(false);
  if (street) { street.hover(null); street.setOffset(...offset()); street.focus(view.focus, snap || calmer); }
  stage.classList.toggle("near", !!w);
  light(null); paint(); save();
  if (w) {
    const quick = snap || !street || calmer, s = statusOf(w, now()); // first the way there, then the board
    if (quick) openBoard(id, snap, byKey); else later = setTimeout(openBoard, wait, id, false, byKey);
    $("said").textContent = [w.name, wordOf(w, s, copy), noteOf(works, w, s, now(), copy, clockOf(timeZone))].filter((x, i, l) => x && l.indexOf(x) === i).join(copy.sep);
  } else {
    $("said").textContent = ""; beat();
    if (byKey) $("every").focus({ preventScroll: true });
  }
}
function zoom(by, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  if (!street) return;
  street.setOffset(0, 0);
  if (!street.zoom(x, y, by)) { focus(null); return; }
  if (!view.close) { view.close = true; shutBoard(); }
}

// ---------- a visitor sent here by a service goes back to it ----------
// Only after this page has seen the service away and then back, and not twice within a
// few minutes: a service that still sends its visitors here must not play ball with them.
let away = false, homeward = 0;
function giveUp() { clearTimeout(homeward); homeward = -1; }
function goBack() {
  const w = guest && byId(guest); if (!w || homeward) return;
  const k = kindOf(statusOf(w, now()));
  if (k === "run" || k === "down") { away = true; return; }
  if (!away || k !== "ok" || !w.url || Date.now() - (read(BACK)[guest] || 0) < 5 * 60e3) return;
  homeward = setTimeout(() => { write(BACK, { ...read(BACK), [guest]: Date.now() }); location.assign(w.url); }, 6000);
  if (view.focus !== guest) focus(guest);
}

$("in").addEventListener("click", () => zoom(0.6));
$("out").addEventListener("click", () => zoom(1 / 0.6));
$("every").addEventListener("click", () => fold(!$("tray").classList.contains("open")));
$("more").addEventListener("click", () => sheet(!$("sheet").classList.contains("open")));
$("shut").addEventListener("click", () => sheet(false));
box.addEventListener("click", (e) => { if (e.target.closest("[data-act=all]")) focus(null, { byKey: e.detail === 0 }); });
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if ($("sheet").classList.contains("open")) sheet(false);
  else if ($("tray").classList.contains("open")) fold(false);
  else if (view.focus || view.close) focus(null, { byKey: true });
});
const idUnder = (e) => e.target.closest("li")?.dataset.id || null;
dock.addEventListener("click", (e) => { const id = idUnder(e); if (id) focus(id, { byKey: e.detail === 0 }); });
dock.addEventListener("pointerover", (e) => { if (e.pointerType !== "touch") over(idUnder(e)); });
dock.addEventListener("pointerleave", () => over(null));
$("roll").addEventListener("click", () => { const id = $("roll").querySelector(".in")?.dataset.id; if (id) focus(id); });

// ---------- the pointer on the model ----------
function listen() {
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointermove", (e) => {
    if (e.buttons || e.pointerType === "touch") return;
    const id = street.boardAt(...spot(e)) || (view.close ? null : street.at(...spot(e)));
    canvas.classList.toggle("hit", !!id); over(id);
  });
  canvas.addEventListener("pointerleave", () => over(null));
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    down = null;
    if ($("tray").classList.contains("open")) { fold(false); return; }
    const id = street.boardAt(...spot(e)) || (view.close ? view.focus : street.at(...spot(e)));
    if (id !== view.focus || (view.close && id)) focus(id);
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
const face = () => getComputedStyle(document.body).fontFamily;
startRail(DATA.services || [], calmer);
if (guest) for (const a of document.querySelectorAll(".langs a")) a.href += `&from=${encodeURIComponent(guest)}`;
paint();
if (!root.classList.contains("no-webgl")) {
  try {
    street = startStreet({
      canvas, still, season: query.get("season"), notice: copy.notice || "",
      works: works.map((w) => ({ ...w, content: textFor(w, statusOf(w, now()), copy) })),
      small: Math.min(innerWidth, innerHeight) < 700, font: face(),
    });
    // the typeface arrives in parts, each when a text first needs it: the boards in the model are then painted again
    document.fonts?.addEventListener("loadingdone", () => street?.setFont(face()));
  } catch (e) { root.classList.add("off"); console.error(e); } // the words, the tray and the notices stay
}
if (street) {
  paint(true);
  // everything stands as it is now, except what was finished since the last visit: that one is lit up in front of the visitor
  for (const w of works) { const s = statusOf(w, now()); if (s.status === "done" && ["run", "late"].includes(kept.status?.[w.id])) street.set(w.id, 5.25, "run", true); }
  listen();
  root.classList.add("live");
  let seen = true;
  const run = () => street.setRunning(seen && !document.hidden);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(stage);
  document.addEventListener("visibilitychange", run);
}
if (guest && !kept.focus) { focus(null, { snap: true }); later = setTimeout(focus, street && !still && !calmer ? 700 : 0, guest, { snap: still, wait: 1150 }); } // the whole square first, then the way to the one that matters
else focus(byId(kept.focus) ? kept.focus : null, { snap: true });
if (!still && !calmer) setInterval(beat, 2800);
setInterval(paint, 5000);
addEventListener("resize", () => street?.setOffset(...(view.close ? [0, 0] : offset())));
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
      const shape = (list) => JSON.stringify(list.map((w) => [w.id, w.model, w.look, w.color, w.links, w.uses, w.name, w.state, w.logo]));
      if (shape(news.works) !== shape(works)) { location.reload(); return; }
      Object.assign(DATA, news); works = news.works; paint(); save();
    } catch {} // no connection: the page keeps what it knows
  };
  setInterval(ask, 60e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - asked > 60e3) ask(); });
}
