import assert from "node:assert/strict";
import { test } from "node:test";
import { axisOf, HOLD, needsOf, parseOverrides, resolveWorks, segments, statusOf, textOf, type WorkConfig } from "../src/schedule.ts";
import { STREET_COPY, stepNames, streetCopy } from "../src/street-copy.ts";
import { barsOf, clockOf, noteOf, span, summaryOf, timetable } from "../src/street-view.ts";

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
  assert.equal(noteOf(works, works[4], statusOf(works[4], T("01:30")), T("01:30"), streetCopy("zh"), clockOf("Asia/Tokyo"), false), "等N、D");
});

test("the axis: at most seven marks, on local hours, longer once something runs over", () => {
  const w = one({ from: iso("00:15"), until: iso("05:20") }), tokyo = 9 * 3600e3, a = axisOf([w], T("01:00"), tokyo)!;
  assert.deepEqual([a.from, a.to, a.marks.length, a.dates], [T("00:00"), T("06:00"), 7, false]);
  assert.ok(axisOf([w], T("08:30"), tokyo)!.to >= T("08:30"));
  assert.equal(axisOf(make([{ id: "a", name: "A", state: "building" }]), 0), null);
  for (const days of [1, 3, 20, 90, 400]) assert.ok(axisOf([one({ until: new Date(T("01:00") + days * 864e5).toISOString() })], T("01:30"), tokyo)!.marks.length <= 8, `${days} days`);
});

test("bars: steps in proportion, an early end, a late one", () => {
  const w = one({}), axis = axisOf([w], T("01:30"), 0)!;
  assert.deepEqual(segments(w).map(([a, b]) => (b - a) / 60e3), [10, 20, 30]);
  assert.deepEqual(barsOf(w, statusOf(w, T("01:45")), T("01:45"), axis).map((b) => b.fill), [1, 1, 0.5]);
  const early = one({ done: iso("01:25") });
  assert.equal(barsOf(early, statusOf(early, T("01:45")), T("01:45"), axis).length, 2);
  assert.equal(barsOf(w, statusOf(w, T("02:20")), T("02:20"), axisOf([w], T("02:20"), 0)).at(-1)!.over, true);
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

test("the timetable escapes what the operator writes", () => {
  const html = timetable({ works: [one({ name: '<img src=x onerror="1">' })], now: T("01:30"), copy: streetCopy("en"), timeZone: "Asia/Tokyo" });
  assert.ok(!html.includes("<img") && html.includes("&lt;img"));
  assert.ok(html.includes("1:30"));
});
