# Orbit Ink

**Draw a spaceship. Fly it from the Sun to the Virgo Cluster — in real time, in a shared sky.**

[**▶ Play in your browser**](https://freemonkeyq.github.io/orbit-ink/) · [中文](README.zh.md)

[![CI](https://github.com/FreemonkeyQ/orbit-ink/actions/workflows/ci.yml/badge.svg)](https://github.com/FreemonkeyQ/orbit-ink/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

![Orbit Ink — draw a ship, launch it, watch the sky stream past](docs/orbit-ink-demo.gif)

> If you like it, a star helps other people find it.

![Orbit Ink — the solar-system route chart](docs/screenshots/flight-deck-desktop.webp)

## What it is

You sketch a ship, and its outline decides how fast it flies. Then you launch it and it keeps
going — for days, in real time — from Earth and the Moon past 13 human probes, nearby stars,
the Orion Nebula and the Pillars of Creation, the Magellanic Clouds, Andromeda and the Local
Group, the Virgo Cluster and distant quasars, ending at GN-z11 near the edge of the observable
universe. The giant red star Stephenson 2-18, whose estimated size and ranking remain uncertain,
is visited on the way out through the Milky Way. 101 waypoints in all. The route is one designed outward
spiral: it dives sunward from Earth, climbs back out through the solar system, then steps through doubling distance rings, visiting nearby stops before it crosses the next order of magnitude. Everyone who joins the
same server flies in the same sky and shares one ranking. The solar system and the deep sky share one chart that opens top-down but can be orbited in 3D: drag to rotate (360° around, up to side-on views), Shift-drag to pan, and double-click to return to the top view. It keeps a continuous logarithmic distance radius and log-compressed real sizes, and preserves each waypoint's real sky direction and ecliptic height; wheel-in walks through the solar system, a planet system (Earth-Moon, Jupiter and its moons, ...) and the body itself, while wheel-out walks back automatically. One always-visible scale ladder — current leg, inner solar system, outer planets, nearby stars, Milky Way, Local Group, cosmic web and full route — selects the framing; the old ship-close-up entry is covered by the back-to-ship action. The "Grand tour" button flies the
whole route automatically; pause or stop it any time without touching your own ship. Faint rings and the major moons of Mars, Jupiter, Saturn, Uranus, Neptune and Pluto are drawn in the solar chart and close-up views.

The observation atlas covers 70 selected deep-sky targets, eight planetary systems,
31 confirmed/disputed planet entries and 40 attributed local observing images. Objects with a cleared NASA/ESA image open on the observed plate first (click it for the full-resolution image); a toggle returns to the 3D structure reconstruction. Open a
planet, moon or cluster member to inspect its structure and source-linked dossier;
observed photographs stay separate from illustrative 3D models. Unknown measurements
remain unknown, and a habitable-zone label is not a claim of oceans or life.

The first leg, Earth to the Moon, is about 400,000 km at the measured Apollo cruise speed. That
takes roughly **3 days**. Come back tomorrow and your ship has moved.

## Play

**Instantly:** open the [live demo](https://freemonkeyq.github.io/orbit-ink/). No install. You get
a local practice hangar stored in your browser.

**With friends:** run the server and share the invite link on your LAN.

```sh
node server.mjs        # Node.js 20+, nothing to install
```

Then everyone who opens the printed address joins the same airspace: live ranking, nearby ships,
and each pilot's own hangar of ships that keep flying after the tab closes.

## Features

- **Your drawing is the ship.** Outline geometry sets thrust and cruise speed; a long, pointed
  hull arrives sooner than a blunt one.
- **Real distances, real time.** Positions come from JPL Horizons at a fixed epoch, and speeds are
  calibrated against Apollo and Voyager.
- **A shared sky.** Every ship is ranked by distance flown. Each pulse adds a permanent 10 m/s
  boost to the ship you are piloting.
- **Many ships per pilot.** Launch a second and a third while the first keeps flying. Switch
  between them at any time.
- **A living sky.** Planets rotate, the Sun's surface flows, and the star field streams past
  while you fly. Camera: pan, zoom, rotate, 3D orbit.
- **Optional AI hull refinement.** Turn a sketch into a painted hull. Off by default, so a
  deployment never spends a model quota by accident.
- **Bilingual.** 中文 and English, switchable in the flight menu.
- **No dependencies, no build step.** Plain JavaScript, Canvas, WebGL and Node built-ins.

| Design bench | Instruments | Mobile |
| --- | --- | --- |
| ![Design bench](docs/screenshots/design-bench.webp) | ![Instruments](docs/screenshots/flight-instruments.webp) | <img src="docs/screenshots/flight-route-mobile.webp" width="180"> |

## Run and verify

```sh
node server.mjs        # or: npm start
npm run verify         # physics sync check + isolated end-to-end check
```

`npm run verify` must pass before a pull request. It never touches the default save directory and
does not disturb a running server.

| Setting | Purpose |
| --- | --- |
| `HOST`, `PORT` | Listen on `0.0.0.0:4173` by default |
| `ORBIT_DATA_DIR` | Save directory, `~/.orbit-ink` by default |
| `ORBIT_PUBLIC_ORIGIN` | Full origin of a deployed site, used for invite links |
| `ORBIT_ART_PROVIDER` | `off` (default), `codex` or `openai` — see [docs/ai-art.md](docs/ai-art.md) |

## Deploy

**GitHub Pages (static).** Settings → Pages → Deploy from a branch, `main`, `/ (root)`. No build
step. A statically hosted copy runs in local practice mode and never looks for a server; the
shared airspace is opt-in, enabled only on a page served by a backend.

**Cloudflare Workers (shared airspace).** One Worker serves the game and one Durable Object holds
the world:

```sh
npm run worker:dev      # local, no account needed
npm run worker:deploy
```

Note that `*.workers.dev` is blocked in mainland China, so keep the Pages copy as the reachable
entry point and treat the Worker as the multiplayer backend. The Worker refines hulls with
Workers AI when `CF_AI_TOKEN` is set; every other feature, physics included, matches the Node
server. See [docs/cloudflare.md](docs/cloudflare.md).

## Documentation

| Document | Contents |
| --- | --- |
| [docs/star-chart-design.md](docs/star-chart-design.md) | Hard constraints for star data, chart visuals, views and semantic zoom |
| [docs/physics.md](docs/physics.md) | Ephemeris, units, the flight model and its sources |
| [docs/engineering.md](docs/engineering.md) | Architecture, the two-file physics rule, saves, isolated testing |
| [docs/ai-art.md](docs/ai-art.md) | AI refinement workflow, providers and quota |
| [docs/assets.csv](docs/assets.csv) | Asset provenance and licences |
| [docs/cloudflare.md](docs/cloudflare.md) | Running the shared airspace on Cloudflare Workers |

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). The project follows
a [code of conduct](CODE_OF_CONDUCT.md), and changes are recorded in [CHANGELOG.md](CHANGELOG.md).

## Licence

MIT, see [LICENSE](LICENSE). The NASA and JPL images in `assets/` are **not** covered by MIT and
follow their own terms; credits are in [NOTICE](NOTICE). `logic.js` / `rules.js` implement the
game contract from the [nexu-io/opengame](https://github.com/nexu-io/opengame) arcade-2d starter
without including its source.
