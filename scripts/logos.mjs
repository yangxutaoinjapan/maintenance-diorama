// The mark each service carries: in the bar at the foot of the square, in the list of
// all services and on the notice board. It stands bare on a dark picture, without a
// tile or a rim, so a drawing on a clear ground looks best.
//   logo   a picture file next to the config
//   icon   a Simple Icons slug (https://simpleicons.org), or "network", "database", "compute"
//   none   N, D or C for what is under the street, else the first letter of the name
import { existsSync, readFileSync } from "node:fs";
import { extname, resolve } from "node:path";

const TYPES = { ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };
const MAX = 100 * 1024;
const svg = (body, box = "5 5 90 90") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`;
const uri = (type, bytes) => `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
const drawn = (body, box) => ({ src: uri("image/svg+xml", svg(body, box)), soft: false });

const network = '<path d="M25 20V80M75 20V80" stroke="#fff" stroke-width="16" stroke-linecap="round"/><path d="M25 20 75 80" stroke="#4fc3ff" stroke-width="16" stroke-linecap="round"/>';
const database = '<path d="M17 14H50A35 25 0 0 1 79 32H17A3 3 0 0 1 14 29V17A3 3 0 0 1 17 14Z" fill="#fff"/><path d="M17 39.5H82.5A38 38 0 0 1 82.5 60.5H17A3 3 0 0 1 14 57.5V42.5A3 3 0 0 1 17 39.5Z" fill="#a98bff"/><path d="M17 68H79A35 25 0 0 1 50 86H17A3 3 0 0 1 14 83V71A3 3 0 0 1 17 68Z" fill="#fff"/>';
const compute = '<path d="M72 26A32.5 32.5 0 1 0 72 74" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/><rect x="41" y="39.5" width="21" height="21" rx="4" fill="#ff9a4d"/>';
export const MARKS = { network, database, compute };
const ALSO = { net: "network", db: "database", storage: "database", cpu: "compute", nodes: "compute" };
// names that `icon` took in 3.0; such a service now shows its first letter
const OLD = new Set("building app web login user orders shop search support mail chat bell files video learn chart code shield".split(" "));

// a PNG or WebP without any see-through parts, and every JPEG, brings its own ground
function hasGround(type, b) {
  if (type === "image/jpeg") return true;
  if (type === "image/png") return ![4, 6].includes(b[25]) && b.indexOf("tRNS", 0, "latin1") < 0;
  if (type === "image/webp") { const kind = b.toString("latin1", 12, 16); return kind === "VP8X" ? !(b[20] & 0x10) : kind === "VP8L" ? !(b[24] & 0x10) : true; }
  return false;
}
function read(file, dir) {
  const path = resolve(dir, file), type = TYPES[extname(path).toLowerCase()];
  if (!type) return { error: `logo "${file}" must be an .svg, .png, .webp or .jpg file` };
  if (!existsSync(path)) return { error: `logo "${file}" is not there (looked for ${path})` };
  const bytes = readFileSync(path);
  if (bytes.length > MAX) return { error: `logo "${file}" is ${Math.ceil(bytes.length / 1024)} KB, at most ${MAX / 1024} KB` };
  if (type === "image/svg+xml" && !/<svg[\s>]/i.test(bytes.toString("utf8"))) return { error: `logo "${file}" is not an SVG drawing` };
  return { src: uri(type, bytes), soft: hasGround(type, bytes) };
}

// one letter for all languages: from the English name when there is one, else from the default language
function letter(work, lang) {
  const n = work.name, name = typeof n === "string" ? n : n?.en ?? n?.[lang] ?? Object.values(n || {})[0] ?? "", c = ([...name.trim()][0] || work.id[0]).toUpperCase();
  const safe = c.replace(/[&<>]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[x]), tint = /^#[0-9a-f]{6}$/i.test(work.color || "") ? work.color : "#5fd4ff";
  return drawn(`<text x="47" y="78" text-anchor="middle" font-family="'Inter','Helvetica Neue',Arial,'Hiragino Sans','Noto Sans JP','PingFang SC','Microsoft YaHei',sans-serif" font-weight="800" font-size="${/[\u0000-\u024f]/.test(c) ? 84 : 72}" fill="#fff">${safe}</text><circle cx="83" cy="73" r="8" fill="${tint}"/>`);
}

// { src, soft } for dist/config.json, or { error }
export function logoOf(work, { dir = ".", simple = {}, lang = "en" } = {}) {
  if (work.logo !== undefined) return typeof work.logo === "string" && work.logo.trim() ? read(work.logo, dir) : { error: 'logo must be the name of a picture file, e.g. "logos/login.svg"' };
  if (work.icon !== undefined) {
    if (typeof work.icon === "string") {
      if (Object.hasOwn(MARKS, work.icon)) return drawn(MARKS[work.icon]);
      const si = simple[`si${work.icon.charAt(0).toUpperCase()}${work.icon.slice(1)}`];
      if (si) return drawn(`<path fill="#fff" d="${si.path}"/>`, "0 0 24 24");
      if (OLD.has(work.icon)) return letter(work, lang);
    }
    return { error: `no icon "${work.icon}": use ${Object.keys(MARKS).join(", ")}, a slug from https://simpleicons.org, or a picture file as logo` };
  }
  const id = work.id.toLowerCase(), known = work.model === "network" ? "network" : work.model === "room" ? (Object.hasOwn(MARKS, id) ? id : ALSO[id]) : undefined;
  return known ? drawn(MARKS[known]) : letter(work, lang);
}
