import * as login from '../functions/api/login.js';
import * as projects from '../functions/api/projects.js';
import * as upload from '../functions/api/upload.js';

const routes = { '/api/login': login, '/api/projects': projects, '/api/upload': upload };
const jres = (o, s = 200) => new Response(JSON.stringify(o, null, 1), { status: s, headers: { 'Content-Type': 'application/json' } });

// SEMENTARA: cek koneksi TiDB. HAPUS setelah masalah selesai.
async function health(env) {
  const raw = env.TIDB_DATABASE_URL;
  if (!raw) return { hasUrl: false, hasAuthSecret: !!env.AUTH_SECRET };
  let u;
  try { u = new URL(raw.trim()); } catch (e) { return { hasUrl: true, urlValid: false, startsWith: raw.slice(0, 8) }; }
  const user = decodeURIComponent(u.username), pass = decodeURIComponent(u.password);
  const info = { hasUrl: true, hasAuthSecret: !!env.AUTH_SECRET, user: user.slice(0, 3) + '***' + user.slice(-5), host: u.hostname, port: u.port || '(kosong)',
    db: u.pathname.slice(1), passLen: pass.length, hadSpaceOrQuote: /^\s|\s$|^["']|["']$/.test(raw) };
  try {
    const r = await fetch(`https://http-${u.hostname}/v1beta/sql`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(user + ':' + pass), 'TiDB-Database': info.db },
      body: JSON.stringify({ query: 'select 1' }) });
    info.status = r.status; info.body = (await r.text()).slice(0, 300);
  } catch (e) { info.fetchError = String(e?.message || e); }
  return info;
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    if (path === '/api/health') return jres(await health(env));
    const mod = routes[path];
    if (!mod) return env.ASSETS.fetch(request);
    const m = request.method;
    const handler = mod['onRequest' + m[0] + m.slice(1).toLowerCase()]; // GET -> onRequestGet
    if (!handler) return new Response('Method Not Allowed', { status: 405 });
    try { return await handler({ request, env, ctx }); } catch (e) { return jres({ ok: false, error: 'Server: ' + (e?.message || e) }, 500); }
  },
};
