# Contributing

Thanks for helping out. This project is small and dependency-free, so the workflow is short.

## Before you start

- Read [README.md](README.md) (or [README.zh.md](README.zh.md)) for what the game does,
  [docs/engineering.md](docs/engineering.md) for where things live, and
  [docs/star-chart-design.md](docs/star-chart-design.md) before touching star data, chart visuals or views.
- For anything touching flight physics, ranking or saves, open an issue first. Those changes
  affect saved flights and the server/client contract.
- The interface is bilingual. Source strings are Chinese and double as lookup keys in
  [i18n.js](i18n.js); add an English entry there when you add a visible string.

## Development

No dependencies and no build step. Node.js 20 or newer.

```sh
node server.mjs     # or: npm start
npm run verify      # physics sync check + isolated end-to-end check
```

`npm run verify` must pass before you open a pull request. `npm test` uses a free port and a
temporary save directory, so it is safe to run while a dev server is up.

### Two physics files, one source

`logic.js` is the source of truth; `rules.js` is the classic-script wrapper generated from it.
Edit `logic.js`, then regenerate:

```sh
ORBIT_SYNC_RULES=1 npm run check
```

`npm run check` fails if the two have drifted. Do not edit `rules.js` by hand.

### Project layout

| Area | Files |
| --- | --- |
| Flight physics, ranking, waypoints | `logic.js` → `rules.js` |
| Server: HTTP, SSE, identity, clock, saves | `server.mjs`, `ai-art.mjs` |
| Client shell: HUD, hangar, instruments, onboarding | `client.js`, `index.html`, `style.css` |
| Rendering: chart, camera, bodies, 3D | `cosmos.js`, `solar-map.js`, `solar-bodies.js`, `universe3d.js`, `ship3d.js` |
| Design bench and ship geometry | `hangar.js` |
| Networking and local practice | `fleet.js`, `practice-fleet.js` |
| Avatars, icons, translations | `avatars.js`, `icons.js`, `i18n.js` |

## Pull requests

- Keep a change focused. One behaviour per pull request is easiest to review.
- Write the commit subject in English, imperative mood, under 72 characters.
- Describe what you verified and how. "Ran `npm run verify`" plus a browser check is ideal for
  anything visible.
- Do not commit secrets, player data or `~/.orbit-ink` contents. The data directory lives outside
  the repository by design.
- Third-party assets need a licence entry in [NOTICE](NOTICE) and
  [docs/assets.csv](docs/assets.csv) before they can be merged.

## Reporting bugs

Use the issue templates. Include the browser and version, whether you were on a Node service or a
static copy, and what you expected instead. A screenshot helps for visual problems.

## Code of conduct

Participation is governed by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
