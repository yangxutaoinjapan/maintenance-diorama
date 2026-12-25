// The icons a service can carry in the row under the square: 24x24, drawn as
// lines. `icon` in the config names one of these, or a Simple Icons slug
// (https://simpleicons.org). Without it: the glyph with the service's own id,
// else the one for its model.
export const GLYPHS = {
  building: '<path d="M5 21V5.4L13 3v18M13 8.5l6 2V21M3 21h18M8 8.5h2M8 12.5h2M8 16.5h2M16 14h.8M16 17.4h.8"/>',
  app: '<rect x="6.5" y="3" width="11" height="18" rx="2.4"/><path d="M10.5 17.8h3"/>',
  web: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c5 5 5 12.2 0 17.2M12 3.4c-5 5-5 12.2 0 17.2"/>',
  login: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M17.5 12v3.4M20.6 12v2.4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.4 20.4c.8-4 3.8-6 7.6-6s6.8 2 7.6 6"/>',
  orders: '<rect x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="M3 10h18M6.5 14.6h4"/>',
  shop: '<path d="M5.4 8.4h13.2l1 12H4.4z"/><path d="M8.6 10.6V7.2a3.4 3.4 0 0 1 6.8 0v3.4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.4 5.4"/>',
  support: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M20 17c0 2.4-2.6 3.6-5.6 3.6"/><rect x="3" y="13" width="4" height="6" rx="1.6"/><rect x="17" y="13" width="4" height="6" rx="1.6"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="m4.4 7.6 7.6 6 7.6-6"/>',
  chat: '<path d="M4 5.5h16v11h-8.4L7.4 20.4v-3.9H4z"/><path d="M8 9.6h8M8 12.6h5"/>',
  bell: '<path d="M6 16.5v-5.7a6 6 0 0 1 12 0v5.7l1.6 1.7H4.4zM10 20.8h4"/>',
  files: '<path d="M6 3.5h8l4.5 4.5v12.5H6zM14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
  video: '<rect x="3" y="6" width="12.5" height="12" rx="2.4"/><path d="m15.5 10.6 5.5-3v8.8l-5.5-3"/>',
  learn: '<path d="M2.6 9 12 4.6 21.4 9 12 13.4zM6.6 11v5c1.6 1.5 3.4 2.2 5.4 2.2s3.8-.7 5.4-2.2v-5M21.4 9v5.6"/>',
  chart: '<path d="M4 4v16h16.5M8 16.5v-4M12 16.5V7.5M16 16.5v-6.5"/>',
  code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.6 5l-3.2 14"/>',
  shield: '<path d="M12 3.2 19 6v5.4c0 4.4-2.8 7.6-7 9.4-4.2-1.8-7-5-7-9.4V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.4"/>',
  network: '<circle cx="12" cy="5" r="2.4"/><circle cx="5" cy="18.4" r="2.4"/><circle cx="19" cy="18.4" r="2.4"/><path d="M10.9 7.2 6.2 16.2M13.1 7.2l4.7 9M7.4 18.4h9.2"/>',
  database: '<ellipse cx="12" cy="5.6" rx="7.4" ry="2.8"/><path d="M4.6 5.6v12.8c0 1.5 3.3 2.8 7.4 2.8s7.4-1.3 7.4-2.8V5.6M4.6 12c0 1.5 3.3 2.8 7.4 2.8s7.4-1.3 7.4-2.8"/>',
  compute: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 2.8V6M14.5 2.8V6M9.5 18v3.2M14.5 18v3.2M2.8 9.5H6M2.8 14.5H6M18 9.5h3.2M18 14.5h3.2"/>',
};
const BY_MODEL = { building: "building", network: "network", room: "database" };

// what a service's icon becomes in dist/config.json; null when the name is unknown
export function iconOf(work, simple = {}) {
  const name = work.icon ?? (GLYPHS[work.id] ? work.id : BY_MODEL[work.model || "building"]);
  if (typeof name !== "string" || !name) return null;
  if (Object.hasOwn(GLYPHS, name)) return { svg: GLYPHS[name], fill: false };
  const si = simple[`si${name.charAt(0).toUpperCase()}${name.slice(1)}`];
  return si ? { svg: `<path d="${si.path}"/>`, fill: true } : null;
}
