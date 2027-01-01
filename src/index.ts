// Maintenance gate (Cloudflare Worker).
//
// The Worker stays deployed on the public hostnames' routes. The MAINTENANCE
// variable is the switch: "on" serves the full-screen maintenance page (503 +
// Retry-After) to every request, whatever state the origin is in -- the page
// comes from the edge, so it stays up while servers, the gateway or the tunnel
// are down. Anything else (including unset) passes every request through to
// the origin untouched. Flip it in the Cloudflare dashboard or with
// `npm run on` / `npm run off`.
//
// With `platform` in the config the same Worker also answers at an address of its
// own (say status.example.com), at all times: the state of every service, the
// announcements, a status API and the admin page. A Cron Trigger asks the services
// every minute whether they are there.
//
// With `platform.redirect` page visits are sent there while maintenance is on
// (302, ?from=<the service>), so that all notices are in one place. API requests
// still get their 503.
//
// Hosts listed in passHosts (for example operator consoles behind an access
// proxy, or machine endpoints) are passed through even while maintenance is on.
import CONFIG from "../dist/config.json";
import SCENE from "../dist/scene.bundle.txt";
import { admin } from "./admin.ts";
import { runChecks } from "./checks.ts";
import type { Config } from "./config";
import { pickLang, renderPage, streetData } from "./render";
import { resolveWorks } from "./schedule.ts";
import { statusJson } from "./status.ts";
import { type Store, readAll } from "./store.ts";

export interface Env {
  MAINTENANCE?: string; // "on" serves the maintenance page; anything else passes through
  MAINTENANCE_FROM?: string; // ISO time the window started (drives how far the tower is built)
  MAINTENANCE_UNTIL?: string; // ISO time the window is expected to end
  MAINTENANCE_WORKS?: string; // changes to single services on the day, e.g. "login=done, cpu=4, db+30m"
  STATUS?: Store; // KV namespace with the announcements and what the checks found
}

const config = CONFIG as Config;
const SCENE_PATH = "/__maintenance/scene.js", STATUS_PATH = "/__maintenance/status.json", PAGE_PATH = "/__maintenance/page.json", LOGO_PATH = "/__maintenance/logo/";

const isOn = (env: Env) => (env.MAINTENANCE || "").trim().toLowerCase() === "on";
const scene = () => new Response(SCENE as string, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" } });

// The logos are part of the Worker, like the scene: they are there while everything else is not.
const picture = new Map((config.works || []).flatMap((w) => (typeof w.logo === "object" ? [[w.id, w.logo.src] as const] : [])));
const stamp = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
const stamps = new Map([...picture].map(([id, src]) => [id, stamp(src)]));
const logoSrc = (id: string) => `${LOGO_PATH}${id}?v=${stamps.get(id)}`;
function logo(id: string): Response {
  const [, type, data] = picture.get(id)?.match(/^data:([^;,]+);base64,(.*)$/s) || [];
  if (!data) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  return new Response(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), {
    // an SVG opened by itself is a document: nothing in it may run
    headers: { "content-type": type, "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" },
  });
}
const sceneSrc = `${SCENE_PATH}?v=${(SCENE as string).length}`;

// A page the Worker writes itself loads only its own files and its own inline script, and nobody may frame it. Cloudflare
// copies the nonce onto the script it adds at the edge. A request passed to the origin keeps the origin's headers.
function guarded(body: string, status: number, headers: Record<string, string>): Response {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  return new Response(body.replace(/<script>/g, `<script nonce="${nonce}">`), {
    status,
    headers: {
      ...headers,
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": `default-src 'none'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
    },
  });
}

