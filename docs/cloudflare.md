# Running on Cloudflare Workers

The game runs as a single Worker: static files from an assets binding, and one Durable Object
that holds the whole shared airspace. No dependencies, no build step beyond copying files.

```sh
npm run worker:dev        # local Workers runtime, no account or network needed
npm run worker:deploy     # publish to https://orbit-ink.<subdomain>.workers.dev
```

Tested with wrangler 4.171.0. The scripts call `npx wrangler@4.171.0`, so nothing is installed.

## What maps to what

| node server.mjs | Worker |
| --- | --- |
| `node:vm` loading `rules.js` + `hangar.js` | `import * as rules from '../../logic.js'`; `hangar.js` wrapped by `worker/build-assets.mjs` |
| `fleet.json` on disk | Durable Object storage, one instance named `orbit-ink` |
| `setInterval(synchronizeWorld, 30)` | Durable Object `alarm()`, rescheduled every second |
| SSE over `http.ServerResponse` | `ReadableStream` from the same API shape |
| `staticFile()` + injected marker | assets binding; the Worker injects the marker into `index.html` |
| AI refinement via Codex CLI or OpenAI | **off** — see below |

Physics, ranking, saves, identity, pulses and the client contract are unchanged; the client
talks to the same `/api/fleet/*` endpoints.

## What differs

- **AI refinement is off.** A Worker cannot run the Codex CLI, and storing generated PNGs would
  need R2. The endpoints answer "disabled" and the client falls back to the hand-drawn ship.
- **The clock is an alarm.** Ships advance in one-second steps rather than thirty per second.
  Distances are computed from real elapsed time, so the result matches the Node server exactly —
  verified: 10 s of thrust gives 0.4903325 km and 98.07 m/s in both, and a live page saw its
  speed climb from 36.04 to 97.84 m/s over six seconds with nothing but the event stream open.
- **`workers.dev` is blocked in mainland China.** Cloudflare's own domains resolve, but
  `*.workers.dev` does not, so a site hosted there is unreachable without a VPN. Keep the GitHub
  Pages copy as the reachable entry point and treat the Worker as the multiplayer backend.

## Verify locally

`wrangler dev` needs no account and no network. It serves the game at `http://127.0.0.1:8799`
with a real Durable Object behind it:

```sh
npx wrangler@latest dev --local --port 8799
curl -s http://127.0.0.1:8799/ | grep orbit-ink-network      # marker present
# then open the address, draw a ship, and watch it fly
```

The same checks the Node service passes apply here: join, launch, pulses (replaying a request id
does not double-count), pause, return, profiles, invalid input rejected with 400, and requests
without a token rejected with 401.

## Enabling AI refinement later

Add an R2 bucket for the images and set the provider to the API mode:

```sh
npx wrangler secret put ORBIT_ART_API_KEY
npx wrangler secret put ORBIT_ART_BASE_URL   # optional, https or a localhost endpoint
```

Then change `ORBIT_ART_PROVIDER` in `wrangler.jsonc` and implement the `/api/fleet/art/*`
routes in `worker/src/world.js` against R2. The current Worker answers "disabled" on purpose, so
a deployment never spends a quota by accident.
