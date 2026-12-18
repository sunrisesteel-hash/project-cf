import * as login from '../functions/api/login.js';
import * as projects from '../functions/api/projects.js';
import * as upload from '../functions/api/upload.js';

const routes = { '/api/login': login, '/api/projects': projects, '/api/upload': upload };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const REQUIRED = ['TIDB_DATABASE_URL', 'AUTH_SECRET'];

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname.replace(/\/$/, '');

    // Cek konfigurasi (tidak membuka nilai rahasia, hanya ada/tidaknya)
    if (path === '/api/health') {
      return json({
        ok: REQUIRED.every((k) => !!env[k]),
        hasUrl: !!env.TIDB_DATABASE_URL,
        hasAuthSecret: !!env.AUTH_SECRET,
        hasGasUrl: !!env.GAS_UPLOAD_URL,
        hasGasSecret: !!env.GAS_UPLOAD_SECRET,
      });
    }

    const mod = routes[path];
    if (!mod) return env.ASSETS.fetch(request);

    const missing = REQUIRED.filter((k) => !env[k]);
    if (missing.length) return json({ ok: false, error: 'Konfigurasi server belum lengkap: ' + missing.join(', ') + ' belum diisi (Settings > Variables and secrets)' }, 500);

    const m = request.method;
    const handler = mod['onRequest' + m[0] + m.slice(1).toLowerCase()]; // GET -> onRequestGet
    if (!handler) return json({ ok: false, error: 'Method Not Allowed' }, 405);
    try {
      return await handler({ request, env, ctx });
    } catch (e) {
      return json({ ok: false, error: 'Kesalahan server: ' + (e && e.message ? e.message : e) }, 500);
    }
  },
};
