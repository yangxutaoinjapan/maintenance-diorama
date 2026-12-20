# maintenance-diorama

**English** · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

A cinematic maintenance page served from a Cloudflare Worker. The page is a
toon-shaded three.js diorama of a city block on a rainy night where a
40-floor office tower goes up as the maintenance window runs, framed like a
film still: your brand, a live clock, the expected end with a countdown, and a
strip of the services your platform runs.

![The tower going up from an empty site to the finished block, through the four seasons](docs/tower.gif)

![The full page, part-way through the build](docs/screenshot.png)

- **Served from the edge, switched by one variable.** The Worker stays on your
  routes. With `MAINTENANCE=on` every configured hostname gets the page (HTTP
  503 with `Retry-After`); otherwise requests pass straight through to your
  origin. Flip it from the Cloudflare dashboard in seconds. The page keeps
  working while your origin, gateway or tunnel is down.
- **One config file.** Hostnames, brands, languages, the end time, the time
  zone and the service icons all live in `maintenance.config.json`.
- **Multilingual.** Japanese, English, Simplified and Traditional Chinese,
  Korean, Spanish, French and German out of the box, picked from
  `Accept-Language`, switchable in the page (`?lang=`), and extensible in the
  config.
- **Built while you wait.** The tower rises floor by floor from the start of
  the window and tops out at the expected end. If the work runs over, the
  overtime finishes the block at the same pace: the cranes come down, the
  forecourt is laid, the old houses around it become parks, and the facade
  lights come on. As each place is finished, people come out to use it:
  office workers at the lobby, walkers on the pavements, children in the
  playground, umbrellas up in the rain and snow.
- **Alive, but calm.** Rain, climbing tower cranes, welding sparks, traffic and
  signals, and a four-season cycle (cherry blossom, summer rain, autumn
  leaves, snow). Drag to orbit, scroll to zoom.
- **Graceful.** The text is real HTML: it reads without WebGL or JavaScript,
  respects `prefers-reduced-motion`, and JSON clients and non-GET requests get
  a JSON 503.

## Quick start

Requires Node.js 22+ and a Cloudflare account with the zones you want to cover.

```bash
npm ci
cp maintenance.config.example.json maintenance.config.json   # then edit it
npm run build && npm run preview    # dist/preview.html, open it in a browser
npx wrangler login
npm run off                         # install the Worker, passing traffic through
npm run on                          # maintenance ON for every configured route
npm run off                         # maintenance OFF
```

## Switching maintenance on and off

The switch is the Worker variable `MAINTENANCE`: `on` shows the page, anything
else (including unset) passes every request through untouched.

- **Dashboard:** Workers & Pages → your Worker → Settings → Variables and
  Secrets → set `MAINTENANCE` to `on` or `off` → Deploy. It takes effect within
  seconds; no terminal needed.
- **CLI:** `npm run on` / `npm run off`.

The generated `wrangler.toml` sets `keep_vars = true`, so a plain
`npm run deploy` (for example after editing the config) keeps whatever state
the dashboard is in. `npm run remove` deletes the Worker and its routes.

Because the Worker stays on the routes, every request to those hostnames runs
it, including when maintenance is off, and counts against your Workers request
quota (100,000 a day on the Free plan). Pass-through costs well under a
millisecond of CPU. If you are near the quota, set the routes' failure mode to
*fail open* in the dashboard so that traffic over the limit goes straight to
the origin.

`maintenance.config.json` is ignored by Git. To keep it somewhere else, point
`MAINTENANCE_CONFIG` at it:

```bash
MAINTENANCE_CONFIG=../ops/maintenance.config.json npm run on
```

`npm run build` generates `wrangler.toml` from the config; edit the config, not
the generated file.

## Configuration

