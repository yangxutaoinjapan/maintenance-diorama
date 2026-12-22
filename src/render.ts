// Renders the maintenance page for one request. Pure: the Worker and the
// local preview (scripts/preview.mjs) both call it, so the preview is the page.
import PAGE from "./page.html";
import STREET from "./street.html";
import type { Config, Copy } from "./config";
import { resolveWorks } from "./schedule.ts";
import { stepNames, streetCopy } from "./street-copy.ts";
import { esc, summaryOf, timetable } from "./street-view.ts";
import { timelineCopy } from "./timeline-copy";

export function hostMatches(host: string, pattern: string): boolean {
  return pattern.startsWith("*.") ? host.endsWith(pattern.slice(1)) : host === pattern;
}

// Language: an explicit ?lang= wins, then Accept-Language (exact tag, then its
// base: "zh-TW" before "zh"), then the configured default. Case-insensitive.
export function pickLang(config: Config, acceptLanguage: string, explicit?: string | null): string {
  const byLower = new Map(Object.keys(config.copy).map((k) => [k.toLowerCase(), k]));
  const find = (tag: string) => byLower.get(tag) ?? byLower.get(tag.split("-")[0]);
  if (explicit) { const hit = find(explicit.toLowerCase()); if (hit) return hit; }
  for (const part of acceptLanguage.toLowerCase().split(",")) {
    const tag = part.trim().split(";")[0];
    // Traditional-script Chinese tags without a region still mean zh-TW
    const hit = byLower.get(tag) ?? (tag === "zh-hant" || tag === "zh-hk" || tag === "zh-mo" ? byLower.get("zh-tw") : undefined) ?? find(tag);
    if (hit) return hit;
  }
  return config.copy[config.defaultLanguage] ? config.defaultLanguage : Object.keys(config.copy)[0];
}

// Calendar parts of an instant in the configured time zone.
function zoned(iso: string, timeZone: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone, month: "numeric", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d).map((p) => [p.type, p.value]),
  );
  const m = Number(parts.month), day = Number(parts.day);
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { m, day, wd, hm: `${Number(parts.hour)}:${parts.minute}` };
}

// 9月29日（火）18:00 -- how a Japanese site notice writes an end time
function noticeDate(iso: string, timeZone: string): string | null {
  const p = zoned(iso, timeZone);
  return p && `${p.m}月${p.day}日（${"日月火水木金土"[p.wd]}）${p.hm}`;
}

