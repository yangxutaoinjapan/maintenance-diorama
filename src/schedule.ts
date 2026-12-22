// The works of the street page: one entry for each service, with its own time,
// steps and state. Pure (no page, no clock of its own), so that the Worker, the
// scene and the tests all read a service's state the same way.

export type Text = string | Record<string, string>; // one text, or one for each language
export type Model = "building" | "room" | "network";
export type Status = "wait" | "run" | "late" | "done";

// as the operator writes it in maintenance.config.json
export interface WorkConfig {
  id: string;
  name: Text;
  content?: Text; // what is being done; the second line of the notice board
  model?: Model; // a building on the street (default), a machine hall under it, or the shared tunnel
  state?: "maintenance" | "building"; // "building": the service is still being made
  from?: string; // ISO 8601; without them a service in maintenance takes the page's window
  until?: string;
  steps?: { name: Text; minutes?: number }[];
  step?: number; // 1-based; pins the step instead of reading it off the clock
  percent?: number; // how far into the pinned step, 0 to 100
  done?: boolean | string; // true, or the ISO time it was finished
  uses?: string[]; // ids of the halls a building runs on (default: all of them)
  look?: number; // which of the seven buildings, 0 to 6 (default: in order)
  color?: string; // #rrggbb (default: in order)
}

// as the page uses it: one language, times in milliseconds, nothing left out
export interface Work {
  id: string;
  name: string;
  content: string;
  model: Model;
  state: "maintenance" | "building";
  from: number | null;
  until: number | null;
  steps: { name: string; minutes: number }[];
  step: number;
  percent: number | null;
  done: boolean;
  doneAt: number | null;
  uses: string[] | null;
  look: number;
  color: string;
}

export interface State {
  status: Status;
  p: number; // 0..6 along the model's six steps
  k: number; // index of the current step
  x: number; // position in steps, 0..n
  n: number;
  name: string;
  left: number | null; // ms to the planned end, or to the start while waiting; below 0 once late
}

// one colour for each building: its awnings, its cable through the tunnel, its line
// in the timetable. None of them is a status colour.
export const ACCENTS = ["#6fdcff", "#c3a2ff", "#ff93c9", "#d3f07a", "#ffe9b8", "#8fb0ff", "#ffb8a0"];
export const UNDERGROUND = "#dfe6f2"; // the tunnel and the halls
export const LIMITS: Record<Model, number> = { building: 7, room: 3, network: 1 };
const MINUTE = 60e3;

// time alone never finishes a service: at the planned end the model waits here,
// scaffold down and lights still off, until somebody marks it done
export const HOLD = 5.25;

const time = (iso?: string) => { const t = Date.parse(iso || ""); return isNaN(t) ? null : t; };

export function textOf(t: Text | undefined, lang: string, fallback: string): string {
  if (t === undefined || typeof t === "string") return t || "";
  const by = new Map(Object.entries(t).map(([k, v]) => [k.toLowerCase(), v]));
  const find = (tag: string) => by.get(tag.toLowerCase()) ?? by.get(tag.split("-")[0].toLowerCase());
  return find(lang) ?? find(fallback) ?? Object.values(t)[0] ?? "";
}

export interface Override { done?: boolean; step?: number; shift?: number }

// The Worker variable MAINTENANCE_WORKS, for changes on the day without a deploy:
//   login=done, cpu=4, db+30m    login is finished, cpu is at step 4, db ends 30 minutes later
// Entries it cannot read are left out rather than breaking the page.
export function parseOverrides(s: string | undefined): Map<string, Override> {
  const out = new Map<string, Override>();
  for (const part of (s || "").split(/[,;\n]+/)) {
    const m = part.trim().match(/^([a-z0-9][a-z0-9_-]*?)\s*(?:=\s*(done|\d{1,2})|([+-])\s*(?:(\d+)h)?\s*(?:(\d+)m)?)$/i);
    if (!m) continue;
    const [, id, set, sign, h, min] = m, o = out.get(id) || {};
    if (set) { if (set.toLowerCase() === "done") o.done = true; else { o.step = Number(set); o.done = false; } }
    else if (h || min) o.shift = (o.shift || 0) + (sign === "-" ? -1 : 1) * (Number(h || 0) * 60 + Number(min || 0)) * MINUTE;
    else continue;
    out.set(id, o);
  }
  return out;
}

export interface ResolveInput {
  works: WorkConfig[];
  lang: string;
  defaultLanguage: string;
  from?: string; // the page's own window
  until?: string;
  overrides?: string; // MAINTENANCE_WORKS
  stepNames: (model: Model, state: Work["state"]) => string[]; // used where the operator names no steps
}

