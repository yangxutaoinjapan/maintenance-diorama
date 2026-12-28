// The works of the street page: one entry for each service, with its own time,
// steps and state. Pure (no page, no clock of its own), so that the Worker, the
// scene and the tests all read a service's state the same way.

export type Text = string | Record<string, string>; // one text, or one for each language
export type Model = "building" | "room" | "network";
// ok: nothing planned and nothing wrong; down: its check fails, or the operator reported a fault
export type Status = "wait" | "run" | "late" | "done" | "ok" | "down";
export interface Logo { src: string; soft: boolean } // a data: address; soft: it brings its own ground, so its edges are faded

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
  links?: string[]; // ids of the buildings it belongs together with: neighbours get a bridge
  check?: string; // a URL asked every minute; three misses in a row put the service out of order
  logo?: string | Logo; // a picture file next to the config; configure.mjs puts the picture here (scripts/logos.mjs)
  ground?: string; // #rrggbb behind the logo on the light notice board
  icon?: string; // instead of a logo: a Simple Icons slug, or "network", "database" or "compute"
  url?: string; // where the service itself is; a visitor it has sent here goes back there
  look?: number; // which of the seven office buildings, 0 to 6 (default: in order)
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
  links: string[];
  logo: string; // an address for <img>
  soft: boolean;
  ground: string;
  url: string;
  look: number;
  color: string;
  live: boolean; // on the platform's own address: no plan means that all is well
  checked: boolean; // something asks it every minute whether it is there
  down: number | null; // out of order since
  fault: string; // what the operator says about it
}

// what the operator publishes from the admin page; kept in KV
export interface Announcement {
  id: string;
  work: string; // id of the service
  kind: "plan" | "fault";
  text: string;
  from: string; // ISO 8601
  until?: string; // plan only
  done?: string; // when it was finished
}

// what the checks found, for services that have one; kept in KV
export interface Check {
  miss: number; // misses in a row, counted up to MISSES
  first: number | null; // when they began
  down: number | null; // out of order since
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

// one colour for each building: its line of light, its cable through the tunnel and
// across the square. None of them is a status colour.
export const ACCENTS = ["#6fdcff", "#c3a2ff", "#ff93c9", "#d3f07a", "#ffe9b8", "#8fb0ff", "#ffb8a0"];
export const UNDERGROUND = "#dfe6f2"; // the tunnel and the halls
export const GROUND = "#243b6b"; // behind a logo on the notice board: most logos are drawn for the dark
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
  live?: boolean; // the platform's own address, open at all times; the config's times count only while maintenance is on
  open?: boolean; // maintenance is on (default true)
  announcements?: Announcement[];
  checks?: Record<string, Check>;
  now?: number;
  stepNames: (model: Model, state: Work["state"]) => string[]; // used where the operator names no steps
}

const DAY = 864e5;
// The announcement a service shows now: work under way, else the next one planned, else one finished within a day.
export function planFor(id: string, list: Announcement[], now: number): Announcement | null {
  const mine = list.filter((a) => a.kind === "plan" && a.work === id && (!a.done || now - Date.parse(a.done) < DAY)).sort((a, b) => Date.parse(a.from) - Date.parse(b.from));
  return mine.find((a) => !a.done) ?? mine.at(-1) ?? null;
}
export const faultFor = (id: string, list: Announcement[]) => list.find((a) => a.kind === "fault" && a.work === id && !a.done) ?? null;

export function resolveWorks({ works, lang, defaultLanguage, from, until, overrides, stepNames, live = false, open = true, announcements = [], checks = {}, now = Date.now() }: ResolveInput): Work[] {
  const change = parseOverrides(overrides), text = (t?: Text) => textOf(t, lang, defaultLanguage);
  let nth = 0;
  return works.map((q) => {
    const news = planFor(q.id, announcements, now), dev = q.state === "building", shut = !open && !dev;
    // an announcement comes before the config; with maintenance off, the config's own times are not in force
    const w: WorkConfig = news ? { ...q, content: news.text || q.content, from: news.from, until: news.until, done: news.done, step: undefined, percent: undefined }
      : shut ? { ...q, from: undefined, until: undefined, done: undefined, step: undefined, percent: undefined } : q;
    const o = (shut || news ? undefined : change.get(w.id)) || {}, page = !dev && open && !news;
    const fault = live && !dev ? faultFor(w.id, announcements) : null, check = live && !dev ? checks[w.id] : undefined;
    const model = w.model || "building", state = w.state || "maintenance";
    const a = time(w.from) ?? (page ? time(from) : null), z = time(w.until) ?? (page ? time(until) : null), timed = a !== null && z !== null && z > a;
    const steps = w.steps?.length ? w.steps.map((s) => ({ name: text(s.name), minutes: s.minutes || 1 })) : stepNames(model, state).map((name) => ({ name, minutes: 1 }));
    const look = w.look ?? (model === "building" ? nth % 7 : 0);
    if (model === "building") nth++;
    const step = Math.min(steps.length, o.step ?? w.step ?? 0), done = o.done ?? (o.step === undefined && !!w.done);
    return {
      id: w.id, name: text(w.name), content: text(w.content), model, state,
      from: timed ? a : null, until: timed ? Math.max(a! + MINUTE, z! + (o.shift || 0)) : null,
      steps, step, percent: o.step === undefined ? w.percent ?? null : null, done, doneAt: done && typeof w.done === "string" ? time(w.done) : null,
      uses: w.uses || null, links: w.links || [], logo: typeof w.logo === "object" ? w.logo.src : "", soft: typeof w.logo === "object" && w.logo.soft, ground: w.ground || GROUND, url: w.url || "", look, live, checked: live && !!w.check && !!check,
      down: fault ? time(fault.from) ?? now : check?.down ?? null, fault: fault?.text || "", color: w.color || (model === "building" ? ACCENTS[look % 7] : UNDERGROUND),
    };
  });
}

export function statusOf(w: Work, now: number): State {
  const s = planned(w, now);
  // a service that is being worked on is expected to be away; anything else that does not answer is out of order
  return w.down !== null && !busy(s) ? { ...s, status: "down", p: 6, left: null } : s;
}

function planned(w: Work, now: number): State {
  const n = w.steps.length, timed = w.from !== null && w.until !== null, left = timed ? w.until! - now : null;
  const out = (status: Status, x: number, l = left): State => {
    const k = Math.min(n - 1, Math.max(0, Math.floor(x)));
    return { status, p: status === "done" || status === "ok" ? 6 : status === "wait" ? 0 : Math.min(HOLD, (x / n) * 6), k, x, n, name: w.steps[k].name, left: l };
  };
  if (w.done) return out("done", n);
  if (w.step > 0) return out(timed && now > w.until! ? "late" : "run", w.step - 1 + (w.percent !== null ? Math.min(0.99, w.percent / 100) : 0.55));
  if (!timed) return out(w.live && w.state === "maintenance" ? "ok" : "wait", 0);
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
    return busy(s) || s.status === "down" || (s.status === "wait" && q.state === "building");
  });
}

// from the first planned minute to the last, for the preview's ?progress=
export function stretch(works: Work[]): [number, number] | null {
  const timed = works.filter((w) => w.from !== null);
  return timed.length ? [Math.min(...timed.map((w) => w.from!)), Math.max(...timed.map((w) => w.until!))] : null;
}
