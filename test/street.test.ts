import assert from "node:assert/strict";
import { test } from "node:test";
import { type Announcement, HOLD, needsOf, parseOverrides, resolveWorks, statusOf, stretch, textOf, type WorkConfig } from "../src/schedule.ts";
import { STREET_COPY, stepNames, streetCopy } from "../src/street-copy.ts";
import { boardOf, clockOf, dock, fill, headHtml, headOf, noteOf, notices, plain, rollItem, span, summaryOf, textFor, type View } from "../src/street-view.ts";
import { forget, readAll } from "../src/store.ts";

const T = (hm: string) => Date.parse(`2026-10-01T${hm}:00+09:00`), iso = (hm: string) => new Date(T(hm)).toISOString();
const steps = [10, 20, 30].map((minutes, i) => ({ name: `s${i + 1}`, minutes }));
const make = (works: WorkConfig[], more = {}) => resolveWorks({ works, lang: "zh", defaultLanguage: "en", stepNames: stepNames("zh"), ...more });
const one = (w: Partial<WorkConfig>, more = {}) => make([{ id: "a", name: "A", from: iso("01:00"), until: iso("02:00"), steps, ...w }], more)[0];

test("a service follows its own time and steps", () => {
  const w = one({});
  assert.deepEqual([statusOf(w, T("00:30")).status, statusOf(w, T("00:30")).left], ["wait", 30 * 60e3]);
  assert.equal(statusOf(w, T("01:05")).name, "s1");
  assert.equal(statusOf(w, T("01:10") + 1).name, "s2");
  const s = statusOf(w, T("01:45"));
  assert.deepEqual([s.status, s.name, s.left], ["run", "s3", 15 * 60e3]);
  assert.equal(s.x, 2.5);
});

test("time alone never finishes a service", () => {
  const s = statusOf(one({}), T("02:20"));
  assert.deepEqual([s.status, s.left, s.p], ["late", -20 * 60e3, HOLD]);
  assert.equal(statusOf(one({ done: true }), T("02:20")).p, 6);
});

test("a pinned step wins over the clock", () => {
  const s = statusOf(one({ step: 2, percent: 50 }), T("01:50"));
  assert.deepEqual([s.status, s.name, s.x], ["run", "s2", 1.5]);
  assert.equal(statusOf(one({ step: 2 }), T("02:01")).status, "late");
});

test("a service still being built needs no times, and does not take the page's", () => {
  const page = { from: iso("00:00"), until: iso("05:00") };
  const [dev, mnt] = make([{ id: "a", name: "A", state: "building", step: 3 }, { id: "b", name: "B" }], page);
  assert.deepEqual([dev.from, statusOf(dev, T("01:00")).status, statusOf(dev, T("01:00")).name], [null, "run", "立钢结构"]);
  assert.deepEqual([mnt.from, mnt.until], [T("00:00"), T("05:00")]);
  assert.equal(statusOf(make([{ id: "a", name: "A", state: "building" }])[0], T("01:00")).status, "wait");
});

test("MAINTENANCE_WORKS changes single services", () => {
  const o = parseOverrides("login=done, cpu=4; db+1h30m\nmy-api-15m, junk, x=, y+");
  assert.deepEqual(Object.fromEntries(o), { login: { done: true }, cpu: { step: 4, done: false }, db: { shift: 90 * 60e3 }, "my-api": { shift: -15 * 60e3 } });
  assert.equal(one({}, { overrides: "a=done" }).done, true);
  assert.equal(one({ done: true }, { overrides: "a=2" }).done, false); // back to work
  assert.equal(one({}, { overrides: "a+30m" }).until, T("02:30"));
  assert.equal(one({}, { overrides: "a=99" }).step, 3); // never past the last step
  assert.ok(one({}, { overrides: "a-5h" }).until! > T("01:00")); // never before the start
});

test("texts by language", () => {
  const t = { en: "Orders", zh: "订单", "zh-TW": "訂單" };
  assert.deepEqual(["zh-TW", "zh-HK", "en-US", "fr"].map((l) => textOf(t, l, "en")), ["訂單", "订单", "Orders", "Orders"]);
  assert.equal(textOf("Orders", "zh", "en"), "Orders");
});

