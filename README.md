# maintenance-diorama

**English** · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

A cinematic maintenance page served from a Cloudflare Worker. The page is a
toon-shaded three.js diorama of a business district on a rainy night where a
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
  forecourt is laid, the rest of the site is handed over area by area as
  parks and a ginkgo avenue, restaurants open on the ground floors, and the
  lights come on across the district. As each place is finished, people come out to use it:
  office workers at the lobby, walkers on the pavements, children in the
  playground, umbrellas up in the rain and snow.
- **Or build it yourself.** A switch at the top right lets visitors choose
  between following the clock and exploring freely. In free mode the line
  above the footer becomes a timeline: drag it, or press play, from the empty
  site through topping out to the finished block.
- **Or one building for each service.** List your services under `works` and the
  page becomes a square instead of the tower: each service is an office
  building round it with its own content, hours and steps, and the shared
  network and machine halls are worked on underground. It also suits services
  that are still being built. See [One building for each service](#one-building-for-each-service).
- **And a status page that is always open.** Give the square an address of its
  own, and it shows whether every service is there, checked once a minute, and
  the announcements you publish from an admin page. See [Status page](#status-page).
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
| `copy` | Page text per language: `label`, `title`, `status`, `eyebrow`, `headline` (`\n` = line break), `body`, `etaLabel` (`{tz}`), `soon`, `left`, `services`, `hint`. Optional `timeline` overrides the words of the mode switch and timeline (`clock`, `free`, `cue`, `start`, `low`, `mid`, `high`, `topped`, `done`, `amen` (6 names) and more, see `src/timeline-copy.ts`); they are built in for the eight languages above |
| `notice` | Text of the notice board at the street corner: `title`, `subject`, `lines`, `eta`, `etaUnknown`, `owner`, `site`; `{brand}` and `{end}` are filled in. `address` is accepted but no longer shown (it was the street plate in 1.x) |
| `services` | `[{ icon, name }]`, where `icon` is a [Simple Icons](https://simpleicons.org) slug |
| `scene` | Optional. `mode`: which mode a visitor starts in, `"clock"` (default: the tower follows the window) or `"free"` (the visitor drags a timeline). `switch`: show the visitor's mode switch at the top right (default `true`; `false` keeps everyone in `mode`) |
| `works` | Optional. One entry for each service; the page becomes a square, see [below](#one-building-for-each-service) |
| `platform` | Optional, needs `works`. An address of its own for the square, open at all times, see [Status page](#status-page) |

To add a language, add an entry to `copy` keyed by its BCP 47 tag (`pt-BR`,
`it`, ...). Dates use built-in formats for ja, zh, ko and en and
`Intl.DateTimeFormat` for everything else.

The notice board in the scene stays Japanese by design: the scene is a Japanese
business district with a building site in the middle of it. Change
`notice` to write your own.

The expected end can also be moved without editing the config by setting the
Worker variable `MAINTENANCE_UNTIL`, and the start by `MAINTENANCE_FROM`.

## Clock mode and free mode

Visitors pick the mode with the switch at the top right; the config only sets
which one they start in (`scene.mode`) and whether the switch is shown
(`scene.switch`). Their choice is kept for the session, so the page's
five-minute refresh doesn't undo it.

- **Follow the clock:** the tower is built from the maintenance window, as
  described above.
- **Explore freely:** the hairline above the footer becomes a timeline from
  groundbreaking (left) through topping out (the mark in the middle) to the
  finished block (right), with the floor, or the place being finished, shown
  large at the bottom right. Drag it, use the arrow keys (one floor at a time,
  then one place at a time), or press play to run through the whole build in
  about a minute. Switching over starts from where the clock had the tower, so
  it doesn't jump. Until the visitor first touches it, the playhead nudges and
  a light runs along the line so it reads as something to drag.

The clock, the expected end, the countdown and the notice board keep real time
in both modes. Without WebGL the switch and timeline are not shown.

## One building for each service

![The square: five office buildings and a shopping house round a fountain, the tunnel and two machine halls below, the state of all services in words on the left](docs/street.png)

With `works` in the config the page shows a square with a fountain: every
service is an office building with its own steps, and an entry in the line along
the foot. The line shows one service at a time, with its logo, state and time;
"All" opens the whole list. Beside it the logos of `services` light up one after
another. Click a building, an entry or a notice board: the
camera goes there and the board opens up to be read.

The headline always says what is true now: that all services run, which one is
being worked on and until when, or which one is out of order. The scene says it
too. The square is an architect's model on the floor of a dark studio: with the
big lamp on nothing is wrong; during works or an outage the lamp is turned down
and it rains on the model. A site has black and yellow stripes, lamps, cones
and a warning sign, an outage a dark building behind red and white tape.

Places that no service takes are shopping houses. The fountain is warm white
when all is well, orange during works and red when something is late or out of
order. `maintenance.street.example.json` is a complete example with eight made-up
services:

```bash
MAINTENANCE_CONFIG=maintenance.street.example.json npm run build && npm run preview
```

```json
"works": [
  { "id": "network", "model": "network", "name": "Network", "content": "Replacing the trunk cables",
    "from": "2026-10-01T00:45:00+09:00", "until": "2026-10-01T03:00:00+09:00" },
  { "id": "db", "model": "room", "name": "Database", "content": "New storage engine" },
  { "id": "orders", "name": { "en": "Orders", "ja": "注文と決済" }, "content": "Moving to a new payment channel",
    "uses": ["db"], "steps": [{ "name": "Pausing orders", "minutes": 15 }, { "name": "Switching over", "minutes": 60 }] },
  { "id": "support", "state": "building", "name": "Support", "content": "First version", "step": 3 }
]
```

| Key | Meaning |
|---|---|
| `id` | Required. Letters, digits, `-` and `_` |
| `name`, `content` | The service, and what is being done to it: the two lines on its notice board. One text, or one for each language. `name` is required |
| `model` | `"building"` (default, up to 10), `"room"`: a machine hall under the street, for databases and compute (up to 3), or `"network"`: the tunnel everything shares (1) |
| `state` | `"maintenance"` (default), or `"building"` for a service that is still in development |
| `from`, `until` | Its own times, ISO 8601. In maintenance they default to the page's `from` and `until` |
| `steps` | 2 to 8 `{ name, minutes }`, in order; `minutes` is each step's share of the time. Without it the six steps of the model are used, named in the visitor's language |
| `step`, `percent` | Fixes the current step (from 1), and how far into it, instead of reading them off the clock. This is how a service without dates shows its progress |
| `done` | `true`, or the time it was finished |
| `uses` | Ids of the halls a building runs on (default: all). A finished building keeps its lights off until the network and these halls are finished too |
| `links` | Ids of other buildings it belongs together with. Two linked services that stand next to each other get a glass bridge, lit while both are fine. The buildings stand in the order of the config |
| `logo` | Its logo: a picture file next to the config, e.g. `"logos/login.svg"` (`.svg`, `.png`, `.webp` or `.jpg`, up to 100 KB). It stands bare on a dark picture, so an SVG on a clear ground looks best; a picture that brings its own ground gets faded edges. It is built into the Worker, so it is there while your platform is not |
| `ground` | The colour behind the logo on the light notice board, `#rrggbb` (default `#243b6b`) |
| `icon` | Instead of a `logo`: a [Simple Icons](https://simpleicons.org) slug, or `network`, `database` or `compute`. Without either, what is under the street gets an N, D or C, and a building the first letter of its name |
| `url` | The service's own address. A visitor it has [sent to the page](#sending-visitors-to-the-page) goes back there |
| `check` | An address to ask every minute, see [Status page](#status-page) |
| `look`, `color` | Which of the seven office shapes (0 to 6; by default in order), and the colour of its line of light (`#rrggbb`; by default the same warm light for all) |

- **Time alone never finishes a service.** At its planned end the building waits
  with the lights off, and the page counts the overrun, until you mark it done.
- **On the day**, set the Worker variable `MAINTENANCE_WORKS` in the dashboard
  instead of deploying: `login=done, db+30m, cpu=4` finishes `login`, moves the
  end of `db` by 30 minutes and puts `cpu` at step 4. Open pages pick it up
  within five minutes. Clear the variable afterwards, or it applies to the next
  window as well.
- **Services in development.** When every entry is `"building"`, nothing is down,
  so the page is sent with HTTP 200 and no `Retry-After`. API and JSON requests
  still get the 503.
- **Notice boards.** The only text in the model is on the notice board beside
  each site, at real-life size. "All notices" at the top lists everything in words.
- **The headline of the config** (`copy.<language>.headline`) is only shown while
  maintenance is on and no service is being worked on at that minute.
- **The typeface** is LINE Seed JP. It is deployed with the Worker, as static files at the same
  address, and no other site is asked for it. A browser fetches only the parts it needs, and these
  requests don't count against the Workers quota. Chinese and Korean take their letters and
  figures from it, and their characters from the visitor's own system.
- **What the square doesn't use:** `notice`, `scene`, and from `copy` the
  keys `status`, `eyebrow`, `etaLabel`, `soon`, `left`, `hint` and `timeline`.
  Its own words are built in for the eight languages; override them with
  `copy.<language>.street` (keys in `src/street-copy.ts`).

In the preview, `?progress=` runs from 0 to 1.2 over the whole of the planned time;
`?season=` and `?still=1` work as below.

## Status page

With `platform` the same Worker also answers at an address of its own, at all
times. It runs on Cloudflare and not inside your platform, so it stays up when
everything else is down. The maintenance switch keeps working as before on your
other hostnames, and shows the same announcements.

```json
"platform": {
  "host": "status.example.com",
  "kv": "0f2ac74b498b48028cb68387c421e279",
  "access": { "team": "your-team", "aud": "the 64 characters of the Audience tag" }
},
"works": [
  { "id": "login", "name": "Sign-in", "check": "https://login.example.com/healthz", "links": ["orders"] },
  { "id": "orders", "name": "Orders", "check": "https://api.example.com/healthz" }
]
```

| Key | Meaning |
|---|---|
| `platform.host` | The address. Its zone must be in your Cloudflare account. The deploy makes the DNS record and the certificate; an existing CNAME record of that name has to be deleted first |
| `platform.kv` | Id of a KV namespace for the announcements and the check results. Without it the page only knows the config |
| `platform.staleMinutes` | Set it when something of your own writes the `checks` key instead of `check` addresses. After this many minutes without a new `at`, the page says the status is unknown |
| `platform.redirect` | `true`: while maintenance is on, visitors of your other hostnames are sent to this address, see [below](#sending-visitors-to-the-page) (default: they get the page in place) |
| `platform.access` | Cloudflare Access in front of the admin page: `team` is the part before `.cloudflareaccess.com`. Without it `/admin` lets nobody in |

**Set it up once:**

1. Run `npx wrangler kv namespace create STATUS` and put the id it prints into `platform.kv`.
2. In the Cloudflare dashboard open Zero Trust > Access controls > Applications and add a
   self-hosted application for your address with the path `admin`. Add a policy that allows your own
   e-mail address.
3. Edit that application and copy the Application Audience (AUD) tag under Additional settings into
   `platform.access.aud`, and your team name into `platform.access.team`.
4. Run `npm run off` or `npm run on`, whichever is in force now.

**Checks.** A Cron Trigger asks every `check` address once a minute. An answer with a status from 200
to 399 within 10 seconds is fine. After three misses in a row the building goes dark, the page says
since when, and one good answer brings it back. Nothing counts as a miss while the service is being
worked on or maintenance is on. A service without `check` says "No faults reported" instead of
"Working". Allow for a minute or two more, because KV takes up to a minute to show a change everywhere.

**Announcements.** Open `/admin` on the page's address. A plan shows on the notice board at once, and
work starts by itself at its time. Press "Mark as done" when it is over: time alone never finishes it.
A fault puts the lights out at once and stays until you press "It is back". Text is shown as you write
it, in one language. The page keeps closed announcements for 60 days. While `platform` is in use,
`from`, `until` and `MAINTENANCE_WORKS` count only while maintenance is on.

### Sending visitors to the page

All notices can live at one address. `https://<host>/?from=login` goes straight to the building of `login` and
opens its notice board. Once the service is available again, the page takes the visitor back to its `url`
after six seconds. It only does so when it has seen the service away and back, and at most once in five
minutes, and it never takes an address from the link. An unknown `from` shows the whole square.

- **From this Worker:** set `platform.redirect` to `true` and give each service its `url`. While maintenance is on,
  a page visit to `login.example.com` then gets a 302 to `/?from=login`. API and JSON requests still get the
  503 with `Retry-After`, so no program takes a closed service for an open one.
- **From anywhere else:** let the service's own maintenance switch answer page visits with the same 302.

**For your own pages.** `GET https://<host>/__maintenance/status.json` can be read from any site
(`?lang=` picks the language):

```json
{ "platform": "Example Cloud", "status": "maintenance", "updated": "2026-10-01T01:30:00.000Z",
  "services": [
    { "id": "login", "name": "Sign-in", "status": "ok", "checked": true },
    { "id": "orders", "name": "Orders", "status": "maintenance", "checked": true, "text": "Moving to a new payment channel",
      "from": "2026-10-01T01:00:00.000Z", "until": "2026-10-01T03:00:00.000Z", "overdue": false,
      "step": { "name": "Scaffold up", "number": 2, "of": 6 } } ] }
```

`status` of a service is `ok`, `planned`, `maintenance`, `building` or `down`; that of the platform is
`ok`, `maintenance`, `building`, `down`, or `unknown` when the store cannot be read.

**Free plan.** The check runs 1,440 times a day and writes to KV only when something
changes, plus once every half hour. KV's free plan allows 1,000 writes and 100,000 reads a day.

`npm run preview -- <platform.host> <language>` shows it on an ordinary day. Add `soon`, `work` or `down` to see
another one with made-up notices (`dist/preview-<day>.html`).

## Preview options

`npm run preview -- <host> <language>` renders the page for one host and
language. In the preview or on the live page, add `?season=spring|summer|autumn|winter`
to start in a season, `?mode=clock|free` to open in a mode, `?still=1` to stop the slow auto-orbit, and
`?progress=0.5` to see a stage of the build (0 to 1 is the tower, 1 to 2 the
overtime). The preview itself uses an 8-hour window that started 2 h 18 min
ago, so without `?progress` the tower is a little under a third built.

| `progress` | What you see |
|---|---|
| `0` | Groundbreaking: the whole block and the lot in front of it are one building site behind hoarding, with diggers, piling rigs, two tower cranes and the site office; office towers stand across the roads |
| `0.5` | 20 floors: bare frame at the top inside the safety net, the glass curtain wall and lit floors climbing behind; steel, rebar and curtain-wall units fill the yards |
| `1` | Topped out: glass lantern crown, aviation lights, the 祝 上棟 banner and a flag on the crane |
| `1.0` to `1.17` | People start walking the pavements; cranes, front hoarding and site office go; forecourt with pools, a canopy and the name stone, office workers in and out of the lobby, restaurants on the other sides of the tower's ground floor; the underground concourse lights up |
| `1.17` to `1.83` | The rest of the site is handed over one area at a time: cherry lawn, playground, Japanese garden, ginkgo promenade, each with its own visitors. With the last one, the lot in front becomes a four-row ginkgo avenue with the station entrances, the street on the left becomes a pedestrian street, and restaurants open along both sides |
| `2` | Everything done, lighting on across the whole district |

## Project layout

```
scene/diorama.js     entry point: works out the build progress from the window and starts the scene
scene/tower.js       the three.js scene: the block, the tower, the overtime, the seasons
scene/district.js    the business district around the block, and the station below it
scene/works.js       the building site: yards, machines, hoarding, street works
scene/dining.js      the restaurants and convenience stores on the ground floors
scene/timeline.js    the free-mode timeline
scene/street.js      the page of the square: tray, notice board, zoom, visitors sent here, news once a minute
scene/street/        its three.js scene: the offices, the shops, the bridges, the halls, the tunnel, the boards, the warning signs, the studio around it
scene/rail.js        the logos of `services` along the foot of the square
scene/overlay.js     service strip, clock, countdown, film grain
src/page.html        the page template
src/render.ts        renders the page (shared by the Worker and the preview)
src/timeline-copy.ts words for the mode switch and timeline, per language
src/schedule.ts      a service's times, steps and state
src/street.html      the square's template (words in src/street-copy.ts, headline, tray, boards and notices in src/street-view.ts)
src/status.ts        what the status API answers
src/checks.ts        the check that runs every minute
src/store.ts         announcements and check results in KV
src/admin.ts, .html  the admin page (words in src/admin-copy.ts, sign-in in src/access.ts)
src/index.ts         the Worker
test/                tests of the above, `npm test`
scripts/configure.mjs  config -> dist/config.json + wrangler.toml
scripts/logos.mjs      the logo each service carries
scripts/fonts.mjs      the typeface of the square
scripts/preview.mjs    single-file preview
scripts/capture.mjs    README pictures (run by .github/workflows/capture.yml)
```

## Changes in 3.2

- The square looks like a real architectural model: stone, metal, glass and paint that take the
  light as they should, one big lamp with one direction, soft shadows, and a polished floor that
  mirrors the block. The cartoon shading and its black outlines are gone.
- A dark studio takes the place of the city and the clouds behind the model.
- The logos of `services` are back at the foot of the page and light up one after another.
- The foot has no panel and no buttons any more: one thin line, with words and logos on the picture itself.
- A typeface of its own, LINE Seed JP, deployed with the Worker (a new `[assets]` block in the generated
  `wrangler.toml`, a new package `@fontsource/line-seed-jp`).
- Buildings no longer have a colour each: colour is kept for what needs to be noticed. `color` still sets one.
- 3.1 configs work unchanged. The tower is unchanged.
- The scene is heavier: about 60% more time for a frame on a phone-sized screen, measured without a
  graphics card. A device that cannot keep up lowers the resolution by itself, as before.

## Changes in 3.1

- The first screen of the square says how things are at a glance: a headline that
  follows the real state, one mark for each kind of state, and fair weather or rain.
- The row of icons is now a low bar that shows one service at a time and opens to
  the whole list. Services carry their own `logo`; the drawn icons of 3.0 are gone,
  and their names are still accepted (such a service shows its first letter).
- A notice board opens over the scene, grown out of the one in the model.
- Warning signs around a site, others around an outage.
- A city at night and drifting clouds behind the model, in place of the plain gradient.
- New keys: `logo`, `ground` and `url` for a service, `platform.redirect`, and `?from=<id>`.
- 3.0 configs work unchanged. `copy.<language>.street` has new keys; `read`, `calmTitle`,
  `soonTitle`, `soonText`, `workTitle` and `workText` are no longer used.

## Changes in 3.0

- The street of 2.5 is now a square: seven shapes of office buildings round a
  fountain, wings behind them with passages in between, shopping houses where
  there is no service, bridges between linked services, and surfaces, lamps and
  a wet road drawn in far more detail.
- A row of icons, one of them moving at a time, takes the place of the
  timetable. Buildings and icons select a service. All notices are in a sheet.
- New optional `platform`: a status page at an address of its own, checks every
  minute, an admin page for announcements and a status API.
- New keys for a service: `links`, `icon` and `check`. Up to 10 buildings.
- 2.x configs work unchanged. Without `works` the page is still the tower.
  `copy.<language>.street` no longer uses `hint`.

## Changes in 2.5

- New optional config `works`: one building for each service on a shared street,
  with the network tunnel and machine halls underground, each with its own
  content, hours and steps, a notice board and a line in the timetable. Works
  for services in development too.
- New Worker variable `MAINTENANCE_WORKS` to finish, move or step single
  services without a deploy.
- Without `works` the page is the 2.4 tower, unchanged.
- `npm test` runs the new tests; they need no installed packages.

## Changes in 2.4

- While the tower goes up, the whole block between the four roads and the lot
  in front of it are a building site: excavation and piling first, then steel,
  rebar and curtain-wall units, then stone and young trees. Nothing low stands
  around it any more. The surroundings change only after topping out, one area
  at a time, and what is left of the site stays behind its own hoarding.
- The 49 low shops are gone. 35 restaurants and cafes and 4 convenience stores
  open on the ground floors of the tower and the office buildings instead.
- The brick museum is now a modern one, and the site office looks like one.
- Still six overtime steps: the timeline, its words and existing configs work
  as they are. The cost is close to 2.3: 2 to 4% more draw calls, and up to 8%
  more triangles.

## Changes in 2.3

- The block now stands in a business district modelled on Marunouchi: a full
  street grid, seven towers set back above a shared 31 m street wall, a concert
  hall, a brick museum, and a railway station seen where the model is cut open.
  The new tower is still the tallest. As the view turns, a neighbour that
  would stand in front of the site drops to its base, so the work stays in view.
- The old houses are gone: 49 restaurants, cafes and convenience stores stand
  around the site until the parks replace them. Their signs name no real brand.
- The overtime also opens the station entrances, a ginkgo avenue and a
  pedestrian street, and lights the whole district. Still six steps, so the
  timeline, its words and existing configs work as they are.
- The scene is heavier: about 20% more draw calls and 80 to 90% more triangles.

## Changes in 2.2

- New free mode: visitors switch between following the clock and exploring
  freely at the top right, and drag a timeline (or press play) to build the
  tower and the block themselves.
- New optional config `scene` (`mode`, `switch`) and preview option
  `?mode=clock|free`. 2.1 configs work unchanged and start in clock mode.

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
- Typeface [LINE Seed JP](https://seed.line.me/index_jp.html) (SIL Open Font License 1.1), from [Fontsource](https://fontsource.org)

## License

MIT
