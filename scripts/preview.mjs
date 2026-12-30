// Renders the real page (src/render.ts) for one host and language with the
// scene inlined, as a single HTML file you can open without the Worker.
//   node scripts/preview.mjs [host] [accept-language] [day]   -> dist/preview.html
// With the host of `platform` it is the status page on an ordinary day; `day` shows it on
// another one, with made-up notices: soon, work or down -> dist/preview-<day>.html
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { inlineFonts } from "./fonts.mjs";

const config = JSON.parse(readFileSync("dist/config.json", "utf8"));
const host = process.argv[2] || config.sites[0].hosts[0].replace(/^\*\./, "");
const lang = process.argv[3] || config.defaultLanguage, day = process.argv[4] || "";
if (day && !["calm", "soon", "work", "down"].includes(day)) { console.error("day must be calm, soon, work or down"); process.exit(1); }

const r = await build({ entryPoints: ["src/render.ts"], bundle: true, format: "esm", platform: "node", write: false, loader: { ".html": "text" }, logLevel: "warning" });
const { fontSheet, pickLang, renderPage } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString("base64")}`);

// an 8-hour window that ends 5h42m from now, so the countdown has something
// to show and the tower is about a third built
const until = new Date(Date.now() + (5 * 60 + 42) * 60e3).toISOString();
const from = new Date(Date.now() - (2 * 60 + 18) * 60e3).toISOString();
// works with times of their own move along: now is a bit under a third into them, or
// where ?progress= says. Only the page is changed, dist/config.json stays as it is
if (config.works) {
  const times = config.works.flatMap((w) => [w.from, w.until].filter(Boolean).map((t) => Date.parse(t)));
  if (times.length) {
    const a = Math.min(...times), by = Math.round((Date.now() - (a + (Math.max(...times) - a) * 0.34)) / 300e3) * 300e3;
    const move = (t) => (typeof t === "string" && t ? new Date(Date.parse(t) + by).toISOString() : t);
    config.works = config.works.map((w) => ({ ...w, from: move(w.from), until: move(w.until), done: move(w.done) }));
  }
}
const scene = readFileSync("dist/scene.bundle.txt", "utf8").replace(/<\/script/gi, "<\\/script");
// what has been announced and what the checks have found, for the other days
function news() {
  const t = Date.now(), at = (m) => new Date(t + m * 60e3).toISOString(), houses = config.works.filter((w) => (w.model || "building") === "building" && w.state !== "building"), rooms = config.works.filter((w) => w.model === "room");
  const pick = (k) => houses[Math.min(houses.length - 1, k)] || config.works[0], plan = (w, a, b) => (w ? [{ id: `p-${w.id}`, work: w.id, kind: "plan", text: "", from: at(a), until: at(b) }] : []);
  const list = day === "soon" ? plan(pick(4), 70, 100) : day === "calm" ? [] : [...plan(pick(3), -60, 50), ...(day === "work" ? [...plan(rooms[0], -40, 30), ...plan(pick(4), 70, 100)] : [])];
  const out = day === "down" ? { [pick(0).id]: { miss: 3, first: t - 8 * 60e3, down: t - 8 * 60e3 } } : {};
  return { news: { rev: 1, list }, checks: { rev: 1, at: t, past: [], services: { ...Object.fromEntries(config.works.filter((w) => w.check).map((w) => [w.id, { miss: 0, first: null, down: null }])), ...out } }, unknown: false };
}
const html = renderPage({ config, host, acceptLanguage: lang, until, from, sceneSrc: "__SCENE__", ...(host === config.platform?.host ? { open: false, live: "about:blank", ...(day ? { known: news() } : {}) } : {}) })
  .replace(/<meta http-equiv="refresh"[^>]*>\n/, "")
  // the typeface goes into the file as well: the parts with the characters that any text of the page may need
  .replace(/<link rel="stylesheet" href="\/__maintenance\/font\/[^>]*>/, (_, at, page) => `<style>${inlineFonts(fontSheet(pickLang(config, lang)), page)}</style>`)
  .replace('<script type="module" src="__SCENE__"></script>', () => `<script type="module">${scene}</script>`);
const file = `dist/preview${day ? `-${day}` : ""}.html`;
writeFileSync(file, html);
console.log(`${file} (${host}, ${lang}) ${(html.length / 1024).toFixed(0)} KiB`);
