// The page's typeface, LINE Seed JP (SIL Open Font License, from @fontsource/line-seed-jp).
// It is deployed with the Worker, as static files at the same address: no other site is asked,
// and it is there while everything else is not. The font comes in 120-odd parts, and a browser fetches only
// those with a character it has to show.
//   ja.css     all of it
//   latin.css  letters and figures, for the other languages: they have characters of their own
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const HOME = dirname(createRequire(import.meta.url).resolve("@fontsource/line-seed-jp/package.json"));
const WEIGHTS = [400, 700], LATIN = ["latin-ext", "latin"];
const { version } = JSON.parse(readFileSync(join(HOME, "package.json"), "utf8"));
const ranges = Object.entries(JSON.parse(readFileSync(join(HOME, "unicode.json"), "utf8"))).map(([key, range]) => ({ part: key.replace(/[[\]]/g, ""), range }));
const file = (part, weight) => join(HOME, "files", `line-seed-jp-${part}-${weight}-normal.woff2`);
const rule = (part, weight, range, src) => `@font-face{font-family:"LINE Seed JP";font-style:normal;font-weight:${weight};font-display:swap;src:url(${src}) format("woff2");unicode-range:${range}}`;
const partsFor = (sheet) => (sheet === "ja" ? ranges : ranges.filter((r) => LATIN.includes(r.part)));

export { version };

// the static files (dist/assets): all under /__maintenance/font/, and how long to keep them
export function writeFonts(assets) {
  const dir = join(assets, "__maintenance/font");
  mkdirSync(dir, { recursive: true });
  for (const { part } of ranges) for (const w of WEIGHTS) copyFileSync(file(part, w), join(dir, `${part}-${w}.woff2`));
  for (const sheet of ["ja", "latin"]) writeFileSync(join(dir, `${sheet}.css`), WEIGHTS.flatMap((w) => partsFor(sheet).map(({ part, range }) => rule(part, w, range, `${part}-${w}.woff2?v=${version}`))).join("\n") + "\n");
  writeFileSync(join(assets, "_headers"), "/__maintenance/font/*\n  Cache-Control: public, max-age=31536000, immutable\n"); // every address carries the version
  copyFileSync(join(HOME, "LICENSE"), join(dir, "LICENSE.txt"));
}

// the same for a single file (the preview): only the parts the text needs, inside the style sheet
export function inlineFonts(sheet, text) {
  const chars = [...new Set(text)].map((c) => c.codePointAt(0));
  const has = (range) => range.split(",").some((r) => { const [a, b = a] = r.trim().replace(/^U\+/i, "").split("-").map((x) => parseInt(x, 16)); return chars.some((c) => c >= a && c <= b); });
  return WEIGHTS.flatMap((w) => partsFor(sheet).filter((p) => has(p.range)).map(({ part, range }) => rule(part, w, range, `data:font/woff2;base64,${readFileSync(file(part, w)).toString("base64")}`))).join("\n");
}
