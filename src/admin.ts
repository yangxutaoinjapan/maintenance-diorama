// The operator's side of the platform's own address: /admin publishes, changes and
// closes announcements. Only for people Cloudflare Access has let in (src/access.ts).
import PAGE from "./admin.html";
import { whoIs } from "./access.ts";
import { ADMIN_COPY, adminLang } from "./admin-copy.ts";
import type { Config } from "./config";
import { type Announcement, statusOf } from "./schedule.ts";
import { worksNow } from "./status.ts";
import { type News, type Store, readAll, readNews, writeNews } from "./store.ts";
import { clockOf, esc, noteOf } from "./street-view.ts";
import { streetCopy } from "./street-copy.ts";

export type Refusal = "stale" | "work" | "text" | "time" | "order" | "long" | "overlap" | "gone" | "bad";
const MINUTE = 60e3, DAY = 864e5, MAX_TEXT = 200, KEEP = 200;

// "2026-12-25T02:00" on the operator's clock -> an instant
export function fromLocal(s: unknown, timeZone: string): number | null {
  const m = typeof s === "string" && s.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/);
  if (!m) return null;
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]), clock = clockOf(timeZone);
  if (isNaN(wall) || new Date(wall).getUTCDate() !== +m[3]) return null;
  const t = wall - clock.offset(wall);
  return wall - clock.offset(t); // the offset on that day, also around a change of the clocks
}

const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const iso = (t: number) => new Date(t).toISOString();

// One command from the page. Pure: the list before in, the list after out, or why not.
export function change(list: Announcement[], cmd: Record<string, unknown>, works: { id: string }[], timeZone: string, now: number, id: string): Announcement[] | Refusal {
  const say = text(cmd.text), old = list.find((a) => a.id === cmd.id);
  if (cmd.do === "add") {
    if (!works.some((w) => w.id === cmd.work)) return "work";
    if (!say || say.length > MAX_TEXT) return "text";
    const work = cmd.work as string;
    if (cmd.kind === "fault") {
      const open = list.find((a) => a.kind === "fault" && a.work === work && !a.done); // a service has one fault at a time: this is the newer word on it
      return open ? list.map((a) => (a === open ? { ...a, text: say } : a)) : [...list, { id, work, kind: "fault", text: say, from: iso(now) }];
    }
    if (cmd.kind !== "plan") return "bad";
    const from = fromLocal(cmd.from, timeZone), minutes = Number(cmd.minutes);
    if (from === null || from < now - DAY || from > now + 366 * DAY) return "time";
    if (!(minutes >= 5 && minutes <= 30 * 24 * 60)) return "long";
    const until = from + minutes * MINUTE;
    if (until <= now) return "order";
    if (list.some((a) => a.kind === "plan" && a.work === work && !a.done && Date.parse(a.from) < until && Math.max(now, Date.parse(a.until!)) > from)) return "overlap";
    return [...list, { id, work, kind: "plan", text: say, from: iso(from), until: iso(until) }];
  }
  if (!old) return "gone";
  const put = (more: Partial<Announcement>) => list.map((a) => (a === old ? { ...a, ...more } : a));
  switch (cmd.do) {
    case "text": return !say || say.length > MAX_TEXT ? "text" : put({ text: say });
    case "more": return old.kind === "plan" && !old.done ? put({ until: iso(Math.max(now, Date.parse(old.until!)) + 30 * MINUTE) }) : "gone";
    case "done": return old.done || Date.parse(old.from) > now ? "gone" : put({ done: iso(now) });
    case "remove": return list.filter((a) => a !== old);
    default: return "bad";
  }
}

// closed ones leave after two months, and the list never grows without end
const tidy = (list: Announcement[], now: number) => {
  const open = list.filter((a) => !a.done), over = list.filter((a) => a.done && now - Date.parse(a.done) < 60 * DAY).sort((a, b) => Date.parse(b.done!) - Date.parse(a.done!));
  return [...open, ...over.slice(0, Math.max(0, KEEP - open.length))];
};

