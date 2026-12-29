// Renders README pictures of the scene from dist/preview.html in headless Chrome:
//   frames/NN-<progress>-<season>.png   the build from an empty site to the finished block,
//                                       one season per quarter (spring, summer, autumn, winter)
//   frames/screenshot.png               the full page, part-way through the build
// or, with CAPTURE_PAGE=street and the previews of the status page on each kind of day
// (npm run preview -- <platform.host> <language> calm|soon|work|down):
//   frames/street-<name>.png            the first screen, the open tray, a notice board, a phone
// Run after `npm run build && npm run preview`. Needs Playwright and an installed
// Chrome (the GitHub runner has one); .github/workflows/capture.yml runs it.
// The GIF is put together from the frames afterwards (see the workflow).
import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdirSync, readFileSync } from "node:fs";

const W = Number(process.env.CAPTURE_WIDTH || 1280), H = Number(process.env.CAPTURE_HEIGHT || 720);
const STEPS = Number(process.env.CAPTURE_STEPS || 32); // frames from progress 0 to 2
// split the work over parallel jobs: this run takes every SHARDS-th frame from SHARD
const SHARDS = Number(process.env.CAPTURE_SHARDS || 1), SHARD = Number(process.env.CAPTURE_SHARD || 0);
const server = createServer((req, res) => {
  const [, file] = req.url.match(/^\/(preview(?:-\w+)?\.html)(?:\?|$)/) || [];
  if (!file) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(readFileSync(`dist/${file}`));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}/preview.html`;

const browser = await chromium.launch({
  channel: process.env.CAPTURE_CHANNEL || "chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on("console", (m) => { if (m.type() === "error") console.log("page error:", m.text()); });
page.on("pageerror", (e) => console.log("page exception:", e.stack || e.message));
mkdirSync("frames", { recursive: true });

// wait until the scene has drawn enough frames for the camera to settle on the new framing
async function settle(frames, minMs, tab = page) {
  const t0 = Date.now();
  await tab.waitForFunction(() => /\b(ready|live|off)\b/.test(document.documentElement.className));
  await tab.evaluate((n) => new Promise((ok) => { let k = 0; const step = () => (++k >= n ? ok() : requestAnimationFrame(step)); requestAnimationFrame(step); }), frames);
  const left = minMs - (Date.now() - t0);
  if (left > 0) await tab.waitForTimeout(left);
}

async function shot(query, file) {
  const t0 = Date.now();
  await page.goto(`${base}?${query}`, { waitUntil: "load" });
  await settle(55, 5000);
  await page.screenshot({ path: file });
  console.log(`${file}  ?${query}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

if (process.env.CAPTURE_PAGE === "street") { // the street page (one building for each service)
  const tag = process.env.CAPTURE_TAG ? `-${process.env.CAPTURE_TAG}` : "";
  let tab;
  const look = async (name, frames = 24) => { await settle(frames, 2500, tab); await tab.screenshot({ path: `frames/street${tag}-${name}.png` }); await apart(name); console.log(name); };
  // a new tab each time: the page remembers what the visitor was looking at. With still=1 the camera is there at once
  const open = async (day, query, width = W, height = H, scale = 1) => {
    await tab?.close(); tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    tab.on("console", (m) => { if (m.type() === "error" && !/about:blank|ERR_/.test(m.text())) console.log("page error:", m.text()); });
    tab.on("pageerror", (e) => { throw e; });
    await tab.goto(`${base.replace("preview.html", `preview-${day}.html`)}?${query}`, { waitUntil: "load" });
    const wide = await tab.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) console.log(`wider than the screen by ${wide}px`);
  };
  // nothing that can be pressed may lie on something else that can be pressed
  const apart = async (name) => { const over = await tab.evaluate(() => { const box = (q) => { const e = document.querySelector(q), r = e?.getBoundingClientRect(); return e && r.width && r.height && getComputedStyle(e).visibility !== "hidden" ? r : null; }, on = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; return [["#dock", ".zoom"], ["#every", ".zoom"], ["#rail", ".zoom"], ["#board .paper", ".zoom"], ["#say", "#tray"], ["#say", ".head"]].filter(([a, b]) => on(box(a), box(b))).map((x) => x.join(" and ")); }); if (over.length) throw new Error(`${name}: ${over.join(", ")} overlap`); };
  const id = (kind) => tab.evaluate((k) => document.querySelector(`.dock li:has(.t-${k})`).dataset.id, kind);
  const all = process.env.CAPTURE_SHOTS?.split(",").filter(Boolean), on = (name) => !all?.length || all.includes(name), P = [390, 844, 2];
  if (on("calm")) { await open("calm", "season=summer&still=1"); await look("calm"); }
  if (on("work")) { await open("work", "season=summer&still=1"); await look("work"); await tab.click("#every"); await tab.waitForTimeout(600); await look("list", 4); }
  if (on("down")) { await open("down", "season=summer&still=1"); await look("down"); const q = await id("down"); await open("down", `season=summer&still=1&from=${q}`); await look("down-board"); }
  if (on("soon")) { await open("soon", "season=winter&still=1"); await look("soon"); }
  if (on("board")) { // moving, as a visitor sees it: the whole square, then the way to the building, then its board
    await open("work", "season=summer"); const q = await id("run"); await open("work", `season=summer&from=${q}`);
    await tab.waitForSelector("#board:not([hidden])", { timeout: 60e3 }); await look("board", 45);
    await tab.click("#board .x"); await tab.waitForSelector("#board", { state: "hidden" }); await tab.click("#roll"); await tab.waitForSelector("#board:not([hidden])", { timeout: 60e3 });
  }
  if (on("phone")) {
    await open("calm", "season=summer&still=1", ...P); await look("phone-calm"); await tab.click("#every"); await tab.waitForTimeout(600); await look("phone-list", 4);
    await open("work", "season=summer&still=1", ...P); await look("phone-work"); const q = await id("run"); await open("work", `season=summer&still=1&from=${q}`, ...P); await look("phone-board");
    await open("down", "season=summer&still=1", ...P); await look("phone-down");
    await open("calm", "season=summer&still=1", 360, 640, 2); await tab.click("#every"); await tab.waitForTimeout(600); await look("small-list", 4);
  }
  if (await tab.evaluate(() => document.documentElement.classList.contains("off"))) throw new Error("the scene did not start");
  await browser.close(); server.close(); process.exit(0);
}

if (SHARD === 0) await shot("progress=0.6&season=spring&still=1", "frames/screenshot.png");
const SEASONS = ["spring", "summer", "autumn", "winter"];
// CAPTURE_PROGRESS="0.25,1.5" renders just those stages
const list = process.env.CAPTURE_PROGRESS ? process.env.CAPTURE_PROGRESS.split(",").map(Number) : Array.from({ length: STEPS + 1 }, (_, i) => (2 * i) / STEPS);
for (let i = SHARD; i < list.length; i += SHARDS) {
  const p = list[i], season = SEASONS[Math.min(3, Math.floor(p / 0.5))];
  await shot(`progress=${p.toFixed(4)}&season=${season}&still=1`, `frames/${String(i).padStart(2, "0")}-${p.toFixed(3)}-${season}.png`);
}

await browser.close();
server.close();
