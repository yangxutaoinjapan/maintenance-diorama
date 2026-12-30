// Reads the operator's config and writes what the Worker is built from:
//   dist/config.json  page text, sites, pass-through hosts, resolved service icons and logos
//   dist/assets/     with works: the typeface of the page, served by the Worker (scripts/fonts.mjs)
//   dist/scene.entry.js  which scene goes into the bundle: the tower, or the square when the config has works
//   wrangler.toml     Worker name, routes, MAINTENANCE_FROM and MAINTENANCE_UNTIL, and for `platform` its
//                     address, KV namespace and the check that runs every minute (generated; not committed)
//
// The on/off switch, the MAINTENANCE variable, is deliberately not written here:
// keep_vars leaves the value set in the dashboard (or by `npm run on|off`)
// in place across deploys.
//
// Config path: $MAINTENANCE_CONFIG, else ./maintenance.config.json, else the example.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import * as icons from "simple-icons";
import { version as font, writeFonts } from "./fonts.mjs";
import { logoOf } from "./logos.mjs";

const path = process.env.MAINTENANCE_CONFIG
  || (existsSync("maintenance.config.json") ? "maintenance.config.json" : "maintenance.config.example.json");
const cfg = JSON.parse(readFileSync(path, "utf8"));

const fail = (msg) => { console.error(`${path}: ${msg}`); process.exit(1); };
const str = (v) => typeof v === "string" && v.trim() !== "";
if (!str(cfg.worker?.name)) fail("worker.name is required");
if (!Array.isArray(cfg.routes) || !cfg.routes.every((r) => str(r.pattern) && str(r.zone))) fail("routes must be [{ pattern, zone }]");
if (!Array.isArray(cfg.sites) || !cfg.sites.length || !cfg.sites.every((s) => str(s.brand) && Array.isArray(s.hosts))) fail("sites must be [{ hosts, brand }]");
if (!str(cfg.timeZone?.id) || !str(cfg.timeZone?.label)) fail("timeZone needs id (IANA) and label");
try { new Intl.DateTimeFormat("en", { timeZone: cfg.timeZone.id }); } catch { fail(`unknown time zone ${cfg.timeZone.id}`); }
if (cfg.until && isNaN(Date.parse(cfg.until))) fail("until must be an ISO 8601 time");
if (cfg.from && isNaN(Date.parse(cfg.from))) fail("from must be an ISO 8601 time");
if (cfg.from && cfg.until && Date.parse(cfg.from) >= Date.parse(cfg.until)) fail("from must be before until");
const copyKeys = ["title", "status", "eyebrow", "headline", "body", "etaLabel", "soon", "left", "services", "hint"];
for (const [lang, c] of Object.entries(cfg.copy || {})) for (const k of copyKeys) if (!str(c[k])) fail(`copy.${lang}.${k} is required`);
if (!cfg.copy?.[cfg.defaultLanguage]) fail("defaultLanguage must be one of the copy languages");
for (const k of ["title", "subject", "eta", "etaUnknown", "owner", "site"]) if (!str(cfg.notice?.[k])) fail(`notice.${k} is required`);
if (!Array.isArray(cfg.notice.lines)) fail("notice.lines must be a list");
if (cfg.scene !== undefined && (typeof cfg.scene !== "object" || cfg.scene === null)) fail("scene must be an object");
if (cfg.scene?.mode !== undefined && !["clock", "free"].includes(cfg.scene.mode)) fail('scene.mode must be "clock" or "free"');
if (cfg.scene?.switch !== undefined && typeof cfg.scene.switch !== "boolean") fail("scene.switch must be true or false");
for (const [lang, c] of Object.entries(cfg.copy || {})) {
  const t = c.timeline;
  if (t === undefined) continue;
  if (typeof t !== "object" || t === null) fail(`copy.${lang}.timeline must be an object`);
  for (const [k, v] of Object.entries(t)) if (k === "amen" ? !(Array.isArray(v) && v.length === 6 && v.every(str)) : !str(v)) fail(`copy.${lang}.timeline.${k} must be ${k === "amen" ? "a list of 6 names" : "text"}`);
}

for (const [lang, c] of Object.entries(cfg.copy || {})) {
  if (c.street === undefined) continue;
  if (typeof c.street !== "object" || c.street === null || !Object.values(c.street).every(str)) fail(`copy.${lang}.street must be an object of texts, e.g. { "notice": "Notice of works" }`);
}

