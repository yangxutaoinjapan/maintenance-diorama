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
// Hosts listed in passHosts (for example operator consoles behind an access
// proxy, or machine endpoints) are passed through even while maintenance is on.
import CONFIG from "../dist/config.json";
import SCENE from "../dist/scene.bundle.txt";
import type { Config } from "./config";
import { renderPage } from "./render";
import { resolveWorks } from "./schedule.ts";

export interface Env {
  MAINTENANCE?: string; // "on" serves the maintenance page; anything else passes through
  MAINTENANCE_FROM?: string; // ISO time the window started (drives how far the tower is built)
  MAINTENANCE_UNTIL?: string; // ISO time the window is expected to end
  MAINTENANCE_WORKS?: string; // changes to single services on the day, e.g. "login=done, cpu=4, db+30m"
}

const config = CONFIG as Config;
const SCENE_PATH = "/__maintenance/scene.js";

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if ((env.MAINTENANCE || "").trim().toLowerCase() !== "on") return fetch(req);
    const url = new URL(req.url);
    const host = url.hostname.toLowerCase();
    if (config.passHosts.map((h) => h.toLowerCase()).includes(host)) return fetch(req);
    if (url.pathname === SCENE_PATH) {
      return new Response(SCENE as string, {
        headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    }

    let until = env.MAINTENANCE_UNTIL || config.until;
    const from = env.MAINTENANCE_FROM || config.from;
    if (config.works?.length) { // each service has its own end: the page as a whole is over with the last of them
      const ends = resolveWorks({ works: config.works, lang: "", defaultLanguage: "", from, until, overrides: env.MAINTENANCE_WORKS, stepNames: () => [""] })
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
    const html = renderPage({
      config,
      host,
      acceptLanguage: req.headers.get("accept-language") || "",
      lang: url.searchParams.get("lang"),
      until: env.MAINTENANCE_UNTIL || config.until,
      from,
      works: env.MAINTENANCE_WORKS,
      sceneSrc: `${SCENE_PATH}?v=${(SCENE as string).length}`,
    });
    const type = { "content-type": "text/html; charset=utf-8" };
    if (building) {
      const { "retry-after": _, ...rest } = headers;
      return new Response(html, { headers: { ...rest, ...type } });
    }
    return new Response(html, { status: 503, headers: { ...headers, ...type } });
  },
};
