// The Worker itself, run in Node: esbuild's part (text imports, extensionless paths)
// is played by module hooks, and the built files by small stand-ins.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const example = JSON.parse(readFileSync(new URL("../maintenance.street.example.json", import.meta.url), "utf8"));
const { platform, ...plain } = example;
const { logoOf } = await import("../scripts/logos.mjs");
plain.works = plain.works.map(({ icon, ...w }) => ({ ...w, logo: logoOf(w) })); // as scripts/configure.mjs leaves them
const config = { ...plain, services: [] }; // most of it without the platform's own address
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
  assert.ok(html.includes('id="tl-line"') && !html.includes('id="dock"') && !html.includes("/__maintenance/font/"));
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

test("the logos come with the Worker, and an SVG cannot run anything", () => {
  assert.match(logoOf({ id: "a", name: "A", logo: "missing.svg" }).error, /not there/);
  assert.match(logoOf({ id: "a", name: "A", logo: "package.json" }).error, /must be an/);
  assert.match(logoOf({ id: "a", name: "A", icon: "no-such" }).error, /no icon/);
  const text = (m) => Buffer.from(m.src.split(",")[1], "base64").toString();
  assert.ok(text(logoOf({ id: "db", name: "D", model: "room" })).includes("#a98bff"));
  assert.ok(text(logoOf({ id: "x", name: { en: "Orders", ja: "注文" } })).includes(">O</text>"));
  assert.ok(text(logoOf({ id: "x", name: "<b>" })).includes(">&lt;</text>"));
  assert.ok(text(logoOf({ id: "x", name: "X", icon: "login" })).includes(">X</text>")); // a 3.0 config still builds
});

test("the logo's own address", async () => {
  const r = await get("/__maintenance/logo/app");
  assert.deepEqual([r.status, r.headers.get("content-type")], [200, "image/svg+xml"]);
  assert.match(r.headers.get("content-security-policy"), /default-src 'none'.*sandbox/);
  assert.ok((await r.text()).startsWith("<svg"));
  assert.equal((await get("/__maintenance/logo/nobody")).status, 404);
  assert.ok((await (await get()).text()).includes('src="/__maintenance/logo/app?v='));
});

test("the typeface: all of it only for Japanese", () => withConfig({ font: "1.2.3" }, async () => {
  const sheet = async (lang) => (await (await get("/", {}, { "accept-language": lang })).text()).match(/<link rel="stylesheet" href="\/__maintenance\/font\/(\w+)\.css\?v=1\.2\.3">/)?.[1];
  assert.deepEqual([await sheet("ja"), await sheet("en"), await sheet("zh-TW")], ["ja", "latin", "latin"]);
}));

test("with redirect, page visits go to the status page and programs still get their 503", () => withConfig({ platform: { ...platform, redirect: true } }, async () => {
  const at = (url, accept, env = {}, init = {}) => worker.fetch(new Request(url, { headers: { accept }, ...init }), { MAINTENANCE: "on", ...env });
  const r = await at("https://login.example.com/some/page?x=1", "text/html,*/*");
  assert.deepEqual([r.status, r.headers.get("location"), r.headers.get("cache-control")], [302, "https://status.example.com/?from=login", "no-store"]);
  assert.equal((await at("https://other.example.com/", "text/html")).headers.get("location"), "https://status.example.com/");
  assert.equal((await at("https://login.example.com/", "application/json")).status, 503);
  assert.equal((await at("https://login.example.com/api/x", "text/html")).status, 503);
  assert.equal((await at("https://login.example.com/logo.png", "image/*")).status, 503);
  const real = globalThis.fetch; globalThis.fetch = async () => new Response("origin");
  try { assert.equal(await (await at("https://login.example.com/", "text/html", { MAINTENANCE: "off" })).text(), "origin"); } finally { globalThis.fetch = real; }
}));

test("off means off", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response("origin");
  try { assert.equal(await (await get("/", { MAINTENANCE: "off" })).text(), "origin"); } finally { globalThis.fetch = real; }
});

// ---------- the platform's own address ----------
const { change, fromLocal } = await import("../src/admin.ts");
const { runChecks, tally } = await import("../src/checks.ts");
const { forget } = await import("../src/store.ts");
const kvOf = (data = {}) => ({ data, writes: 0, async get(k) { return this.data[k] ? JSON.parse(this.data[k]) : null; }, async put(k, v) { this.writes++; this.data[k] = v; } });
const status = (path = "/", env = {}, init = {}) => worker.fetch(new Request(`https://status.example.com${path}`, init), env);
const own = (more, run) => withConfig({ platform, ...more }, async () => { forget(); await run(); forget(); });

