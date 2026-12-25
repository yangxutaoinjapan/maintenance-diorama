// The words of the square: its headline, the row of icons and the list of notices.
// The Worker writes them into the HTML, so the page reads without scripts; the
// scene's script then keeps the same elements up to date with the same functions.
import { type State, type Work, busy, needsOf, statusOf } from "./schedule.ts";
import type { StreetCopy } from "./street-copy.ts";

export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m));
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function span(ms: number, w: StreetCopy): string {
  const m = Math.max(1, Math.round(ms / 60e3)), h = Math.floor(m / 60), d = Math.floor(h / 24);
  const parts = d >= 2 ? [[w.day, d], [w.hour, h % 24]] : [[w.hour, h], [w.minute, m % 60]];
  return parts.filter(([, n]) => n).map(([s, n]) => fill(s as string, { n })).join(" ");
}

// Times in the operator's zone: "1:40", or "10/2 1:40" when it is not close to now.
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
export const when = (t: number, c: Clock, now: number) => (Math.abs(t - now) > 12 * 3600e3 ? `${c.date(t)} ${c.hm(t)}` : c.hm(t));

// the short words about one service
export function noteOf(works: Work[], w: Work, s: State, now: number, c: StreetCopy, clock: Clock): string {
  if (s.status === "ok") return w.checked ? c.ok : c.quiet;
  if (s.status === "down") return fill(c.down, { d: span(now - w.down!, c) });
  if (s.status === "done") {
    const wait = needsOf(works, w, now);
    if (wait.length) return fill(c.waitsFor, { x: wait.map((q) => q.name).join(c.sep === "，" ? "、" : c.sep) });
    if (w.doneAt !== null && w.until !== null && w.doneAt < w.until - 60e3) return fill(c.early, { d: span(w.until - w.doneAt, c) });
    return w.state === "building" ? c.live : c.done;
  }
  if (s.status === "wait") return w.from !== null ? fill(c.starts, { t: when(w.from, clock, now) }) : c.idle;
  if (s.status === "late") return fill(c.over, { d: span(-s.left!, c) });
  return s.left !== null ? fill(c.left, { d: span(s.left, c) }) : fill(c.step, { k: s.k + 1, n: s.n });
}

// what its notice board says, and under which heading
export const textFor = (w: Work, s: State, c: StreetCopy) => (s.status === "down" ? w.fault || c.downText : w.content);
export const headFor = (s: State, c: StreetCopy) => (s.status === "down" ? c.fault : c.notice);

export function summaryOf(works: Work[], now: number, c: StreetCopy): string {
  const n = { wait: 0, run: 0, late: 0, done: 0, ok: 0, down: 0 };
  for (const w of works) n[statusOf(w, now).status]++;
  return [[c.working, n.run + n.late], [c.finished, n.done], [c.waiting, n.wait]].filter(([, k]) => k).map(([s, k]) => fill(s as string, { n: k })).join(c.sep);
}

// buildings first, then what is under the street
export const inOrder = (works: Work[]) => [...works].sort((a, b) => Number(a.model !== "building") - Number(b.model !== "building"));

// something that is over: a finished announcement, or an outage the checks saw
export interface Past { work: string; text: string; from: number; until: number }

export interface View {
  works: Work[];
  now: number;
  copy: StreetCopy;
  timeZone: string;
  headline?: string; // the operator's own words while maintenance is on; without them the headline says how the platform is
  unknown?: boolean; // the store could not be read
  past?: Past[];
  next?: Past[]; // announced for a service that already has something else on its board
}

// sentences one after another, each with its full stop
const two = (c: StreetCopy, ...list: string[]) => {
  const cjk = /[，、]/.test(c.sep), stop = (s: string) => (/[.。!！?？…]$/.test(s) ? s : s + (cjk ? "。" : "."));
  return list.filter(Boolean).map(stop).join(cjk ? "" : " ");
};

