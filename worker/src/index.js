// Worker entry. The game and its API are served from one origin: static files come from the
// assets binding, and every /api/fleet/ request goes to the single Durable Object that holds
// the shared airspace. The page this Worker returns carries the marker that lets the client
// reach the API, so the same index.html stays inert when it is hosted statically.
import { World } from './world.js';

export { World };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/fleet/')) {
      return env.WORLD.get(env.WORLD.idFromName('orbit-ink')).fetch(request);
    }

    if (url.pathname === '/' || url.pathname === '/index.html') {
      const asset = await env.ASSETS.fetch(new Request(new URL('/index.html', url.origin), { method: 'GET' }));
      if (!asset.ok) return asset;
      const html = (await asset.text()).replace('<head>', '<head><meta name="orbit-ink-network" content="on">');
      return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
