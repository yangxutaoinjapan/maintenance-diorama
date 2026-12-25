// Renders the real page (src/render.ts) for one host and language with the
// scene inlined, as a single HTML file you can open without the Worker.
//   node scripts/preview.mjs [host] [accept-language]   -> dist/preview.html
// With the host of `platform` it is the status page on an ordinary day.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";

const config = JSON.parse(readFileSync("dist/config.json", "utf8"));
const host = process.argv[2] || config.sites[0].hosts[0].replace(/^\*\./, "");
const lang = process.argv[3] || config.defaultLanguage;

const r = await build({ entryPoints: ["src/render.ts"], bundle: true, format: "esm", platform: "node", write: false, loader: { ".html": "text" }, logLevel: "warning" });
const { renderPage } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString("base64")}`);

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
const html = renderPage({ config, host, acceptLanguage: lang, until, from, sceneSrc: "__SCENE__", ...(host === config.platform?.host ? { open: false, live: "about:blank" } : {}) })
  .replace(/<meta http-equiv="refresh"[^>]*>\n/, "")
  .replace('<script type="module" src="__SCENE__"></script>', () => `<script type="module">${scene}</script>`);
writeFileSync("dist/preview.html", html);
console.log(`dist/preview.html (${host}, ${lang}) ${(html.length / 1024).toFixed(0)} KiB`);