// The platform's own address. It never answers 503: the page itself is not what is down.
async function platformPage(req: Request, env: Env, url: URL): Promise<Response> {
  if (url.pathname === "/admin" || url.pathname === "/admin/") return admin(req, config, env.STATUS, isOn(env));
  const all = { "access-control-allow-origin": "*" };
  if (req.method === "OPTIONS" && url.pathname === STATUS_PATH) return new Response(null, { status: 204, headers: { ...all, "access-control-allow-methods": "GET, HEAD", "access-control-max-age": "86400" } });
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  if (url.pathname === SCENE_PATH) return scene();
  if (url.pathname.startsWith(LOGO_PATH)) return logo(url.pathname.slice(LOGO_PATH.length));
  const now = Date.now(), open = isOn(env), acceptLanguage = req.headers.get("accept-language") || "", lang = pickLang(config, acceptLanguage, url.searchParams.get("lang"));
  const from = env.MAINTENANCE_FROM || config.from, until = env.MAINTENANCE_UNTIL || config.until, known = () => readAll(env.STATUS, now, config.platform?.staleMinutes);
  if (url.pathname === STATUS_PATH) {
    const body = statusJson({ config, lang, known: await known(), open, from, until, overrides: env.MAINTENANCE_WORKS, now });
    return new Response(JSON.stringify(body), { headers: { ...all, "content-type": "application/json", "cache-control": "public, max-age=20" } });
  }
  if (url.pathname === PAGE_PATH) {
    const { copy: _, timeZone: __, now: ___, ...body } = streetData({ config, lang, from, until, works: env.MAINTENANCE_WORKS, known: await known(), open, now, logoSrc });
    return new Response(JSON.stringify(body), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  }
  if (url.pathname !== "/") return Response.redirect(new URL("/", url).href, 302);
  const html = renderPage({ config, host: url.hostname.toLowerCase(), acceptLanguage, lang, from, until, works: env.MAINTENANCE_WORKS, known: await known(), open, now, live: PAGE_PATH, logoSrc, sceneSrc });
  return guarded(html, 200, { "cache-control": "no-store", "x-robots-tag": "noindex" });
}

export default {
  // once a minute, when the config has something to check
  async scheduled(_event: unknown, env: Env): Promise<void> {
    if (config.works && env.STATUS) await runChecks(config.works, env.STATUS, isOn(env), Date.now());
  },

  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const host = url.hostname.toLowerCase();
    if (config.platform && config.works?.length && host === config.platform.host.toLowerCase()) return platformPage(req, env, url);
    if (!isOn(env)) return fetch(req);
    if (config.passHosts.map((h) => h.toLowerCase()).includes(host)) return fetch(req);
    if (url.pathname === SCENE_PATH) return scene();
    if (config.works?.length && url.pathname.startsWith(LOGO_PATH)) return logo(url.pathname.slice(LOGO_PATH.length));

    let until = env.MAINTENANCE_UNTIL || config.until;
    const from = env.MAINTENANCE_FROM || config.from;
    const now = Date.now(), known = config.platform ? await readAll(env.STATUS, now, config.platform.staleMinutes) : undefined;
    if (config.works?.length) { // each service has its own end: the page as a whole is over with the last of them
      const ends = resolveWorks({ works: config.works, lang: "", defaultLanguage: "", from, until, overrides: env.MAINTENANCE_WORKS, announcements: known?.news.list, now, stepNames: () => [""] })
        .filter((w) => !w.done && w.until !== null).map((w) => w.until!);
      if (ends.length) until = new Date(Math.max(...ends)).toISOString();
    }
    // nothing is down while every service is still being built: the page is then an ordinary page
    const building = !!config.works?.length && config.works.every((w) => w.state === "building");
    const retry = until ? Math.max(60, Math.min(3600, Math.round((new Date(until).getTime() - Date.now()) / 1000))) : 600;
    const headers = {
      "retry-after": String(isNaN(retry) ? 600 : retry),
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
      "x-maintenance": "1",
    };
    const wantsJson = url.pathname.startsWith("/api/") || (req.headers.get("accept") || "").includes("application/json");
    if (wantsJson || req.method !== "GET") {
      return new Response(JSON.stringify({ error: "maintenance", retryAfter: Number(headers["retry-after"]) }), {
        status: 503,
        headers: { ...headers, "content-type": "application/json" },
      });
    }
    if (config.platform?.redirect && config.works?.length && !building && (req.headers.get("accept") || "").includes("text/html")) {
      const to = new URL(`https://${config.platform.host}/`), from = config.works.find((w) => w.url && new URL(w.url).hostname.toLowerCase() === host);
      if (from) to.searchParams.set("from", from.id);
      return new Response(null, { status: 302, headers: { ...headers, location: to.href } });
    }
    const html = renderPage({
      config,
      host,
      acceptLanguage: req.headers.get("accept-language") || "",
      lang: url.searchParams.get("lang"),
      until: env.MAINTENANCE_UNTIL || config.until,
      from,
      works: env.MAINTENANCE_WORKS,
      known,
      now,
      logoSrc,
      sceneSrc,
    });
    if (building) {
      const { "retry-after": _, ...rest } = headers;
      return guarded(html, 200, rest);
    }
    return guarded(html, 503, headers);
  },
};
