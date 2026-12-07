# Orbit Ink · Star Manuscript

[中文](README.md) · **English**

Draw a spaceship and fly it from the Sun to the Virgo Cluster. Inside the solar system the
route follows heliocentric distance at a single fixed epoch; beyond it, nearby stars, the edge
of the Milky Way and several galaxy groups. There are 29 waypoints; the last is the Virgo Cluster.

## Run the shared airspace

Node.js 20 or newer, from the project directory:

```sh
node server.mjs
```

Open the local address the terminal prints. Friends on the same LAN who open the invite link
join the same airspace. Each browser profile has its own pilot identity; returning in the same
browser restores every ship in the hangar with its design, flight and permanent boost. One
server does the flight computation and the live ranking.

## First flight

A first visit asks you to set a pilot profile (username and avatar, both randomisable) and then
to draw your first ship. The game does not open until both steps are done. Returning pilots are
only asked to fill in the profile once, and may skip it.

1. Draw the nose to the right on the design bench. The board takes mouse, stylus and finger, or
   arrow keys to move the pen and Space to lift or lower it. Once the sketch is valid it is
   submitted for AI refinement automatically, then equipped and launched. When refinement is
   unavailable the hand-drawn original is used.
2. The hangar also holds a default ship you can launch at any time. You can create and launch
   ships while others are in flight. Click a hangar row to switch which ship you pilot; each
   ship keeps its own flight, rank and boost. The pause button or P controls the current ship
   only; others keep flying.
3. In flight, click the pulse button or press Space / ↑. Each valid pulse adds a permanent
   **10 m/s** cruise boost to the current ship. Actual speed rises through the engine. Near a
   leg's speed ceiling only the remainder is added, and the ship brakes automatically on arrival.
4. The home screen is a 2.5D route chart that lays the solar system out along an outward spiral
   and marks your progress. "Position map" shows true body positions at the fixed epoch;
   "Route map" returns to the visiting order. Both support clicking bodies. Drag to pan, wheel
   or pinch to zoom, Shift-drag or two-finger twist to rotate. The view menu offers the current
   leg, a ship close-up, or the full expedition map.
5. Click the speed at the bottom for instruments: current speed, permanent boost, next stop,
   remaining distance and estimated time. "Nearby ships" lists others by real spatial distance;
   click a row to observe. The display limit can be 0, 1, 3, 5 or 8 ships, default 3. Expand
   "Same-leg speed test" to compare ten-second samples of two ships.

Flights run in real time. The first leg, Sun to Mercury, is about **61.58 million km**; the
standard ship's base cruise speed is **17 km/s**, so from rest it takes about **42 days**.
Moon to Earth is calibrated against Apollo: at the fixed epoch the two centres are about
**390,589 km** apart and the same ship takes about **3 days 2 hours** on that leg. Instruments
compute distance and time from 3D coordinates, and the camera can visit any body at any time.
[Route data and flight dynamics](design/physics.md)

In the hangar, "Edit current ship" changes an existing design. Expanding "Flight parameters"
compares your sketch with the default ship on the Sun-to-Mercury leg: base cruise speed,
distance in the first hour, and estimated time. Equipping a changed design on a ship that is
flying asks first whether to return.

## Optional AI hull refinement

With a server connected, the design bench can submit an image-edit job, preview the result and
choose between the refined look and the original. Thrust and every other parameter always come
from the drawing geometry. The server validates the result against the pilot identity and the
strokes, and the equipped look is shared with everyone in the same airspace.

Refinement is **off by default**, so a deployment never spends a model quota by accident. Set
`ORBIT_ART_PROVIDER=codex` to use the Codex CLI of a ChatGPT account logged in on the host, or
`ORBIT_ART_PROVIDER=openai` with `ORBIT_ART_API_KEY` or `OPENAI_API_KEY` in the service
process, optionally with `ORBIT_ART_BASE_URL` and `ORBIT_ART_MODEL`. Each submission uses that
account's quota. By default only players on the loopback address may submit. `ORBIT_ART_ALLOW_LAN=1`
opens it to other devices that can reach the service — with automatic refinement enabled, every
ship a player draws costs one generation, so decide by the account's available quota. Hand
drawing and the default ship work without any of this.

## Saves and deployment

| Setting | Purpose |
| --- | --- |
| `HOST`, `PORT` | Listen on `0.0.0.0:4173` by default |
| `ORBIT_DATA_DIR` | `~/.orbit-ink` by default. Fleet identity, flights and scores in `fleet.json`; refinement jobs and images in `ship-art/` |
| `ORBIT_PUBLIC_ORIGIN` | Full origin of a deployed site; used for invite links |

When upgrading from an older route, ships in flight or paused finish their original leg and
then continue outward from their original destination, skipping waypoints already visited.
Ships standing by move to the Sun beacon and keep their permanent boost.

After a closed tab, a dropped connection or a service restart, ships in flight continue for the
time that actually passed. Manually paused ships wait to be resumed. For a public deployment,
have the reverse proxy send both the static page and `/api/fleet/` to the same service and
disable response buffering for SSE. Different servers keep separate saves.

Opening `index.html` directly, or any static hosting of this repository, uses a **local practice
hangar**: the same physics, each ship continuing on its own, restored from browser storage after
a refresh. The shared airspace is opt-in — only a page served by `server.mjs` carries the marker
that lets the client reach it, so a statically hosted copy never probes for a service. Cross-device
play and AI refinement need the Node service.

## Deploy to GitHub Pages

The repository can be published as a static site. Visitors then get the local practice mode:
their own hangar, flights and atlas in `localStorage`, with no shared airspace, live ranking or
AI refinement. Enable it under Settings → Pages → Source **Deploy from a branch**, branch
`main`, directory `/ (root)`. No build step.

## Local development and verification

No third-party dependencies, so no `npm install`.

| Command | Purpose |
| --- | --- |
| `node server.mjs` or `npm start` | Start the shared airspace service |
| `npm run check` | Assert `rules.js` is byte-identical to `logic.js` and verify both engines on the reference flight and the legacy save migration |
| `npm test` | End-to-end check on a free port with a temporary save: two pilots, three ships, ownership, pulse replay, pause, persistence |
| `npm run verify` | Both of the above |

`npm test` never touches the default `~/.orbit-ink` and does not disturb a running dev server.

When changing flight physics, **edit `logic.js` first**, then regenerate `rules.js` with
`ORBIT_SYNC_RULES=1 npm run check`. The two files must stay byte-identical; a failing check means
they have drifted. [Engineering handbook](design/engineering.md)

## Languages

The interface is bilingual. It follows `?lang=`, then the saved choice, then `navigator.language`,
and the flight menu has a switch. The source strings are Chinese and double as lookup keys, so a
missing translation falls back to Chinese rather than showing a raw key. See
[i18n.js](i18n.js).

## Licence and third-party material

Source code is MIT, see [LICENSE](LICENSE).

The NASA and JPL images in this repository are **not** covered by MIT and follow their own terms;
credits are in [NOTICE](NOTICE) and [design/assets.csv](design/assets.csv). `logic.js` /
`rules.js` implement the game contract defined by the arcade-2d starter from
[nexu-io/opengame](https://github.com/nexu-io/opengame) without including its source; see NOTICE.

## Project material

User feedback and design rationale: [decisions](design/decisions.md), [product and gameplay](design/plan.md),
[visual and interaction design](design/style.md). For continued development: [engineering handbook](design/engineering.md)
and [verification records](design/verification.md). Inspiration and image sources:
[Draw a Fish research](design/research.md) and [asset manifest](design/assets.csv).