test("its own address is open while maintenance is off, and says that all is well", () => own({}, async () => {
  const r = await status("/", { STATUS: kvOf() }, { headers: { "accept-language": "zh" } }), html = await r.text();
  assert.equal(r.status, 200);
  assert.ok(html.includes("<span>8\u2009个服务</span></span> <span class=\"what\"><span>全部运行正常</span>") && html.includes("/__maintenance/page.json"));
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(html));
  assert.equal((await status("/somewhere", {})).status, 302);
  assert.equal((await status("/", {}, { method: "POST" })).status, 405);
  const s = await status("/__maintenance/status.json?lang=zh", {}), body = await s.json();
  assert.equal(s.headers.get("access-control-allow-origin"), "*");
  assert.deepEqual([body.status, body.services.length, body.services[0].status, body.services[0].text], ["ok", 8, "ok", undefined]);
}));

test("a store that does not answer is not reported as fine", () => own({}, async () => {
  const quiet = console.error; console.error = () => {};
  try { assert.equal((await (await status("/__maintenance/status.json", { STATUS: { get: async () => { throw new Error("down"); } } })).json()).status, "unknown"); } finally { console.error = quiet; }
}));

test("three misses in a row, one answer, and nothing written in between", () => own({}, async () => {
  const works = [{ id: "a", name: "A", check: "https://a.example/" }, { id: "b", name: "B" }], kv = kvOf(), t0 = Date.parse("2026-10-01T10:00:00Z");
  let up = true;
  const get = async () => { if (!up) throw new Error("no route"); return new Response("", { status: 200 }); }, minute = (m) => runChecks(works, kv, false, t0 + m * 60e3, get);
  await minute(0); await minute(1);
  assert.equal(kv.writes, 1);
  up = false;
  assert.equal((await minute(2)).services.a.down, null);
  assert.equal((await minute(3)).services.a.down, null);
  assert.equal((await minute(4)).services.a.down, t0 + 2 * 60e3);
  await minute(5); await minute(6);
  assert.equal(kv.writes, 4);
  up = true;
  const back = await minute(7);
  assert.deepEqual([back.services.a.down, back.past], [null, [{ work: "a", text: "", from: t0 + 2 * 60e3, until: t0 + 7 * 60e3 }]]);
  await minute(40);
  assert.equal(kv.writes, 6); // a sign of life every half hour
}));

test("a miss is no news while the service is being worked on, or when the answer is our own page", () => {
  const miss2 = { miss: 2, first: 1, down: null };
  assert.equal(tally(miss2, false, true, 5).miss, 0);
  assert.deepEqual(tally(miss2, null, false, 5), miss2);
  assert.equal(tally(miss2, false, false, 5).down, 1);
});

test("announcements: what is accepted and what is not", () => {
  const works = [{ id: "a" }, { id: "b" }], tz = "Asia/Tokyo", now = Date.parse("2026-10-01T00:00:00+09:00");
  const add = (list, more) => change(list, { do: "add", kind: "plan", work: "a", text: " 换  证书 ", from: "2026-10-01T02:00", minutes: 60, ...more }, works, tz, now, "x1");
  const [a] = add([], {});
  assert.deepEqual(a, { id: "x1", work: "a", kind: "plan", text: "换 证书", from: "2026-09-30T17:00:00.000Z", until: "2026-09-30T18:00:00.000Z" });
  assert.deepEqual([add([], { work: "z" }), add([], { text: "" }), add([], { text: "x".repeat(201) }), add([], { from: "soon" }), add([], { minutes: 1 }), add([], { from: "2026-09-30T20:00" })], ["work", "text", "text", "time", "long", "order"]);
  assert.equal(add([a], { from: "2026-10-01T02:30" }), "overlap");
  assert.equal(add([a], { from: "2026-10-01T03:00" }).length, 2);
  assert.equal(change([a], { do: "done", id: "x1" }, works, tz, now, ""), "gone"); // not begun yet
  assert.ok(change([a], { do: "done", id: "x1" }, works, tz, now + 3 * 3600e3, "")[0].done);
  assert.equal(change([a], { do: "more", id: "x1" }, works, tz, now, "")[0].until, "2026-09-30T18:30:00.000Z");
  assert.deepEqual(change([a], { do: "remove", id: "x1" }, works, tz, now, ""), []);
  const f = add([], { kind: "fault", text: "坏了" });
  assert.deepEqual([f[0].kind, add(f, { kind: "fault", text: "在修" }).map((x) => x.text)], ["fault", ["在修"]]);
  assert.equal(fromLocal("2026-03-29T12:00", "Europe/Berlin"), Date.parse("2026-03-29T10:00:00Z")); // the day the clocks change
  assert.equal(fromLocal("2026-02-31T12:00", tz), null);
});

