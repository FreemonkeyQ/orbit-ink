// Worker entry. The game and its API are served from one origin: static files come from the
// assets binding, and every /api/fleet/ request goes to the single Durable Object that holds
// the shared airspace. The page this Worker returns carries the marker that lets the client
// reach the API, so the same index.html stays inert when it is hosted statically.
import { World } from './world.js';

export { World };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // The bench asks what refinement it can expect. Without the account token the game still
    // plays; the bench simply ships hand-drawn hulls as they are.
    if (url.pathname === '/api/fleet/art/config' && request.method === 'GET') {
      const enabled = Boolean(env.CF_AI_TOKEN && env.CF_ACCOUNT_ID);
      return new Response(JSON.stringify({
        enabled, provider: 'flux', notice: enabled ? '' : '精绘服务尚未配置。',
      }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }

    // AI hull refinement. The browser renders the sketch and posts it as multipart; FLUX.2
    // [klein] edits that image so the player's drawn outline is kept. Workers AI only reads
    // reference images from `input_image_0..3` and requires each one below 512px, so the bench
    // crops and shrinks the sketch before posting. The bench also sends the output width and
    // height so wide hulls are not stretched into a square.
    if (url.pathname === '/api/fleet/art/refine' && request.method === 'POST') {
      const fail = (status, error) => new Response(JSON.stringify({ error }), { status, headers: { 'Content-Type': 'application/json' } });
      if (request.headers.get('sec-fetch-site') === 'cross-site') return fail(403, '不支持的来源。');
      if (!env.CF_AI_TOKEN || !env.CF_ACCOUNT_ID) return fail(503, '精绘服务尚未配置。');
      const incoming = await request.formData();
      const image = incoming.get('image');
      const prompt = String(incoming.get('prompt') || '').slice(0, 800);
      if (!image || !prompt) return fail(400, '缺少草图或提示词。');
      const dim = (name, fallback) => {
        const raw = incoming.get(name);
        if (raw === null || raw === '') return fallback;
        const value = Math.round(Number(raw));
        return Number.isFinite(value) ? Math.min(1920, Math.max(256, value)) : fallback;
      };
      const form = new FormData();
      form.append('prompt', prompt);
      form.append('input_image_0', image, 'sketch.png');
      form.append('width', String(dim('width', 1024)));
      form.append('height', String(dim('height', 1024)));
      let payload;
      try {
        const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`, {
          method: 'POST', headers: { Authorization: `Bearer ${env.CF_AI_TOKEN}` }, body: form,
        });
        payload = await res.json();
      } catch (err) {
        return fail(502, '精绘服务暂时不可达。');
      }
      if (!payload || !payload.success || !payload.result || !payload.result.image) return fail(502, '精绘模型暂时不可用。');
      return new Response(JSON.stringify({ image: payload.result.image, type: 'image/jpeg' }), { headers: { 'Content-Type': 'application/json' } });
    }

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