function pageDate(iso: string, timeZone: string, lang: string): string | null {
  const p = zoned(iso, timeZone);
  if (!p) return null;
  const base = lang.split("-")[0];
  if (base === "ja") return `${p.m}月${p.day}日（${"日月火水木金土"[p.wd]}）${p.hm}`;
  if (base === "zh") return `${p.m}月${p.day}日 ${p.hm}`;
  if (base === "ko") return `${p.m}월 ${p.day}일 ${p.hm}`;
  if (base === "en") return `${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[p.m - 1]} ${p.day}, ${p.hm}`;
  return new Intl.DateTimeFormat(lang, { timeZone, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

export interface RenderInput {
  config: Config;
  host: string;
  acceptLanguage: string;
  lang?: string | null; // ?lang= from the URL
  until?: string; // overrides config.until (Worker variable MAINTENANCE_UNTIL)
  from?: string; // overrides config.from (Worker variable MAINTENANCE_FROM)
  works?: string; // changes to config.works on the day (Worker variable MAINTENANCE_WORKS)
  now?: number; // the moment the page is drawn for, in ms
  sceneSrc: string;
}

// With config.works the page is a street with one building for each service;
// without it, the office tower for the platform as a whole.
export function renderPage(input: RenderInput): string {
  return input.config.works?.length ? renderStreet(input) : renderTower(input);
}

function renderTower({ config, host, acceptLanguage, lang: explicit, until, from, sceneSrc }: RenderInput): string {
  const site = config.sites.find((s) => s.hosts.some((p) => hostMatches(host, p))) ?? config.sites[0];
  const brand = site.brand;
  const lang = pickLang(config, acceptLanguage, explicit);
  const c: Copy = config.copy[lang];
  const end = until || config.until;
  const begin = from || config.from || "";
  const tz = config.timeZone;
  const endText = end ? pageDate(end, tz.id, lang) : null;
  const noticeEnd = end ? noticeDate(end, tz.id) : null;
  const b = (s: string) => s.replaceAll("{brand}", brand);
  const n = config.notice;
  const data = {
    timeZone: tz.id,
    services: config.services,
    notice: {
      title: n.title,
      subject: b(n.subject),
      lines: n.lines.map(b),
      eta: noticeEnd ? b(n.eta).replaceAll("{end}", noticeEnd) : b(n.etaUnknown),
      owner: b(n.owner),
      plate: brand,
      site: b(n.site),
      address: n.address || "本町 3-2",
    },
    scene: { mode: config.scene?.mode === "free" ? "free" : "clock", switch: config.scene?.switch !== false },
    timeline: timelineCopy(lang, c.timeline),
  };
  const vars: Record<string, string> = {
    LANG: esc(lang),
    UNTIL_ISO: esc(endText ? end : ""),
    FROM_ISO: esc(begin && !isNaN(new Date(begin).getTime()) ? begin : ""),
    TITLE: esc(`${c.title} — ${brand}`),
    WORDMARK: esc(brand),
    STATUS: esc(c.status),
    EYEBROW: esc(c.eyebrow),
    HEADLINE: esc(c.headline),
    BODY: esc(c.body),
    ETA_LABEL: esc(c.etaLabel.replaceAll("{tz}", tz.label)),
    ETA_VALUE: esc(endText || c.soon),
    LEFT_LABEL: esc(c.left),
    SERVICES: esc(c.services),
    HINT: esc(c.hint),
    TZ_LABEL: esc(tz.label),
    SCENE_SRC: esc(sceneSrc),
    LANG_LABEL: esc(c.label || lang),
    LANG_LINKS: langLinks(config, lang),
    DATA_JSON: json(data),
  };
  return put(PAGE as string, vars);
}

const put = (page: string, vars: Record<string, string>) => page.replace(/\{\{([A-Z_]+)\}\}/g, (m, k: string) => vars[k] ?? m);
const json = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
const langLinks = (config: Config, lang: string) => Object.entries(config.copy).map(([code, x]) =>
  `<li><a href="?lang=${esc(encodeURIComponent(code))}" hreflang="${esc(code)}" lang="${esc(code)}"${code === lang ? ' aria-current="true"' : ""}>${esc(x.label || code)}</a></li>`).join("");

function renderStreet({ config, host, acceptLanguage, lang: explicit, until, from, works: overrides, now = Date.now(), sceneSrc }: RenderInput): string {
  const site = config.sites.find((s) => s.hosts.some((p) => hostMatches(host, p))) ?? config.sites[0];
  const lang = pickLang(config, acceptLanguage, explicit);
  const c: Copy = config.copy[lang], copy = streetCopy(lang, c.street), tz = config.timeZone;
  const works = resolveWorks({
    works: config.works!, lang, defaultLanguage: config.defaultLanguage,
    from: from || config.from, until: until || config.until, overrides, stepNames: stepNames(lang),
  });
  return put(STREET as string, {
    LANG: esc(lang),
    UNTIL_ISO: esc(until || config.until || ""),
    TITLE: esc(`${c.title} — ${site.brand}`),
    WORDMARK: esc(site.brand),
    HEADLINE: esc(c.headline),
    SUMMARY: esc(summaryOf(works, now, copy)),
    BODY: esc(c.body),
    SERVICES: esc(c.services),
    HINT: esc(copy.hint),
    ALL: esc(copy.all),
    READ: esc(copy.read),
    ZOOM_IN: esc(copy.zoomIn),
    ZOOM_OUT: esc(copy.zoomOut),
    TIMETABLE: timetable({ works, now, copy, timeZone: tz.id }),
    TZ_LABEL: esc(tz.label),
    LANG_LABEL: esc(c.label || lang),
    LANG_LINKS: langLinks(config, lang),
    SCENE_SRC: esc(sceneSrc),
    DATA_JSON: json({ timeZone: tz.id, services: config.services, works, street: copy }),
  });
}