test("a finished building still waits for the tunnel and its own halls", () => {
  const time = { from: iso("01:00"), until: iso("02:00") };
  const works = make([{ id: "n", name: "N", model: "network", ...time }, { id: "db", name: "D", model: "room", ...time }, { id: "cpu", name: "C", model: "room", ...time, done: true }, { id: "a", name: "A", uses: ["cpu"], ...time, done: true }, { id: "b", name: "B", ...time, done: true }]);
  assert.deepEqual(needsOf(works, works[3], T("01:30")).map((w) => w.id), ["n"]);
  assert.deepEqual(needsOf(works, works[4], T("01:30")).map((w) => w.id), ["n", "db"]);
  assert.equal(noteOf(works, works[4], statusOf(works[4], T("01:30")), T("01:30"), streetCopy("zh"), clockOf("Asia/Tokyo")), "等N、D");
});

test("the planned stretch, for the preview", () => {
  assert.deepEqual(stretch(make([{ id: "a", name: "A", from: iso("01:00"), until: iso("02:00") }, { id: "b", name: "B", from: iso("03:00"), until: iso("04:00") }])), [T("01:00"), T("04:00")]);
  assert.equal(stretch(make([{ id: "a", name: "A", state: "building" }])), null);
});

const plan = (more: Partial<Announcement> = {}): Announcement => ({ id: "p1", work: "a", kind: "plan", text: "换证书", from: iso("01:00"), until: iso("02:00"), ...more });

test("at the platform's own address a service without a plan is fine, and the config's times wait for the switch", () => {
  const live = { live: true, open: false, now: T("01:30") };
  assert.equal(statusOf(one({}, live), T("01:30")).status, "ok");
  assert.equal(statusOf(one({}, { ...live, open: true }), T("01:30")).status, "run");
  assert.equal(statusOf(one({}, { ...live, overrides: "a=2" }), T("01:30")).status, "ok");
  assert.equal(statusOf(one({ state: "building", from: undefined, until: undefined, step: 2 }, live), T("01:30")).status, "run"); // what is being built is always shown
});

test("an announcement: planned, under way, overdue, done, forgotten", () => {
  const at = (hm: string, list = [plan()]) => { const now = T(hm), w = one({}, { live: true, open: false, announcements: list, now }); return [statusOf(w, now).status, w.content]; };
  assert.deepEqual(at("00:30"), ["wait", "换证书"]);
  assert.deepEqual(at("01:30"), ["run", "换证书"]);
  assert.deepEqual(at("02:10"), ["late", "换证书"]);
  const over = [plan({ done: iso("01:50") })];
  assert.deepEqual(at("02:10", over), ["done", "换证书"]);
  const w = one({}, { live: true, open: false, announcements: over, now: T("02:10") + 2 * 864e5 });
  assert.equal(statusOf(w, T("02:10") + 2 * 864e5).status, "ok");
  assert.equal(at("01:30", [plan({ done: iso("01:20") }), plan({ id: "p2", text: "下一次", from: iso("03:00"), until: iso("04:00") })])[1], "下一次");
});

test("out of order: by the checks or by the operator, but not while it is being worked on", () => {
  const checks = { a: { miss: 3, first: T("01:10"), down: T("01:10") } }, base = { live: true, open: false, now: T("01:30"), checks };
  const w = one({ check: "https://a.example/" }, base), s = statusOf(w, T("01:30")), zh = streetCopy("zh");
  assert.deepEqual([s.status, w.down, w.checked, textFor(w, s, zh)], ["down", T("01:10"), true, zh.downText]);
  assert.equal(noteOf([w], w, s, T("01:30"), zh, clockOf("Asia/Tokyo")), "故障中，已经 20 分钟");
  assert.equal(statusOf(one({}, { ...base, announcements: [plan()] }), T("01:30")).status, "run");
  const told = one({}, { ...base, checks: {}, announcements: [plan({ kind: "fault", text: "正在抢修", from: iso("01:20"), until: undefined })] });
  assert.deepEqual([statusOf(told, T("01:30")).status, textFor(told, statusOf(told, T("01:30")), zh), told.checked], ["down", "正在抢修", false]);
  assert.equal(statusOf(one({}, { ...base, live: false, open: true, now: T("03:00") }), T("00:30")).status, "wait"); // without `platform` nothing changes
});

