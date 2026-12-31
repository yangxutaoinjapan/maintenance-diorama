// Asks every service with a `check` address once a minute whether it is there
// (Cron Trigger). One or two misses can be a hiccup; three in a row put the
// service out of order, and one answer brings it back.
import type { Announcement, Check, WorkConfig } from "./schedule.ts";
import { busy, resolveWorks, statusOf } from "./schedule.ts";
import { type Checks, type Store, readChecks, readNews, writeChecks } from "./store.ts";

export const MISSES = 3;
const TIMEOUT = 10e3, AT_ONCE = 5, SIGN = 30 * 60e3, KEEP = 20;

// true: it answered; false: it did not; null: the answer says nothing (it is this Worker's own maintenance page)
export async function ask(url: string, get: typeof fetch = fetch): Promise<boolean | null> {
  try {
    const r = await get(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT), headers: { "user-agent": "maintenance-diorama check", "cache-control": "no-cache" } });
    await r.body?.cancel();
    if (r.headers.get("x-maintenance")) return null;
    return r.status >= 200 && r.status < 400;
  } catch { return false; }
}

const FINE: Check = { miss: 0, first: null, down: null };
// expected: the service is being worked on, so not answering is no news
export function tally(was: Check | undefined, ok: boolean | null, expected: boolean, now: number): Check {
  if (ok || expected) return FINE;
  const c = was ?? FINE;
  if (ok === null || c.miss >= MISSES) return c;
  const miss = c.miss + 1, first = c.first ?? now;
  return { miss, first, down: miss >= MISSES ? first : null };
}

export async function runChecks(works: WorkConfig[], kv: Store, open: boolean, now: number, get: typeof fetch = fetch): Promise<Checks> {
  const list = works.filter((w) => w.check && w.state !== "building"), was = await readChecks(kv, now, 0), news: Announcement[] = (await readNews(kv, now, 0)).list;
  const plan = new Map(resolveWorks({ works, lang: "", defaultLanguage: "", live: true, open: false, announcements: news, now, stepNames: () => [""] }).map((w) => [w.id, w]));
  const services: Record<string, Check> = {}, past = [...was.past];
  for (let i = 0; i < list.length; i += AT_ONCE)
    await Promise.all(list.slice(i, i + AT_ONCE).map(async (w) => {
      const ok = await ask(w.check!, get), expected = open || busy(statusOf({ ...plan.get(w.id)!, down: null }, now)), old = was.services[w.id];
      const c = (services[w.id] = tally(old, ok, expected, now));
      if (old?.down && !c.down && !expected) past.unshift({ work: w.id, text: "", from: old.down, until: now });
    }));
  // Answers arrive in any order. What is compared and written is in list order, or a run with nothing new looks like a change.
  const found = Object.fromEntries(list.map((w) => [w.id, services[w.id]]));
  const same = JSON.stringify(found) === JSON.stringify(Object.fromEntries(list.map((w) => [w.id, was.services[w.id]])));
  // KV's free plan allows 1,000 writes a day: nothing is written while nothing changes, apart from a sign of life
  if (same && now - was.at < SIGN) return was;
  return writeChecks(kv, { rev: was.rev + 1, at: now, services: found, past: past.sort((a, b) => b.until - a.until).slice(0, KEEP) }, now);
}