| Key | Meaning |
|---|---|
| `worker.name` | Worker script name |
| `routes` | `[{ pattern, zone }]` Worker routes: the hostnames the switch covers |
| `passHosts` | Hostnames that bypass the page, e.g. an admin console behind an access proxy |
| `from` | Optional start, ISO 8601 (UTC); the tower is built from `from` to `until`. Without it, each visitor's tower starts when they first open the page, but never later than an hour before `until`, so a late visitor may find it part-built |
| `until` | Expected end, ISO 8601 (UTC); drives the countdown, `Retry-After` and when the tower tops out |
| `timeZone` | `{ id, label }`, e.g. `{ "id": "Asia/Tokyo", "label": "JST" }` for the clock and dates |
| `defaultLanguage` | Language used when the visitor's language is not configured |
| `sites` | `[{ hosts, brand }]`: the brand shown for each host (`*.example.com` wildcards) |
| `copy` | Page text per language: `label`, `title`, `status`, `eyebrow`, `headline` (`\n` = line break), `body`, `etaLabel` (`{tz}`), `soon`, `left`, `services`, `hint` |
| `notice` | Text of the notice board at the street corner: `title`, `subject`, `lines`, `eta`, `etaUnknown`, `owner`, `site`; `{brand}` and `{end}` are filled in. `address` is accepted but no longer shown (it was the street plate in 1.x) |
| `services` | `[{ icon, name }]`, where `icon` is a [Simple Icons](https://simpleicons.org) slug |

To add a language, add an entry to `copy` keyed by its BCP 47 tag (`pt-BR`,
`it`, ...). Dates use built-in formats for ja, zh, ko and en and
`Intl.DateTimeFormat` for everything else.

The notice board in the scene stays Japanese by design: the block is a Japanese
city block, with old wooden houses and shops around the building site. Change
`notice` to write your own.

The expected end can also be moved without editing the config by setting the
Worker variable `MAINTENANCE_UNTIL`, and the start by `MAINTENANCE_FROM`.

## Preview options

`npm run preview -- <host> <language>` renders the page for one host and
language. In the preview or on the live page, add `?season=spring|summer|autumn|winter`
to start in a season, `?still=1` to stop the slow auto-orbit, and
`?progress=0.5` to see a stage of the build (0 to 1 is the tower, 1 to 2 the
overtime). The preview itself uses an 8-hour window that started 2 h 18 min
ago, so without `?progress` the tower is a little under a third built.

| `progress` | What you see |
|---|---|
| `0` | The empty site: hoarding, two tower cranes, the site office, old houses and shops all around |
| `0.5` | 20 floors: bare frame at the top inside the safety net, the glass curtain wall and lit floors climbing behind |
| `1` | Topped out: glass lantern crown, aviation lights, the 祝 上棟 banner and a flag on the crane |
| `1.0` to `1.17` | People start walking the pavements; cranes, hoarding and site office go; forecourt with pools, a canopy and the name stone, office workers in and out of the lobby |
| `1.17` to `1.83` | The old houses come down one area at a time and become parks: cherry lawn, playground, Japanese garden, ginkgo promenade, each with its own visitors |
| `2` | Everything done, facade lighting on |

## Project layout

```
scene/diorama.js     entry point: works out the build progress from the window and starts the scene
scene/tower.js       the three.js scene: the block, the tower, the overtime, the seasons
scene/overlay.js     service strip, clock, countdown, film grain
src/page.html        the page template
src/render.ts        renders the page (shared by the Worker and the preview)
src/index.ts         the Worker
scripts/configure.mjs  config -> dist/config.json + wrangler.toml
scripts/preview.mjs    single-file preview
scripts/capture.mjs    README pictures (run by .github/workflows/capture.yml)
```

## Changes in 2.1

- The tower is clad in a glass curtain wall from the lobby up: vision glass,
  dark spandrels, slim mullions and fins, and one sky reflection over the
  whole shaft that slides as the view turns.
- Once the planned end has passed, people appear around the finished block
  and in each new park as it opens.

## Changes in 2.0

- The rainy street corner of 1.x is replaced by a whole city block with a
  40-floor tower that is built as the maintenance window runs, and finished
  off around it if the work runs over.
- New optional start time: `from` in the config, or the Worker variable
  `MAINTENANCE_FROM`. Without it, each visitor's build starts when they first
  open the page (but never later than an hour before `until`).
- New preview option `?progress=0..2`.
- `notice.address` is no longer shown. 1.x configs still work unchanged.

## Credits

- [three.js](https://threejs.org) (MIT)
- Brand icons from [Simple Icons](https://simpleicons.org) (CC0). The logos are
  trademarks of their owners; show only services you actually use.

## License

MIT