test("the headline follows what is going on, service by service", () => {
  const ja = streetCopy("ja"), names: WorkConfig[] = [{ id: "a", name: "ログイン" }, { id: "b", name: "検索" }];
  const head = (hm: string, announcements: Announcement[] = [], more: Partial<View> = {}, works = names) => { const h = headOf({ works: make(works, { live: true, open: false, announcements, now: T(hm) }), now: T(hm), copy: ja, timeZone: "Asia/Tokyo", ...more }); return [h.kind, plain(h.title), plain(h.sub)]; };
  assert.deepEqual(head("01:30"), ["ok", "2 件すべて正常に稼働中です", "予定されているメンテナンスはありません。"]);
  assert.deepEqual(head("01:30", [], {}, names.slice(0, 1))[1], "ログインは正常に稼働中です");
  assert.deepEqual(head("00:30", [plan()]), ["ok", "2 件すべて正常に稼働中です", "1:00 からログインのメンテナンスを予定しています。"]);
  assert.deepEqual(head("01:30", [plan()]), ["run", "ログインはメンテナンス中です", "2:00 ごろ終わる予定です。ほかの 1 件は使えます。"]);
  assert.deepEqual(head("02:30", [plan()]), ["run", "ログインはメンテナンス中です", "予定より長引いています。ほかの 1 件は使えます。"]);
  assert.deepEqual(head("01:30", [plan(), plan({ id: "p2", work: "b", until: iso("02:40") })]), ["run", "2 件のサービスがメンテナンス中です", "2:40 ごろ終わる予定です。"]);
  const fault = plan({ id: "f", kind: "fault", text: "復旧作業中です。", from: iso("01:20"), until: undefined });
  assert.deepEqual(head("01:30", [fault]), ["down", "ログインに障害が発生しています", "1:20 からつながりにくくなっています。ほかの 1 件は使えます。"]);
  assert.equal(head("01:30", [plan({ work: "b" }), fault])[0], "down"); // an outage comes first
  assert.equal(head("01:30", [], { unknown: true })[1], ja.unknownTitle);
  assert.deepEqual(head("01:30", [], {}, [{ ...names[0], state: "building" }, names[1]])[1], "検索は正常に稼働中です"); // what is not there yet is not counted
});

test("while the platform as a whole is closed, no service is called available", () => {
  const ja = streetCopy("ja"), at = (hm: string) => { const h = headOf({ works: make([{ id: "a", name: "A", from: iso("01:00"), until: iso("02:00") }, { id: "b", name: "B", from: iso("03:00"), until: iso("04:00") }]), now: T(hm), copy: ja, timeZone: "Asia/Tokyo", headline: "ただいま\nメンテナンス中です" }); return [h.kind, h.title, plain(h.sub)]; };
  assert.deepEqual(at("01:30"), ["run", ["A は", "メンテナンス中です"], "4:00 ごろ終わる予定です。1 件が工事中、1 件が開始前。"]);
  assert.deepEqual(at("00:30"), ["run", ["ただいま", "メンテナンス中です"], "2 件が開始前。"]); // nobody is at work: the operator's own words
});

test("sentences flow as one text where a language has spaces", () => {
  const works = make([{ id: "a", name: "Sign-in" }, { id: "b", name: "Search" }], { live: true, open: false, announcements: [plan()], now: T("01:30") }), v = { works, now: T("01:30"), copy: streetCopy("en"), timeZone: "Asia/Tokyo" };
  assert.deepEqual(headOf(v).sub, ["It should be over by about 2:00. Other services available: 1."]);
  const ja = streetCopy("ja").workOne;
  assert.deepEqual([fill(ja, { x: "lifelog" }), fill(ja, { x: "検索" }), fill("{n} 件", { n: 8 }), fill(" {n} ", { x: 1 })], ["lifelog は|メンテナンス中です", "検索は|メンテナンス中です", "8 件", " {n} "]);
  const two = headHtml({ kind: "ok", title: ["8 件", "正常"], sub: [] }), one = headHtml({ kind: "wait", title: ["不明"], sub: [] });
  assert.ok(two.includes('<span>8\u2009件</span></span> <span class="what"><span>正常</span></span></h1>') && one.includes('</svg></span><span class="what"><span>不明</span>'));
  for (const lang of ["ja", "en", "zh", "zh-Hant", "ko", "es", "fr", "de"]) { const c = streetCopy(lang); for (const s of [c.okAll, c.okOne, c.workOne, c.workMany, c.downTitle, c.downMany]) assert.ok(s.split("|").length > 1, s); } // whom it is about, then what is true
});

