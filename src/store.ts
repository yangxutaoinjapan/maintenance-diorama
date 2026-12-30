// What the platform's own address remembers, in one KV namespace (binding STATUS):
//   announcements   written by the admin page
//   checks          written by the check that runs every minute
// Two keys, because two writers must not overwrite each other. KV takes up to a
// minute to show a change everywhere, so every value carries a revision: the
// newest one this isolate has seen wins, and the admin page refuses to write on
// top of a list it has not seen (src/admin.ts).
import type { Announcement, Check } from "./schedule.ts";
import type { Past } from "./street-view.ts";

export interface Store {
  get(key: string, type: "json"): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}
export interface News { rev: number; list: Announcement[] }
export interface Checks { rev: number; at: number; services: Record<string, Check>; past: Past[] }

export const NO_NEWS: News = { rev: 0, list: [] };
export const NO_CHECKS: Checks = { rev: 0, at: 0, services: {}, past: [] };
export const STALE = 2 * 3600e3; // the checks sign in every half hour; after two hours of silence they no longer count
const FRESH = 15e3; // how long an isolate answers without asking KV again

const seen = new Map<string, { at: number; value: { rev: number } }>();
export const forget = () => seen.clear(); // for the tests

async function read<T extends { rev: number }>(kv: Store, key: string, none: T, now: number, fresh: number): Promise<T> {
  const have = seen.get(key) as { at: number; value: T } | undefined;
  if (have && now - have.at < fresh) return have.value;
  const got = { ...none, ...((await kv.get(key, "json")) as T | null) }, value = have && have.value.rev > got.rev ? have.value : got;
  seen.set(key, { at: now, value });
  return value;
}
async function write<T extends { rev: number }>(kv: Store, key: string, value: T, now: number): Promise<T> {
  await kv.put(key, JSON.stringify(value));
  seen.set(key, { at: now, value });
  return value;
}

export const readNews = (kv: Store, now: number, fresh = FRESH) => read(kv, "announcements", NO_NEWS, now, fresh);
export const writeNews = (kv: Store, value: News, now: number) => write(kv, "announcements", value, now);
export const readChecks = (kv: Store, now: number, fresh = FRESH) => read(kv, "checks", NO_CHECKS, now, fresh);
export const writeChecks = (kv: Store, value: Checks, now: number) => write(kv, "checks", value, now);

export interface Known { news: News; checks: Checks; unknown: boolean }
// Everything the page needs; without a store, or with one that does not answer, it still gets a page.
// staleMinutes: for a store that something else fills. Silence for that long means nothing is known, which the page has to
// say: a platform that is down stops writing, and must not read as one that is fine.
export async function readAll(kv: Store | undefined, now: number, staleMinutes?: number): Promise<Known> {
  if (!kv) return { news: NO_NEWS, checks: NO_CHECKS, unknown: false };
  try {
    const [news, checks] = await Promise.all([readNews(kv, now), readChecks(kv, now)]);
    const silent = !!staleMinutes && now - checks.at > staleMinutes * 60e3;
    return { news, checks: silent || now - checks.at > STALE ? { ...checks, services: {} } : checks, unknown: silent };
  } catch (e) {
    console.error("status store:", e);
    const last = <T>(key: string) => seen.get(key)?.value as T | undefined, news = last<News>("announcements"), checks = last<Checks>("checks");
    return { news: news ?? NO_NEWS, checks: checks ?? NO_CHECKS, unknown: !news || !checks };
  }
}
