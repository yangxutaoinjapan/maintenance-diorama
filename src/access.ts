// Cloudflare Access stands in front of the admin page. Access itself turns people
// away, but only if somebody has set it up, so the Worker checks the token that
// Access adds to every request it lets through. No token, no admin page.
export interface AccessConfig { team: string; aud: string }
interface Key extends JsonWebKey { kid: string }

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const part = (s: string) => JSON.parse(new TextDecoder().decode(bytes(s)));
const KEEP = 3600e3;
let cache: { team: string; at: number; keys: Key[] } | null = null;

async function keyOf(team: string, kid: string, now: number, get: typeof fetch): Promise<Key | undefined> {
  const find = () => cache?.team === team ? cache.keys.find((k) => k.kid === kid) : undefined;
  if (cache && now - cache.at < KEEP && find()) return find();
  if (cache?.team === team && now - cache.at < 60e3) return undefined; // an unknown key does not make it ask again and again
  const r = await get(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error(`Access keys: ${r.status}`);
  cache = { team, at: now, keys: ((await r.json()) as { keys: Key[] }).keys };
  return find();
}

// Who is signed in (an address, or the name of a service token); null when the token is not good for this page.
export async function whoIs(req: Request, access: AccessConfig | undefined, now = Date.now(), get: typeof fetch = fetch): Promise<string | null> {
  const token = req.headers.get("cf-access-jwt-assertion");
  if (!access?.team || !access.aud || !token) return null;
  try {
    const [h, p, sig, more] = token.split(".");
    if (!sig || more !== undefined) return null;
    const head = part(h), claims = part(p), sec = now / 1000;
    if (head.alg !== "RS256" || typeof head.kid !== "string") return null;
    if (claims.iss !== `https://${access.team}.cloudflareaccess.com`) return null;
    if (!(Array.isArray(claims.aud) ? claims.aud : [claims.aud]).includes(access.aud)) return null;
    if (typeof claims.exp !== "number" || claims.exp <= sec || (claims.nbf !== undefined && !(claims.nbf <= sec + 60))) return null;
    const jwk = await keyOf(access.team, head.kid, now, get);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(sig), new TextEncoder().encode(`${h}.${p}`)))) return null;
    return String(claims.email || claims.common_name || claims.sub || "?");
  } catch (e) { console.error("access:", e); return null; }
}