// Cloudflare Access, played by a key of our own
const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const b64 = (x) => Buffer.from(typeof x === "string" ? x : new Uint8Array(x)).toString("base64url");
const token = async (claims = {}, head = {}) => {
  const body = `${b64(JSON.stringify({ alg: "RS256", kid: "k1", ...head }))}.${b64(JSON.stringify({ iss: "https://example.cloudflareaccess.com", aud: [platform.access.aud], exp: Date.now() / 1000 + 600, email: "ops@example.com", ...claims }))}`;
  return `${body}.${b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(body)))}`;
};
const withKeys = async (run) => {
  const real = globalThis.fetch, jwk = await crypto.subtle.exportKey("jwk", pair.publicKey), asked = [];
  globalThis.fetch = async (u) => { asked.push(String(u)); return Response.json({ keys: [{ ...jwk, kid: "k1" }] }); };
  try { await run(asked); } finally { globalThis.fetch = real; }
};
const post = (cmd, jwt, more = {}) => ({ method: "POST", body: JSON.stringify(cmd), headers: { "content-type": "application/json", origin: "https://status.example.com", "cf-access-jwt-assertion": jwt, ...more } });

test("the admin page lets in only what Cloudflare Access has signed for it", () => own({}, () => withKeys(async (asked) => {
  const env = { STATUS: kvOf() }, open = async (jwt) => (await status("/admin", env, { headers: jwt ? { "cf-access-jwt-assertion": jwt } : {} })).status;
  assert.equal(await open(), 403);
  const good = await token();
  assert.equal(await open(good), 200);
  assert.deepEqual(asked, ["https://example.cloudflareaccess.com/cdn-cgi/access/certs"]);
  const [h, , s] = good.split("."), forged = `${h}.${b64(JSON.stringify({ iss: "https://example.cloudflareaccess.com", aud: [platform.access.aud], exp: Date.now() / 1000 + 600, email: "me@example.com" }))}.${s}`;
  for (const bad of [forged, await token({ aud: ["another"] }), await token({ iss: "https://evil.cloudflareaccess.com" }), await token({ exp: Date.now() / 1000 - 5 }), await token({}, { alg: "none" }), await token({}, { kid: "k2" }), "a.b.c", "junk"]) assert.equal(await open(bad), 403);
  assert.equal((await worker.fetch(new Request("https://example.com/admin", { headers: { "cf-access-jwt-assertion": good } }), { MAINTENANCE: "on", ...env })).status, 503); // only at its own address
})));

test("without Access in the config the admin page is shut, whatever the token says", () => own({ platform: { host: platform.host, kv: platform.kv } }, () => withKeys(async () => {
  assert.equal((await status("/admin", { STATUS: kvOf() }, { headers: { "cf-access-jwt-assertion": await token() } })).status, 403);
})));

test("publishing: from the admin page to the page and the status API", () => own({}, () => withKeys(async () => {
  const env = { STATUS: kvOf() }, jwt = await token(), add = { do: "add", kind: "fault", work: "login", text: "登录在抢修", rev: 0 };
  assert.equal((await status("/admin", env, post(add, jwt, { origin: "https://evil.example" }))).status, 400);
  assert.equal((await status("/admin", env, post(add, "junk"))).status, 403);
  const r = await status("/admin", env, post(add, jwt)), { state } = await r.json();
  assert.deepEqual([r.status, state.rev, state.list[0].text], [200, 1, "登录在抢修"]);
  assert.equal((await status("/admin", env, post(add, jwt))).status, 409); // on top of a list it has not seen
  assert.equal((await status("/admin", env, post({ ...add, rev: 1, work: "nope" }, jwt))).status, 422);
  const api = await (await status("/__maintenance/status.json?lang=zh", env)).json(), login = api.services.find((x) => x.id === "login");
  assert.deepEqual([api.status, login.status, login.text], ["down", "down", "登录在抢修"]);
  assert.ok((await (await status("/", env, { headers: { "accept-language": "zh" } })).text()).includes("<span>登录</span></span> <span class=\"what\"><span>出现故障</span>"));
  assert.equal((await (await status("/__maintenance/page.json?lang=zh", env)).json()).works.find((w) => w.id === "login").fault, "登录在抢修");
  assert.equal((await status("/admin", env, post({ do: "done", id: state.list[0].id, rev: 1 }, jwt))).status, 200);
  assert.equal((await (await status("/__maintenance/status.json", env)).json()).status, "ok");
})));

test("a page the Worker writes loads only its own, and nobody may frame it", () => own({}, async () => {
  for (const r of [await get(), await status()]) {
    const csp = r.headers.get("content-security-policy"), html = await r.text(), nonce = csp.match(/'nonce-([a-f0-9]+)'/)[1];
    assert.ok(html.includes(`<script nonce="${nonce}">window.MAINTENANCE=`) && !html.includes("<script>"));
    assert.match(csp, /^default-src 'none';.*frame-ancestors 'none'$/);
    assert.deepEqual([r.headers.get("x-frame-options"), r.headers.get("referrer-policy")], ["DENY", "no-referrer"]);
  }
}));
