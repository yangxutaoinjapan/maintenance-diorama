// The Worker itself, run in Node: esbuild's part (text imports, extensionless paths)
// is played by module hooks, and the built files by small stand-ins.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const example = JSON.parse(readFileSync(new URL("../maintenance.street.example.json", import.meta.url), "utf8"));
const config = { ...example, services: [] };
registerHooks({
  resolve(spec, context, next) {
    if (/dist\/(config\.json|scene\.bundle\.txt)$/.test(spec)) return { url: `stub:${spec}`, shortCircuit: true, format: "module" };
    if (spec.startsWith("./") && !/\.\w+$/.test(spec)) { const url = new URL(`${spec}.ts`, context.parentURL); if (existsSync(url)) return next(url.href, context); }
    return next(spec, context);
  },
  load(url, context, next) {
    if (url.startsWith("stub:")) return { format: "module", source: url.endsWith("json") ? "export default globalThis.CONFIG" : 'export default "scene"', shortCircuit: true };
    if (url.endsWith(".html")) return { format: "module", source: `export default ${JSON.stringify(readFileSync(fileURLToPath(url), "utf8"))}`, shortCircuit: true };
    return next(url, context);
  },
});
globalThis.CONFIG = config;
const worker = (await import("../src/index.ts")).default;
const get = (path = "/", env = {}, headers = {}) => worker.fetch(new Request(`https://example.com${path}`, { headers }), { MAINTENANCE: "on", ...env });
const withConfig = async (change, run) => { const was = { ...config }; Object.assign(config, change); try { await run(); } finally { for (const k in config) delete config[k]; Object.assign(config, was); } };

test("works turn the page into the street", async () => {
  const r = await get("/", {}, { "accept-language": "zh-CN" }), html = await r.text();
  assert.equal(r.status, 503);
  assert.ok(Number(r.headers.get("retry-after")) >= 60);
  assert.ok(html.includes('data-id="orders"') && html.includes("订单支付") && html.includes('lang="zh"'));
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(html), "a placeholder was left in the page");
});

test("without works it is the tower, as before", () => withConfig({ works: undefined }, async () => {
  const html = await (await get()).text();
  assert.ok(html.includes('id="tl-line"') && !html.includes('id="plan"'));
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(html));
}));

test("MAINTENANCE_WORKS reaches the page", async () => {
  const works = (html) => JSON.parse(html.match(/window\.MAINTENANCE=(\{.*?\});<\/script>/s)[1]).works;
  const w = works(await (await get("/", { MAINTENANCE_WORKS: "app=done, db=4" })).text());
  assert.equal(w.find((x) => x.id === "app").done, true);
  assert.equal(w.find((x) => x.id === "db").step, 4);
});

test("only services still being built: an ordinary page, but no API", () => withConfig({ works: config.works.map(({ id, name }) => ({ id, name, state: "building", step: 2 })) }, async () => {
  const r = await get();
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("retry-after"), null);
  assert.equal(r.headers.get("x-robots-tag"), "noindex");
  assert.equal((await get("/api/x")).status, 503);
}));

test("off means off", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response("origin");
  try { assert.equal(await (await get("/", { MAINTENANCE: "off" })).text(), "origin"); } finally { globalThis.fetch = real; }
});