// the headline and the line under it
export function headOf({ works, now, copy: c, timeZone, headline, unknown }: View): [string, string] {
  const clock = clockOf(timeZone), all = works.map((w) => ({ w, s: statusOf(w, now) })), summary = summaryOf(works, now, c);
  const down = all.filter((x) => x.s.status === "down"), work = all.filter((x) => busy(x.s)), soon = all.filter((x) => x.s.status === "wait" && x.w.from !== null).sort((a, b) => a.w.from! - b.w.from!);
  if (down.length) {
    const rest = all.length - down.length - work.length;
    return [down.length === 1 ? fill(c.downTitle, { x: down[0].w.name }) : fill(c.downMany, { n: down.length }), two(c, down.length === 1 ? textFor(down[0].w, down[0].s, c) : down.map((x) => x.w.name).join(c.sep), rest ? fill(c.downRest, { n: rest }) : "")];
  }
  if (headline) return [headline, summary];
  if (unknown) return [c.unknownTitle, c.unknownText];
  if (works.every((w) => w.state === "building")) return [c.buildTitle, summary];
  if (work.length) {
    const ends = [...work, ...soon].map((x) => x.w.until), end = ends.every((e) => e !== null && e > now) ? Math.max(...(ends as number[])) : 0;
    const only = work.length === 1 && !soon.length ? work[0].w.content : "";
    return [c.workTitle, two(c, only || summary, end ? fill(c.workText, { t: when(end, clock, now) }) : "")];
  }
  if (soon.length) return [fill(c.soonTitle, { t: when(soon[0].w.from!, clock, now) }), two(c, soon.map((x) => x.w.name).join(c.sep), c.soonText)];
  return [c.calmTitle, c.calmText];
}

// how much of its ring is filled, 0 to 100
export const ringOf = (s: State) => (s.status === "down" ? 100 : busy(s) ? Math.max(3, Math.round((s.status === "late" ? 1 : s.x / s.n) * 100)) : 0);

// the row of icons; the script changes classes and words, never the elements
export function dock({ works, now, copy, timeZone }: View): string {
  const clock = clockOf(timeZone);
  let under = false;
  const items = inOrder(works).map((w) => {
    const s = statusOf(w, now), gap = w.model !== "building" && !under && works.some((q) => q.model === "building");
    if (w.model !== "building") under = true;
    const g = w.icon ?? { svg: '<circle cx="12" cy="12" r="6"/>', fill: false };
    return `<li class="${gap ? "gap " : ""}${s.status}" data-id="${esc(w.id)}" style="--a:${esc(w.color)}"><button type="button" aria-pressed="false" aria-label="${esc(`${w.name}${copy.sep}${noteOf(works, w, s, now, copy, clock)}`)}"><svg class="ring" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="20"/><circle class="v" cx="21" cy="21" r="20" pathLength="100" stroke-dasharray="${ringOf(s)} 200"/></svg><svg class="g${g.fill ? " solid" : ""}" viewBox="0 0 24 24" aria-hidden="true">${g.svg}</svg></button></li>`;
  });
  return `<ul class="dock" id="dock" aria-label="${esc(copy.table)}">${items.join("")}</ul>`;
}

// every notice there is: what is going on or planned, then what is over
export function notices({ works, now, copy: c, timeZone, past = [], next = [] }: View): string {
  const clock = clockOf(timeZone), at = (t: number) => when(t, clock, now), row = (name: string, note: string, status: string, text: string, time: string) =>
    `<li><div><b>${esc(name)}</b><em class="t-${status}">${esc(note)}</em></div><div><p>${esc(text)}</p><time>${esc(time)}</time></div></li>`;
  const open = inOrder(works).map((w) => ({ w, s: statusOf(w, now) })).filter(({ s }) => s.status !== "ok")
    .map(({ w, s }) => row(w.name, noteOf(works, w, s, now, c, clock), s.status, textFor(w, s, c), s.status === "down" ? at(w.down!) : w.from !== null ? `${at(w.from)} – ${at(w.until!)}` : ""));
  const name = (p: Past) => works.find((w) => w.id === p.work)?.name ?? "";
  open.push(...next.filter(name).map((p) => row(name(p), fill(c.starts, { t: at(p.from) }), "wait", p.text, `${at(p.from)} – ${at(p.until)}`)));
  const over = past.filter(name).map((p) => row(name(p), c.done, "done", p.text || fill(c.outage, { d: span(p.until - p.from, c) }), at(p.from)));
  return `${open.length ? `<ul>${open.join("")}</ul>` : `<p class="none">${esc(c.none)}</p>`}${over.length ? `<h2>${esc(c.past)}</h2><ul>${over.join("")}</ul>` : ""}`;
}
