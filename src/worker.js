import * as login from '../functions/api/login.js';
import * as projects from '../functions/api/projects.js';
import * as upload from '../functions/api/upload.js';

const routes = { '/api/login': login, '/api/projects': projects, '/api/upload': upload };
const err = (e) => new Response(JSON.stringify({ ok: false, error: 'Server: ' + (e?.message || e) }), { status: 500, headers: { 'Content-Type': 'application/json' } });

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    const mod = routes[path];
    if (!mod) return env.ASSETS.fetch(request);
    const m = request.method;
    const handler = mod['onRequest' + m[0] + m.slice(1).toLowerCase()]; // GET -> onRequestGet
    if (!handler) return new Response('Method Not Allowed', { status: 405 });
    try { return await handler({ request, env, ctx }); } catch (e) { return err(e); }
  },
};
