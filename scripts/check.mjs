// scratch: close-up checks of the curtain wall and the people
import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
const html = readFileSync("dist/preview.html");
const server = createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(html); });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}/preview.html`;
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
page.on("console", (m) => { if (m.type() === "error") console.log("page error:", m.text()); });
page.on("pageerror", (e) => console.log("page exception:", e.stack || e.message));
mkdirSync("frames", { recursive: true });
const shots = (process.env.SHOTS || "").split(";").filter(Boolean);
for (const [i, q] of shots.entries()) {
  const t0 = Date.now();
  await page.goto(`${base}?${q}`, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
  await page.evaluate((n) => new Promise((ok) => { let k = 0; const step = () => (++k >= n ? ok() : requestAnimationFrame(step)); requestAnimationFrame(step); }), 70);
  await page.waitForTimeout(3000);
  const f = `frames/${process.env.SHARD}-${i}.png`;
  await page.screenshot({ path: f });
  console.log(f, q, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
await browser.close(); server.close();
