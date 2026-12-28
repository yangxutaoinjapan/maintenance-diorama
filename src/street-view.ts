// The words of the square: its headline, the tray of services, the notice board that
// opens over the scene, and the list of notices. The Worker writes headline, tray and
// list into the HTML, so the page reads without scripts; the scene's script then keeps
// the same elements up to date with the same functions. One rule holds for all of it:
// a word or a mark is worked out from what is going on now, never a fixed line.
import { type State, type Work, busy, needsOf, statusOf } from "./schedule.ts";
import type { StreetCopy } from "./street-copy.ts";

// A name in letters keeps its spaces inside a Japanese or Chinese sentence, one in kana or characters stands without them.
const wide = (c: string | undefined) => !c || /[\u3040-\u30ff\u3400-\u9fff\u3001-\u3015]/.test(c);
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/( ?)\{(\w+)\}( ?)/g, (m, a, k, b, at: number) => {
  if (vars[k] === undefined) return m;
  const v = String(vars[k]);
  return (a && !(wide(s[at - 1]) && wide(v[0])) ? a : "") + v + (b && !(wide(v.at(-1)) && wide(s[at + m.length])) ? b : "");
});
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
export const headFor = (s: State, c: StreetCopy) => (s.status === "down" ? c.fault : s.status === "wait" ? c.headSoon : c.notice);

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
  headline?: string; // set while maintenance is on for the platform as a whole; said when no single service has more to say
  unknown?: boolean; // the store could not be read
  past?: Past[];
  next?: Past[]; // announced for a service that already has something else on its board
}

