// The state of the platform for other programs: GET /__maintenance/status.json on
// the platform's own address. The platform can read it to say in its own pages
// that something is being worked on. The shape is documented in the README.
import type { Config } from "./config";
import { type Announcement, type State, type Work, busy, planFor, resolveWorks, statusOf } from "./schedule.ts";
import type { Known } from "./store.ts";
import { type Past, textFor } from "./street-view.ts";
import { stepNames, streetCopy } from "./street-copy.ts";

const DAY = 864e5;
const words = (w: Work, s: State): string => s.status === "late" ? (w.state === "building" ? "building" : "maintenance")
  : s.status === "run" ? (w.state === "building" ? "building" : "maintenance")
  : s.status === "wait" ? (w.state === "building" ? "building" : w.from !== null ? "planned" : "ok") : s.status === "done" ? "ok" : s.status;
const iso = (t: number | null) => (t === null ? undefined : new Date(t).toISOString());

// announcements that are over, and those waiting behind another one of the same service
export function lists(list: Announcement[], checks: Past[], now: number): { past: Past[]; next: Past[] } {
  const shown = new Set(list.map((a) => planFor(a.work, list, now)?.id)), as = (a: Announcement): Past => ({ work: a.work, text: a.text, from: Date.parse(a.from), until: Date.parse(a.done || a.until || a.from) });
  const over = [...list.filter((a) => a.done && !shown.has(a.id)).map(as), ...checks].filter((p) => now - p.until < 60 * DAY);
  return { past: over.sort((a, b) => b.from - a.from).slice(0, 20), next: list.filter((a) => a.kind === "plan" && !a.done && !shown.has(a.id)).map(as).sort((a, b) => a.from - b.from) };
}

export interface StatusInput { config: Config; lang: string; known: Known; open: boolean; from?: string; until?: string; overrides?: string; now: number }

export const worksNow = ({ config, lang, known, open, from, until, overrides, now }: StatusInput): Work[] => resolveWorks({
  works: config.works || [], lang, defaultLanguage: config.defaultLanguage, from, until, overrides, stepNames: stepNames(lang),
  live: !!config.platform, open, announcements: known.news.list, checks: known.checks.services, now,
});

export function statusJson(input: StatusInput) {
  const { config, known, open, now, lang } = input, works = worksNow(input), copy = streetCopy(lang, config.copy[lang]?.street);
  const services = works.map((w) => {
    const s = statusOf(w, now), status = words(w, s);
    return {
      id: w.id, name: w.name, status, checked: w.checked,
      ...(s.status === "down" ? { since: iso(w.down) } : {}),
      ...(status === "ok" ? {} : { text: textFor(w, s, copy), from: iso(w.from), until: iso(w.until) }),
      ...(busy(s) ? { overdue: s.status === "late", step: { name: s.name, number: s.k + 1, of: s.n } } : {}),
    };
  });
  const any = (k: string) => services.some((s) => s.status === k);
  // unknown: the store could not be read, so "ok" would be a guess
  const status = any("down") ? "down" : open || any("maintenance") ? "maintenance" : known.unknown ? "unknown" : services.every((s) => s.status === "building") ? "building" : "ok";
  return { platform: config.sites[0].brand, status, updated: iso(now), services };
}
