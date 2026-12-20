// The maintenance page's scene: a 40-floor office tower going up on a city
// block on a rainy night (scene/tower.js), built as the maintenance window
// runs. The tower tops out at the planned end; if the work runs over, the
// overtime finishes the block around it: forecourt, parks, facade lighting.
//
// Progress comes from the window on the page: <html data-from data-until>.
// Without a start time it counts from when this visitor first opened the
// page (kept for the session, so the 5-minute refresh doesn't reset it).
// Preview overrides: ?progress=0..2 (1 = topped out, 2 = everything done),
// ?season=spring|summer|autumn|winter, ?still=1.
import { startTower } from "./tower.js";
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

{ const d = query.get("dbg"); if (d) { const [ty, dist] = d.split(",").map(Number); window.__DBG = { ty, dist }; } }
const tower = startTower({
  canvas,
  notice: NOTICE,
  small,
  still: query.has("still"),
  season,
});
const current = () => (isNaN(forced) ? progressAt(Date.now()) : Math.max(0, Math.min(2, forced)));
tower.snapProgress(current());
if (isNaN(forced)) setInterval(() => tower.setProgress(current()), 5000);