test("the notice board of one service, and the visitor it has sent here", () => {
  const base = { live: true, open: false }, zh = streetCopy("zh"), q: WorkConfig[] = [{ id: "a", name: "登录", url: "https://login.example.com/", ground: "#112233", logo: { src: "data:image/png;base64,AA==", soft: true } }, { id: "b", name: "搜索" }];
  const board = (hm: string, announcements: Announcement[], came = false, id = 0) => { const now = T(hm), works = make(q, { ...base, announcements, now }); return boardOf({ works, now, copy: zh, timeZone: "Asia/Tokyo" }, works[id], came); };
  const run = board("01:30", [plan()], true);
  for (const part of ["b-run", "正在维护", "换证书", "2:00 左右", "还有 30 分钟", "1:00 到 2:00", "恢复后会自动回到登录。", "background:#112233", 'class="soft"']) assert.ok(run.includes(part), part);
  assert.ok(!run.includes('class="go"') && !board("01:30", [plan()]).includes("自动回到"));
  const back = board("01:55", [plan({ done: iso("01:50") })], true);
  assert.ok(back.includes("b-ok") && back.includes("已恢复") && back.includes('class="go" href="https://login.example.com/"'));
  assert.ok(!board("01:55", [], true, 1).includes('class="go"')); // no address in the config: no way back
  const down = board("01:30", [plan({ kind: "fault", text: "在抢修", from: iso("01:10"), until: undefined })]);
  assert.ok(down.includes("b-down") && down.includes("在抢修") && down.includes("已过 20 分钟") && down.includes("正在抢修"));
  assert.ok(board("00:30", [plan()]).includes("施工预告") && board("01:30", [], false, 1).includes("没有故障报告"));
});

test("words", () => {
  const zh = streetCopy("zh"), works = make([{ id: "a", name: "A", from: iso("01:00"), until: iso("02:00") }, { id: "b", name: "B", from: iso("03:00"), until: iso("04:00") }]);
  assert.deepEqual([span(110 * 60e3, zh), span(20 * 60e3, zh), span(3 * 864e5 + 2 * 3600e3, zh), span(3600e3, streetCopy("en"))], ["1 小时 50 分钟", "20 分钟", "3 天 2 小时", "1 h"]);
  assert.equal(summaryOf(works, T("01:30"), zh), "1 个服务在施工，1 个还没开始");
  const keys = Object.keys(STREET_COPY.en).sort();
  for (const [lang, c] of Object.entries(STREET_COPY)) {
    assert.deepEqual(Object.keys(c).sort(), keys, lang);
    for (const m of ["building", "room", "network"] as const) for (const s of ["maintenance", "building"] as const) assert.equal(stepNames(lang)(m, s).length, 6, `${lang} ${m} ${s}`);
  }
  assert.equal(streetCopy("pt-BR").all, STREET_COPY.en.all);
  assert.equal(streetCopy("zh-TW").all, STREET_COPY["zh-TW"].all);
});

test("what the operator writes is escaped everywhere", () => {
  const bad = '<img src=x onerror="1">', view = { works: [one({ name: bad, content: bad })], now: T("01:30"), copy: streetCopy("en"), timeZone: "Asia/Tokyo", past: [{ work: "a", text: bad, from: T("00:10"), until: T("00:20") }] } satisfies View;
  for (const html of [dock(view), notices(view), headHtml(headOf(view)), boardOf(view, view.works[0], true), rollItem(view, view.works[0])]) assert.ok(!html.includes("<img src=x") && html.includes("&lt;img"));
  assert.ok(notices(view).includes("1:00 – 2:00") && notices(view).includes(streetCopy("en").past));
});

test("a store that something else fills reads as unknown once it falls silent", async () => {
  const now = Date.UTC(2026, 0, 1), at = now - 20 * 60e3;
  const kv = { get: async (key: string) => (key === "checks" ? { rev: at, at, services: { a: { miss: 3, first: at, down: at } }, past: [] } : null), put: async () => {} };
  forget();
  assert.equal((await readAll(kv, now)).unknown, false);
  forget();
  const silent = await readAll(kv, now, 15);
  assert.equal(silent.unknown, true);
  assert.deepEqual(silent.checks.services, {});
});