// ---------- one mark for each kind of state ----------
// Another shape each time, not only another colour, and the same shapes as the signs in the model.
export type Kind = "ok" | "wait" | "run" | "down";
export const kindOf = (s: State): Kind => (s.status === "down" ? "down" : busy(s) ? "run" : s.status === "wait" ? "wait" : "ok");
const triangle = (face: string, sign: string) => `<path d="M20 3 38 35H2Z" fill="${face}" stroke="${face}" stroke-width="3" stroke-linejoin="round"/><path d="M20 14v10.5" stroke="${sign}" stroke-width="4.4" stroke-linecap="round"/><circle cx="20" cy="30.4" r="2.5" fill="${sign}"/>`;
const MARKS = {
  ok: '<circle cx="20" cy="20" r="18" fill="#63e2b4"/><path d="m11.5 20.6 6 6 11-12.6" fill="none" stroke="#06281c" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>',
  run: '<path d="M20 1 39 20 20 39 1 20Z" fill="#ffc21a" stroke="#17181c" stroke-width="1.6" stroke-linejoin="round"/><circle cx="21.4" cy="10.8" r="2.9" fill="#17181c"/><path d="m20 15.4-3.4 7.4-2.8 6.6M16.8 22.6l4 6.8M19.8 16.6l5 3.6M17.6 18.2l10.4 8.6" fill="none" stroke="#17181c" stroke-width="2.7" stroke-linecap="round"/><ellipse cx="29" cy="28" rx="3.2" ry="2" fill="#17181c"/>',
  wait: '<circle cx="20" cy="20" r="17" fill="#1d2a52" stroke="#a9bdfb" stroke-width="3.4"/><path d="M20 10.5V20l6.6 4.4" fill="none" stroke="#a9bdfb" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>',
  down: triangle("#ff5a45", "#fff"),
  downOnRed: triangle("#fff", "#d93a28"),
};
const mark = (k: keyof typeof MARKS, size: number) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${MARKS[k]}</svg>`;

// the word beside the mark
export function wordOf(w: Work, s: State, c: StreetCopy, short = false): string {
  if (w.state === "building" && s.status !== "down") return busy(s) ? c.isBuilt : s.status === "wait" ? c.idle : c.live;
  return { ok: c.isOk, done: c.done, wait: w.from !== null ? c.isWait : c.idle, run: short ? c.isRunShort : c.isRun, late: c.isLate, down: short ? c.isDownShort : c.isDown }[s.status];
}

// ---------- sentences ----------
const cjk = (c: StreetCopy) => /[，、]/.test(c.sep);
// a sentence in its pieces: where a language has no spaces, a line breaks only between them
const parts = (s: string, vars: Record<string, string | number> = {}) => s.split("|").map((p) => fill(p, vars));
// sentences one after another; where a language has spaces they flow as one text
const text = (c: StreetCopy, ...list: string[][]) => { const on = list.filter((p) => p.join("")); return cjk(c) ? on.flat() : on.length ? [on.map((p) => p.join("")).join(" ")] : []; };
const stop = (c: StreetCopy, s: string) => (!s || /[.。!！?？…]$/.test(s) ? s : s + (cjk(c) ? "。" : "."));
export const plain = (p: string[]) => p.join("");
export const pieces = (p: string[]) => p.map((s) => `<span>${esc(s.trim())}</span>${/\s$/.test(s) ? " " : ""}`).join("");

export interface Head { kind: Kind; title: string[]; sub: string[] }
// the headline and the line under it
export function headOf({ works, now, copy: c, timeZone, headline, unknown }: View): Head {
  const clock = clockOf(timeZone), at = (t: number) => when(t, clock, now), all = works.map((w) => ({ w, s: statusOf(w, now) })), own = all.filter((x) => x.w.state !== "building");
  const down = own.filter((x) => x.s.status === "down"), work = own.filter((x) => busy(x.s)), soon = own.filter((x) => x.s.status === "wait" && x.w.from !== null).sort((a, b) => a.w.from! - b.w.from!);
  // while the platform as a whole is closed, no other service can be used either
  const n = own.length - down.length - work.length, rest = headline || !n ? [] : parts(c.downRest, { n }), sum = headline ? parts(stop(c, summaryOf(works, now, c))) : [];
  if (down.length) return { kind: "down", title: down.length === 1 ? parts(c.downTitle, { x: down[0].w.name }) : parts(c.downMany, { n: down.length }), sub: text(c, parts(c.downSince, { t: at(Math.min(...down.map((x) => x.w.down!))) }), rest) };
  if (unknown) return { kind: "wait", title: [c.unknownTitle], sub: [c.unknownText] };
  if (!own.length) return { kind: "run", title: [c.buildTitle], sub: [summaryOf(works, now, c)] };
  if (work.length) {
    const ends = (headline ? [...work, ...soon] : work).map((x) => x.w.until), late = work.some((x) => x.s.status === "late"), end = ends.every((e) => e !== null) ? Math.max(...(ends as number[])) : 0;
    return { kind: "run", title: work.length === 1 ? parts(c.workOne, { x: work[0].w.name }) : parts(c.workMany, { n: work.length }), sub: text(c, late ? parts(c.workLate) : end ? parts(c.workEnd, { t: at(end) }) : [], sum, rest) };
  }
  if (headline) return { kind: "run", title: headline.split("\n"), sub: sum }; // closed, though nothing is being worked on this minute
  return { kind: "ok", title: own.length === 1 ? parts(c.okOne, { x: own[0].w.name }) : parts(c.okAll, { n: own.length }), sub: soon.length ? parts(c.soonLine, { t: at(soon[0].w.from!), x: soon[0].w.name }) : parts(c.calmText) };
}
// Two sizes: whom it is about beside the mark, then in large what is true of them, then the line that goes with it.
// A figure stands close to the character it counts.
const tight = (s: string) => s.replace(/(\d) (?=[\u3040-\u30ff\u3400-\u9fff])/g, "$1\u2009");
export const headHtml = (h: Head) => {
  const [who, ...what] = h.title.length > 1 ? h.title : ["", ...h.title];
  return `<div class="now n-${h.kind}"><h1 id="title"><span class="who-is">${mark(h.kind, 30)}${who && `<span>${esc(tight(who.trim()))}</span>`}</span>${who ? " " : ""}<span class="what">${tight(pieces(what))}</span></h1><p id="sum">${tight(pieces(h.sub))}</p></div>`;
};

// ---------- a service's logo: it stands bare on the dark, and the state stands beside its word, never over it ----------
const logo = (w: Work, cls = "") => `<img class="${[cls, w.soft && "soft"].filter(Boolean).join(" ")}" src="${esc(w.logo)}" alt="" draggable="false">`;
const stateHtml = (w: Work, s: State, c: StreetCopy, size: number, short = false) => `<i class="st t-${kindOf(s)}">${mark(kindOf(s), size)}${esc(wordOf(w, s, c, short))}</i>`;

// the short line that rolls along with the logo
export function lineOf(works: Work[], w: Work, s: State, now: number, c: StreetCopy, clock: Clock): string {
  const at = (t: number) => when(t, clock, now);
  if (s.status === "ok") return w.checked ? "" : c.quiet;
  if (s.status === "down") return fill(c.since, { t: at(w.down!) });
  if (s.status === "run" && s.left !== null) return fill(c.ends, { t: at(w.until!), d: span(s.left, c) });
  if (s.status === "wait" && w.from !== null) return fill(c.window, { a: at(w.from), b: at(w.until!) });
  const note = noteOf(works, w, s, now, c, clock);
  return note === wordOf(w, s, c) ? "" : note;
}
export function rollItem(v: View, w: Work): string {
  const s = statusOf(w, v.now), line = lineOf(v.works, w, s, v.now, v.copy, clockOf(v.timeZone));
  return `<span class="ic">${logo(w, "g")}</span><div class="tx"><b>${esc(w.name)}</b>${stateHtml(w, s, v.copy, 16)}${line ? `<small>${esc(line)}</small>` : ""}</div>`;
}

// the list of all services; the script swaps an entry only when it reads differently
export function dockItem(v: View, w: Work): string {
  const s = statusOf(w, v.now), c = v.copy, word = wordOf(w, s, c), note = noteOf(v.works, w, s, v.now, c, clockOf(v.timeZone));
  return `<button type="button" aria-label="${esc([w.name, word, note === word ? "" : note].filter(Boolean).join(c.sep))}"><span class="ic">${logo(w, "g")}</span><span class="tx"><b>${esc(w.name)}</b>${stateHtml(w, s, c, 14, true)}</span></button>`;
}
export const dock = (v: View) => `<ul class="dock" id="dock" aria-label="${esc(v.copy.table)}">${inOrder(v.works).map((w) => `<li data-id="${esc(w.id)}">${dockItem(v, w)}</li>`).join("")}</ul>`;

// ---------- the notice board, close enough to read: the same paper, band and frame as the one in the model ----------
// came: the visitor was sent here by this service (?from=), and goes back to it once it is available
export function boardOf(v: View, w: Work, came = false): string {
  const c = v.copy, s = statusOf(w, v.now), k = kindOf(s), clock = clockOf(v.timeZone), at = (t: number) => when(t, clock, v.now), x = { x: w.name };
  const built = w.state === "building", fine = k === "ok", back = fine && !v.headline && (came || s.status === "done") && !built;
  const head = back ? c.headBack : s.status === "ok" || (built && fine) ? c.headOk : s.status === "done" ? c.notice : headFor(s, c);
  const title = parts(k === "down" ? c.downTitle : built && !fine ? c.buildOne : k === "run" ? c.workOne : k === "wait" ? c.soonOne : back ? c.backTitle : s.status === "done" && !built ? c.doneTitle : c.okOne, x);
  const words = back ? c.backText : s.status === "ok" ? plain(text(c, w.checked ? [] : [stop(c, c.quiet)], parts(c.calmText))) : s.status === "done" ? noteOf(v.works, w, s, v.now, c, clock) : textFor(w, s, c);
  const rows: [string, string][] = [], strong = (t: string) => `<strong>${esc(t)}</strong>`, small = (t: string) => `<small>${esc(t)}</small>`;
  if (busy(s)) {
    if (w.until !== null) rows.push([c.rowEnd, s.status === "late" ? strong(at(w.until)) + small(fill(c.over, { d: span(-s.left!, c) })) : strong(fill(c.about, { t: at(w.until) })) + small(fill(c.remain, { d: span(s.left!, c) }))]);
    if (w.from !== null) rows.push([c.rowWindow, esc(fill(c.window, { a: at(w.from), b: at(w.until!) }))]);
    const bar = Array.from({ length: s.n }, (_, i) => `<i style="--f:${Math.round((s.status === "late" ? 1 : Math.max(0, Math.min(1, s.x - i))) * 100)}%"></i>`).join("");
    rows.push([c.rowSteps, `<div class="steps" aria-hidden="true">${bar}</div>${small(s.name)}`]);
  }
  if (k === "wait" && w.from !== null) rows.push([c.rowWindow, strong(fill(c.window, { a: at(w.from), b: at(w.until!) }))]);
  if (k === "down") {
    rows.push([c.rowSince, strong(fill(c.about, { t: at(w.down!) })) + small(fill(c.ago, { d: span(v.now - w.down!, c) }))]);
    if (w.fault) rows.push([c.rowState, esc(c.repairing)]); // somebody has written about it, so somebody is on it
  }
  const home = came && !!w.url, others = `<button class="link" type="button" data-act="all">${esc(came ? c.others : c.all)}</button>`;
  return `<i class="hood"></i><div class="paper"><header class="band b-${k}">${mark(k === "down" ? "downOnRed" : k, 30)}<b>${esc(head)}</b><button class="x" type="button" data-act="all" aria-label="${esc(c.close)}"><svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button></header>`
    + `<div class="who"><span class="tile" style="background:${esc(w.ground)}">${logo(w)}</span><h2>${pieces(title)}</h2></div>${words ? `<p>${esc(words)}</p>` : ""}`
    + (rows.length ? `<dl>${rows.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${d}</dd>`).join("")}</dl>` : "")
    + (home && (busy(s) || k === "down") ? `<p class="note">${esc(fill(c.autoBack, x))}</p>` : "")
    + `<div class="acts">${home && fine ? `<a class="go" href="${esc(w.url)}">${esc(fill(c.open, x))}</a>` : ""}${others}</div></div><i class="post l"></i><i class="post r"></i>`;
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