// ---------- works: one entry for each service (src/schedule.ts) ----------
const works = cfg.works, logos = new Map();
if (works !== undefined) {
  if (!Array.isArray(works) || !works.length) fail("works must be a list with at least one service");
  const text = (v) => str(v) || (typeof v === "object" && v !== null && !Array.isArray(v) && Object.values(v).length > 0 && Object.values(v).every(str));
  const LIMIT = { building: 10, room: 3, network: 1 }, count = { building: 0, room: 0, network: 0 }, ids = new Set();
  works.forEach((w, i) => {
    const bad = (msg) => fail(`works[${i}]${str(w?.id) ? ` (${w.id})` : ""}: ${msg}`);
    if (typeof w !== "object" || w === null) bad("must be an object");
    if (!str(w.id) || !/^[a-z0-9][a-z0-9_-]*$/i.test(w.id)) bad("id is required: letters, digits, - and _");
    if (ids.has(w.id)) bad("this id is used twice");
    ids.add(w.id);
    if (!text(w.name)) bad("name is required: a text, or one for each language");
    if (w.content !== undefined && !text(w.content)) bad("content must be a text, or one for each language");
    if (w.model !== undefined && !(w.model in LIMIT)) bad('model must be "building", "room" or "network"');
    count[w.model || "building"]++;
    if (w.state !== undefined && !["maintenance", "building"].includes(w.state)) bad('state must be "maintenance" or "building"');
    for (const k of ["from", "until"]) if (w[k] !== undefined && (!str(w[k]) || isNaN(Date.parse(w[k])))) bad(`${k} must be an ISO 8601 time`);
    const from = w.from || (w.state === "building" ? "" : cfg.from), until = w.until || (w.state === "building" ? "" : cfg.until);
    if (from && until && Date.parse(from) >= Date.parse(until)) bad("from must be before until");
    if (w.steps !== undefined && (!Array.isArray(w.steps) || w.steps.length < 2 || w.steps.length > 8 || !w.steps.every((s) => text(s?.name) && (s.minutes === undefined || s.minutes > 0)))) bad("steps must be a list of 2 to 8 { name, minutes }");
    if (w.step !== undefined && !(Number.isInteger(w.step) && w.step >= 1 && w.step <= (w.steps?.length || 6))) bad(`step must be a whole number from 1 to ${w.steps?.length || 6}`);
    if (w.percent !== undefined && !(typeof w.percent === "number" && w.percent >= 0 && w.percent <= 100)) bad("percent must be a number from 0 to 100");
    if (w.done !== undefined && typeof w.done !== "boolean" && (!str(w.done) || isNaN(Date.parse(w.done)))) bad("done must be true, or the ISO 8601 time it was finished");
    if (w.look !== undefined && !(Number.isInteger(w.look) && w.look >= 0 && w.look <= 6)) bad("look must be a whole number from 0 to 6");
    const mark = logoOf(w, { dir: dirname(resolve(path)), simple: icons, lang: cfg.defaultLanguage });
    if (mark.error) bad(mark.error);
    logos.set(w.id, mark);
    if (w.ground !== undefined && !/^#[0-9a-f]{6}$/i.test(w.ground)) bad("ground must be #rrggbb");
    if (w.url !== undefined && !(str(w.url) && URL.canParse(w.url) && /^https?:$/.test(new URL(w.url).protocol))) bad("url must be an http or https address");
    if (w.check !== undefined && !(str(w.check) && URL.canParse(w.check) && /^https?:$/.test(new URL(w.check).protocol))) bad("check must be an http or https address");
    if (w.check !== undefined && !cfg.platform) bad("check needs platform: the address where the state of the services is shown");
    if (w.color !== undefined && !/^#[0-9a-f]{6}$/i.test(w.color)) bad("color must be #rrggbb");
  });
  for (const k in LIMIT) if (count[k] > LIMIT[k]) fail(`works: at most ${LIMIT[k]} with model "${k}" (found ${count[k]})`);
  const rooms = new Set(works.filter((w) => w.model === "room").map((w) => w.id));
  for (const w of works) if (w.uses !== undefined && !(Array.isArray(w.uses) && w.uses.every((id) => rooms.has(id)))) fail(`works (${w.id}): uses must list ids of works with model "room"`);
  const houses = new Set(works.filter((w) => (w.model || "building") === "building").map((w) => w.id));
  for (const w of works) if (w.links !== undefined && !(houses.has(w.id) && Array.isArray(w.links) && w.links.every((id) => id !== w.id && houses.has(id)))) fail(`works (${w.id}): links must list ids of other works with model "building", and only a building can have them`);
}

// ---------- platform: an address of its own, open at all times ----------
const site = cfg.platform;
if (site !== undefined) {
  if (typeof site !== "object" || site === null) fail('platform must be an object, e.g. { "host": "status.example.com" }');
  if (!works) fail("platform needs works: the services it shows");
  if (!str(site.host) || !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(site.host)) fail("platform.host must be a full host name without https://, e.g. status.example.com");
  if (site.staleMinutes !== undefined && !(Number.isInteger(site.staleMinutes) && site.staleMinutes > 0)) fail("platform.staleMinutes must be a whole number of minutes");
  if (site.kv !== undefined && !/^[0-9a-f]{32}$/i.test(site.kv)) fail("platform.kv must be the id of a KV namespace (32 characters; `npx wrangler kv namespace create STATUS` prints it)");
  if (site.redirect !== undefined && typeof site.redirect !== "boolean") fail("platform.redirect must be true or false");
  if (site.access !== undefined && !(/^[a-z0-9-]+$/i.test(site.access?.team || "") && /^[0-9a-f]{64}$/i.test(site.access?.aud || ""))) fail("platform.access needs team (the part before .cloudflareaccess.com) and aud (the Application Audience tag, 64 characters)");
}
const checks = (works || []).filter((w) => w.check).length;

// Simple Icons slug -> export name: "apachekafka" -> siApachekafka
const services = (cfg.services || []).map(({ icon, name }) => {
  const si = icons[`si${icon.charAt(0).toUpperCase()}${icon.slice(1)}`];
  if (!si) fail(`services: no Simple Icons icon "${icon}" (see https://simpleicons.org for slugs)`);
  return { name: name || si.title, hex: si.hex, path: si.path };
});

mkdirSync("dist", { recursive: true });
const out = {
  passHosts: cfg.passHosts || [], from: cfg.from || "", until: cfg.until || "", timeZone: cfg.timeZone, defaultLanguage: cfg.defaultLanguage,
  sites: cfg.sites, copy: cfg.copy, notice: cfg.notice, services, scene: cfg.scene || {},
  ...(works ? { works: works.map(({ icon, ...w }) => ({ ...w, logo: logos.get(w.id) })) } : {}),
  ...(site ? { platform: site } : {}),
  ...(works ? { font } : {}),
};
writeFileSync("dist/config.json", JSON.stringify(out, null, 2) + "\n");
if (works) writeFonts("dist/assets");
else rmSync("dist/assets", { recursive: true, force: true });
writeFileSync("dist/scene.entry.js", `import "../scene/${works ? "street" : "diorama"}.js";\n`);

const q = (s) => JSON.stringify(s);
const toml = `# Generated by scripts/configure.mjs from ${path} -- edit that file instead.
name = ${q(cfg.worker.name)}
main = "src/index.ts"
compatibility_date = ${q(cfg.worker.compatibilityDate || "2026-09-01")}
rules = [{ type = "Text", globs = ["**/*.html", "**/*.txt"], fallthrough = false }]
keep_vars = true

# The Worker stays on these routes. MAINTENANCE=on shows the page; anything else passes through.
routes = [
${cfg.routes.map((r) => `  { pattern = ${q(r.pattern)}, zone_name = ${q(r.zone)} },`).join("\n")}${site ? `\n  { pattern = ${q(site.host)}, custom_domain = true },` : ""}
]

[build]
command = "npm run build"

[vars]
MAINTENANCE_FROM = ${q(cfg.from || "")}
MAINTENANCE_UNTIL = ${q(cfg.until || "")}

[triggers]
crons = [${checks && site.kv ? '"* * * * *"' : ""}]
${works ? `
# The typeface. Its files are sent without starting the Worker, so they do not count as requests to it; everything else goes to the Worker.
[assets]
directory = "dist/assets"
run_worker_first = ["/*", "!/__maintenance/font/*"]
` : ""}${site?.kv ? `
[[kv_namespaces]]
binding = "STATUS"
id = ${q(site.kv)}
` : ""}`;
// left alone when nothing changes: `wrangler dev` watches it, and starts this script again each time it is written
if (!existsSync("wrangler.toml") || readFileSync("wrangler.toml", "utf8") !== toml) writeFileSync("wrangler.toml", toml);
console.log(`configured from ${resolve(path)}: ${cfg.routes.length} route(s), ${services.length} service icon(s), ${works ? `a square of ${works.length} service(s)` : "the tower"}`);
if (site) {
  console.log(`status page: https://${site.host} (${checks} service(s) checked every minute${checks && !site.kv ? ", once platform.kv is set" : ""})`);
  if (!site.kv) console.log("  platform.kv is not set: no announcements and no checks yet");
  if (site.redirect) console.log("  while maintenance is on, page visits to the routes are sent there");
  if (!site.access) console.log("  platform.access is not set: /admin lets nobody in yet");
}