export function resolveWorks({ works, lang, defaultLanguage, from, until, overrides, stepNames }: ResolveInput): Work[] {
  const change = parseOverrides(overrides), text = (t?: Text) => textOf(t, lang, defaultLanguage);
  let nth = 0;
  return works.map((w) => {
    const o = change.get(w.id) || {}, model = w.model || "building", state = w.state || "maintenance", dev = state === "building";
    const a = time(w.from) ?? (dev ? null : time(from)), z = time(w.until) ?? (dev ? null : time(until)), timed = a !== null && z !== null && z > a;
    const steps = w.steps?.length ? w.steps.map((s) => ({ name: text(s.name), minutes: s.minutes || 1 })) : stepNames(model, state).map((name) => ({ name, minutes: 1 }));
    const look = w.look ?? (model === "building" ? nth % 7 : 0);
    if (model === "building") nth++;
    const step = Math.min(steps.length, o.step ?? w.step ?? 0), done = o.done ?? (o.step === undefined && !!w.done);
    return {
      id: w.id, name: text(w.name), content: text(w.content), model, state,
      from: timed ? a : null, until: timed ? Math.max(a! + MINUTE, z! + (o.shift || 0)) : null,
      steps, step, percent: o.step === undefined ? w.percent ?? null : null, done, doneAt: done && typeof w.done === "string" ? time(w.done) : null,
      uses: w.uses || null, look, color: w.color || (model === "building" ? ACCENTS[look % 7] : UNDERGROUND),
    };
  });
}

export function statusOf(w: Work, now: number): State {
  const n = w.steps.length, timed = w.from !== null && w.until !== null, left = timed ? w.until! - now : null;
  const out = (status: Status, x: number, l = left): State => {
    const k = Math.min(n - 1, Math.max(0, Math.floor(x)));
    return { status, p: status === "done" ? 6 : status === "wait" ? 0 : Math.min(HOLD, (x / n) * 6), k, x, n, name: w.steps[k].name, left: l };
  };
  if (w.done) return out("done", n);
  if (w.step > 0) return out(timed && now > w.until! ? "late" : "run", w.step - 1 + (w.percent !== null ? Math.min(0.99, w.percent / 100) : 0.55));
  if (!timed) return out("wait", 0);
  if (now < w.from!) return out("wait", 0, w.from! - now);
  if (now >= w.until!) return out("late", n - 0.001);
  const sum = w.steps.reduce((a, s) => a + s.minutes, 0);
  let m = ((now - w.from!) / (w.until! - w.from!)) * sum, k = 0;
  while (k < n - 1 && m > w.steps[k].minutes) m -= w.steps[k++].minutes;
  return out("run", k + Math.min(0.999, m / w.steps[k].minutes));
}

export const busy = (s: State) => s.status === "run" || s.status === "late";

// what a finished building is still waiting for: the tunnel and the halls it runs on
export function needsOf(works: Work[], w: Work, now: number): Work[] {
  if (w.model !== "building") return [];
  return works.filter((q) => {
    if (q.model === "building" || (q.model === "room" && w.uses && !w.uses.includes(q.id))) return false;
    const s = statusOf(q, now);
    return busy(s) || (s.status === "wait" && q.state === "building");
  });
}

// the planned stretch of each step, in ms
export function segments(w: Work): [number, number][] {
  if (w.from === null || w.until === null) return [];
  const sum = w.steps.reduce((a, s) => a + s.minutes, 0);
  let a = w.from;
  return w.steps.map((s) => { const b = a + (s.minutes / sum) * (w.until! - w.from!), r: [number, number] = [a, b]; a = b; return r; });
}

const TICKS = [5, 10, 15, 30, 60, 120, 180, 360, 720, 1440, 2880, 10080, 20160, 43200].map((m) => m * MINUTE);
export interface Axis { from: number; to: number; marks: number[]; dates: boolean }

// The stretch of time the timetable shows, with at most seven marks: every planned
// time, and now as well once something runs over. null when no service has times.
// offset: the time zone's distance from UTC in ms, so that marks fall on local hours.
export function axisOf(works: Work[], now: number, offset = 0): Axis | null {
  const timed = works.filter((w) => w.from !== null);
  if (!timed.length) return null;
  const a = Math.min(...timed.map((w) => w.from!)), z = Math.max(...timed.map((w) => (statusOf(w, now).status === "late" ? now : Math.max(w.until!, w.doneAt || 0))));
  const step = TICKS.find((t) => (z - a) / t <= 6) || Math.ceil((z - a) / 6);
  const from = Math.floor((a + offset) / step) * step - offset, to = Math.ceil((z + offset) / step) * step - offset, marks = [];
  for (let t = from; t <= to; t += step) marks.push(t);
  return { from, to, marks, dates: to - from > 26 * 60 * MINUTE };
}
