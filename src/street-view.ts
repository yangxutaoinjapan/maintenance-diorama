// The words and the timetable of the street page. The Worker writes them into the
// HTML, so the page reads without scripts; the scene's script then keeps the same
// elements up to date with the same functions.
import { type Axis, type State, type Work, axisOf, busy, needsOf, segments, statusOf } from "./schedule.ts";
import type { StreetCopy } from "./street-copy.ts";

export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m));
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function span(ms: number, w: StreetCopy): string {
  const m = Math.max(1, Math.round(ms / 60e3)), h = Math.floor(m / 60), d = Math.floor(h / 24);
  const parts = d >= 2 ? [[w.day, d], [w.hour, h % 24]] : [[w.hour, h], [w.minute, m % 60]];
  return parts.filter(([, n]) => n).map(([s, n]) => fill(s as string, { n })).join(" ");
}

// Times in the operator's zone: "1:40", or "10/2 1:40" when the timetable runs over days.
export function clockOf(timeZone: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const parts = (t: number) => Object.fromEntries(f.formatToParts(new Date(t)).map((p) => [p.type, p.value]));
  return {
    hm: (t: number) => { const p = parts(t); return `${Number(p.hour)}:${p.minute}`; },
    date: (t: number) => { const p = parts(t); return `${p.month}/${p.day}`; },
    offset: (t: number) => { const p = parts(t); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(t / 1000) * 1000; },
  };
}
export type Clock = ReturnType<typeof clockOf>;
export const when = (t: number, c: Clock, dates: boolean) => (dates ? `${c.date(t)} ${c.hm(t)}` : c.hm(t));

// the short words at the end of a service's row
export function noteOf(works: Work[], w: Work, s: State, now: number, c: StreetCopy, clock: Clock, dates: boolean): string {
  if (s.status === "done") {
    const wait = needsOf(works, w, now);
    if (wait.length) return fill(c.waitsFor, { x: wait.map((q) => q.name).join(c.sep === "，" ? "、" : c.sep) });
    if (w.doneAt !== null && w.until !== null && w.doneAt < w.until - 60e3) return fill(c.early, { d: span(w.until - w.doneAt, c) });
    return w.state === "building" ? c.live : c.done;
  }
  if (s.status === "wait") return w.from !== null ? fill(c.starts, { t: when(w.from, clock, dates) }) : c.idle;
  if (s.status === "late") return fill(c.over, { d: span(-s.left!, c) });
  return s.left !== null ? fill(c.left, { d: span(s.left, c) }) : fill(c.step, { k: s.k + 1, n: s.n });
}

export function summaryOf(works: Work[], now: number, c: StreetCopy): string {
  const n = { wait: 0, run: 0, late: 0, done: 0 };
  for (const w of works) n[statusOf(w, now).status]++;
  return [[c.working, n.run + n.late], [c.finished, n.done], [c.waiting, n.wait]].filter(([, k]) => k).map(([s, k]) => fill(s as string, { n: k })).join(c.sep);
}

// as in the picture: the street first, then what is under it
export const inOrder = (works: Work[]) => [...works].sort((a, b) => Number(a.model !== "building") - Number(b.model !== "building"));

export interface Bar { from: number; to: number; fill: number; over?: boolean } // from and to in percent of the track, fill 0..1

// The bars of one row: a short one for each step, and a red one for what ran past the plan.
export function barsOf(w: Work, s: State, now: number, axis: Axis | null): Bar[] {
  const part = (i: number) => (s.status === "done" ? 1 : Math.max(0, Math.min(1, s.x - i)));
  if (!axis) return w.steps.map((_, i) => ({ from: (i / s.n) * 100, to: ((i + 1) / s.n) * 100, fill: s.status === "wait" ? 0 : part(i) })); // no service has times: the steps alone
  if (w.from === null) return [];
  const X = (t: number) => ((t - axis.from) / (axis.to - axis.from)) * 100, end = w.doneAt ?? Infinity, out: Bar[] = [];
  segments(w).forEach(([a, b], i) => { if (a < end) out.push({ from: X(a), to: X(Math.min(b, end)), fill: s.status === "wait" ? 0 : s.status === "late" && !w.step ? 1 : part(i) }); });
  const past = s.status === "late" ? now : w.doneAt ?? 0;
  if (past > w.until!) out.push({ from: X(w.until!), to: X(past), fill: 1, over: true });
  return out;
}

const pct = (n: number) => `${Math.round(n * 100) / 100}%`;
export const barStyle = (b: Bar) => `left:${pct(b.from)};width:calc(${pct(b.to - b.from)} - 2px);--f:${pct(b.fill * 100)}`;

export interface View { works: Work[]; now: number; copy: StreetCopy; timeZone: string }

// the whole timetable; the script draws it again only when the stretch of time changes
export function timetable({ works, now, copy, timeZone }: View): string {
  const clock = clockOf(timeZone), axis = axisOf(works, now, clock.offset(now)), dates = !!axis?.dates;
  const X = (t: number) => ((t - axis!.from) / (axis!.to - axis!.from)) * 100;
  let under = false;
  const rows = inOrder(works).map((w) => {
    const s = statusOf(w, now), gap = w.model !== "building" && !under && works.some((q) => q.model === "building");
    if (w.model !== "building") under = true;
    const bars = barsOf(w, s, now, axis).map((b) => `<i${b.over ? ' class="over"' : ""} style="${barStyle(b)}"></i>`).join("");
    const dot = axis && w.doneAt !== null ? `<s style="left:${pct(X(w.doneAt))}"></s>` : "";
    return `<li class="row ${s.status}${gap ? " gap" : ""}" data-id="${esc(w.id)}" style="--a:${esc(w.color)}"><button class="who" type="button" aria-pressed="false">${esc(w.name)}</button><div class="track" aria-hidden="true">${bars}${dot}</div><div class="st"><b>${busy(s) ? esc(s.name) : ""}</b><em>${esc(noteOf(works, w, s, now, copy, clock, dates))}</em></div></li>`;
  }).join("");
  const marks = axis ? axis.marks.map((t) => `<span style="left:${pct(X(t))}">${dates && axis.marks[1] - axis.marks[0] >= 864e5 ? clock.date(t) : when(t, clock, dates)}</span>`).join("") : "";
  const at = axis ? X(now) : -1;
  return `<div class="ruler"${axis ? "" : " hidden"} aria-hidden="true"><div class="axis">${marks}</div></div><div class="rows"><ol aria-label="${esc(copy.table)}">${rows}</ol><div class="cur" aria-hidden="true"><div class="now"${at < 0 || at > 100 ? " hidden" : ""} style="left:${pct(at)}"><span>${clock.hm(now)}</span></div></div></div>`;
}