const SAFE = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...SAFE, "content-type": "application/json" } });
const page = (html: string, status: number, nonce = "") => new Response(html, {
  status, headers: { ...SAFE, "content-type": "text/html; charset=utf-8", "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'${nonce ? `; script-src 'nonce-${nonce}'` : ""}` },
});
const put = (vars: Record<string, string>) => PAGE.replace(/\{\{([A-Z_]+)\}\}/g, (m, k: string) => vars[k] ?? m);

export async function admin(req: Request, config: Config, kv: Store | undefined, open: boolean, now = Date.now()): Promise<Response> {
  const url = new URL(req.url), lang = adminLang(url.searchParams.get("lang"), req.headers.get("accept-language") || "", config.defaultLanguage), c = ADMIN_COPY[lang];
  const vars = { LANG: esc(lang), TITLE: esc(`${c.title} · ${config.sites[0].brand}`) };
  const stop = (why: string, status: number) => (req.method === "POST" ? json({ error: why }, status) : page(put({ ...vars, NONCE: "", DATA: "null", STOP: `<p class="stop">${esc(why)}</p>` }), status));
  if (!config.platform?.access) return stop(c.noAccess, 403);
  if (!(await whoIs(req, config.platform.access, now))) return stop(c.noToken, 403);
  if (!kv) return stop(c.noStore, 503);

  const state = async (news?: News) => {
    const known = await readAll(kv, now, config.platform?.staleMinutes), copy = streetCopy(lang), clock = clockOf(config.timeZone.id);
    if (news) known.news = news;
    const works = worksNow({ config, lang, known, open, from: config.from, until: config.until, now });
    const local = (t: number) => iso(t + clock.offset(t)).slice(0, 16);
    return {
      rev: known.news.rev, now: local(now), zone: config.timeZone.label,
      services: works.filter((w) => w.state !== "building").map((w) => { const s = statusOf(w, now); return { id: w.id, name: w.name, status: s.status, note: noteOf(works, w, s, now, copy, clock) }; }),
      list: known.news.list.map((a) => ({ ...a, begun: Date.parse(a.from) <= now, over: !a.done && !!a.until && Date.parse(a.until) < now, from: local(Date.parse(a.from)), ...(a.until ? { until: local(Date.parse(a.until)) } : {}), ...(a.done ? { done: local(Date.parse(a.done)) } : {}) })),
    };
  };

  if (req.method === "GET" || req.method === "HEAD") {
    await readNews(kv, now, 0).catch(() => {}); // the operator sees the newest list there is
    const nonce = crypto.randomUUID().replace(/-/g, "");
    return page(put({ ...vars, NONCE: nonce, STOP: "", DATA: JSON.stringify({ brand: config.sites[0].brand, copy: c, state: await state() }).replace(/</g, "\\u003c") }), 200, nonce);
  }
  // only this page itself may post: a form on another site cannot send JSON, and its origin gives it away
  if (req.method !== "POST" || req.headers.get("origin") !== url.origin || !(req.headers.get("content-type") || "").startsWith("application/json")) return json({ error: c.why.bad }, 400);
  let cmd: Record<string, unknown>;
  try { cmd = JSON.parse(await req.text()); if (typeof cmd !== "object" || cmd === null) throw 0; } catch { return json({ error: c.why.bad }, 400); }
  try {
    const was = await readNews(kv, now, 0);
    if (was.rev !== cmd.rev) return json({ error: c.why.stale, state: await state(was.rev > Number(cmd.rev) ? was : undefined) }, 409);
    const list = change(was.list, cmd, (config.works || []).filter((w) => w.state !== "building"), config.timeZone.id, now, crypto.randomUUID().slice(0, 8));
    if (typeof list === "string") return json({ error: c.why[list] }, 422);
    return json({ state: await state(await writeNews(kv, { rev: was.rev + 1, list: tidy(list, now) }, now)) });
  } catch (e) { console.error("admin:", e); return json({ error: c.notSaved }, 503); }
}
