import assert from "node:assert/strict";
import { test } from "node:test";
import { type Announcement, HOLD, needsOf, parseOverrides, resolveWorks, statusOf, stretch, textOf, type WorkConfig } from "../src/schedule.ts";
import { STREET_COPY, stepNames, streetCopy } from "../src/street-copy.ts";
import { clockOf, dock, headOf, noteOf, notices, span, summaryOf, textFor } from "../src/street-view.ts";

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

test("the headline says how the platform is", () => {
  const zh = streetCopy("zh"), names: WorkConfig[] = [{ id: "a", name: "登录" }, { id: "b", name: "搜索" }];
  const head = (hm: string, announcements: Announcement[] = [], more = {}) => headOf({ works: make(names, { live: true, open: false, announcements, now: T(hm) }), now: T(hm), copy: zh, timeZone: "Asia/Tokyo", ...more });
  assert.deepEqual(head("01:30"), ["一切正常", "目前没有安排维护。"]);
  assert.deepEqual(head("00:30", [plan()]), ["1:00 开始维护", "登录。开始前照常使用。"]);
  assert.deepEqual(head("01:30", [plan()]), ["系统维护中", "换证书。预计 2:00 全部结束。"]);
  assert.deepEqual(head("01:30", [plan({ kind: "fault", text: "正在抢修。" })]), ["登录暂时用不了", "正在抢修。其他 1 个服务可以使用。"]);
  assert.equal(head("01:30", [], { headline: "我们在维护" })[0], "我们在维护");
  assert.equal(head("01:30", [], { unknown: true })[0], zh.unknownTitle);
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

test("icons and notices escape what the operator writes", () => {
  const bad = '<img src=x onerror="1">', view = { works: [one({ name: bad, content: bad })], now: T("01:30"), copy: streetCopy("en"), timeZone: "Asia/Tokyo", past: [{ work: "a", text: bad, from: T("00:10"), until: T("00:20") }] };
  for (const html of [dock(view), notices(view)]) assert.ok(!html.includes("<img") && html.includes("&lt;img"));
  assert.ok(notices(view).includes("1:00 – 2:00") && notices(view).includes(streetCopy("en").past));
});
