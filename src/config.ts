// Shape of dist/config.json, written by scripts/configure.mjs from the
// operator's maintenance.config.json (service icons already resolved).
import type { WorkConfig } from "./schedule.ts";
import type { StreetCopy } from "./street-copy.ts";
import type { TimelineCopy } from "./timeline-copy";

export interface Copy {
  label?: string; // shown in the language menu, e.g. "日本語"
  title: string;
  status: string;
  eyebrow: string;
  headline: string; // "\n" marks the intended line break
  body: string;
  etaLabel: string; // "{tz}" is replaced by timeZone.label
  soon: string;
  left: string;
  services: string;
  hint: string;
  timeline?: Partial<TimelineCopy>; // words for the mode switch and timeline; built in for the shipped languages
  street?: Partial<StreetCopy>; // words of the street page, likewise
}

export interface Notice {
  title: string;
  subject: string; // "{brand}" is replaced per site
  lines: string[];
  eta: string; // "{end}" is replaced by the end time
  etaUnknown: string;
  owner: string;
  site: string;
  address?: string; // 1.x: plate on the street's utility poles; no longer shown
}

export interface Service {
  name: string;
  hex: string;
  path: string; // 24x24 SVG path
}

export interface Platform {
  host: string; // e.g. "status.example.com"
  kv?: string; // id of the KV namespace for announcements and checks
  staleMinutes?: number; // set when something else writes the checks: after this long without them the page says it does not know
  redirect?: boolean; // while maintenance is on, page visits to the routes are sent there instead of getting the page in place
  access?: { team: string; aud: string }; // Cloudflare Access in front of the admin page; without it nobody gets in
}

export interface Config {
  passHosts: string[];
  from?: string; // ISO start of the window; the tower is built from here to `until`
  until: string;
  timeZone: { id: string; label: string };
  defaultLanguage: string;
  sites: { hosts: string[]; brand: string }[];
  copy: Record<string, Copy>;
  notice: Notice;
  services: Service[];
  font?: string; // version of the typeface in dist/assets (scripts/fonts.mjs); only with works
  works?: WorkConfig[]; // one entry for each service: the page becomes a square, one building each
  platform?: Platform; // an address of its own for that page, open at all times
  scene?: {
    mode?: "clock" | "free"; // which mode a visitor starts in (default "clock")
    switch?: boolean; // show the visitor's mode switch (default true)
  };
}
