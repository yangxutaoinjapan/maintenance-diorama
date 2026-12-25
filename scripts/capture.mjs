// Renders README pictures of the scene from dist/preview.html in headless Chrome:
//   frames/NN-<progress>-<season>.png   the build from an empty site to the finished block,
//                                       one season per quarter (spring, summer, autumn, winter)
//   frames/screenshot.png               the full page, part-way through the build
// or, with CAPTURE_PAGE=street and a preview built from a config with works:
//   frames/street-<name>.png            the whole square, a notice board up close, a phone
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
const html = readFileSync("dist/preview.html");
const server = createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(html); });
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
  const look = async (name) => { await settle(60, 5000, tab); await tab.screenshot({ path: `frames/street${tag}-${name}.png` }); console.log(name); };
  // a new tab each time: the page remembers what the visitor was looking at
  const open = async (query, width = W, height = H) => {
    await tab?.close(); tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    tab.on("console", (m) => { if (m.type() === "error") console.log("page error:", m.text()); });
    tab.on("pageerror", (e) => { throw e; });
    await tab.goto(`${base}?${query}`, { waitUntil: "load" });
  };
  await open("season=spring&still=1"); await look("whole");
  await tab.click(".dock .run button >> nth=0"); await look("focus");
  await tab.click("#read"); await look("board");
  await open("season=winter&still=1&progress=0.8"); await look("late");
  await open("season=autumn&still=1", 390, 844); await look("phone");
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
