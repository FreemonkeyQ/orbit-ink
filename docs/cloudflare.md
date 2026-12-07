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
| `node:vm` loading `rules.js` + `hull.js` + `hangar.js` | `import * as rules from '../../logic.js'`; `hull.js` and `hangar.js` wrapped by `worker/build-assets.mjs` |
| `fleet.json` on disk | Durable Object storage, one instance named `orbit-ink` |
| `setInterval(synchronizeWorld, 30)` | Durable Object `alarm()`, rescheduled every second |
| SSE over `http.ServerResponse` | `ReadableStream` from the same API shape |
| `staticFile()` + injected marker | assets binding; the Worker injects the marker into `index.html` |
| AI refinement via Codex CLI or OpenAI | **off** — see below |

Physics, ranking, saves, identity, pulses and the client contract are unchanged; the client
talks to the same `/api/fleet/*` endpoints.

## What differs

- **AI refinement runs on Workers AI.** The Worker calls FLUX.2 [klein] through the Cloudflare
  REST API with `CF_AI_TOKEN`, so no R2 bucket is needed: the JPEG comes back as a data URL and
  the client keeps it in `localStorage`. With the token unset the bench reports the service as
  unavailable and ships hand-drawn hulls as they are. A drawing can always be stored; a new
  ship asks for one refinement before launching, and a failed refinement or the explicit
  "hand-drawn" choice falls back to the sketch instead of blocking the launch.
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

## AI refinement on Workers AI

The endpoint is already wired: `/api/fleet/art/refine` posts the sketch to
`@cf/black-forest-labs/flux-2-klein-4b` and returns the edited image. Workers AI only reads
reference images from the multipart part names `input_image_0`…`input_image_3`, and each must
be below 512×512; the bench crops the sketch to the hull, caps the long edge at 504px and asks
for an output aspect ratio that matches the drawing. The magenta background is keyed out on the
client. It needs one secret:

```sh
npx wrangler secret put CF_AI_TOKEN    # account API token with Workers AI: Run
```

`CF_ACCOUNT_ID` is a plain var in `wrangler.jsonc`. The free tier is 10,000 Neurons/day, so a
deployment never spends money by accident; when the token is missing or the model fails, the
game keeps working with hand-drawn hulls. Generated images stay on the player's machine
(localStorage), not in a bucket.
