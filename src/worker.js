import * as login from '../functions/api/login.js';
import * as projects from '../functions/api/projects.js';
import * as upload from '../functions/api/upload.js';
import * as users from '../functions/api/users.js';
import * as files from '../functions/api/files.js';
import { getUser, checkPw } from '../functions/_lib/auth.js';
import { getDb } from '../functions/_lib/db.js';

const routes = { '/api/login': login, '/api/projects': projects, '/api/upload': upload, '/api/users': users, '/api/files': files };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const REQUIRED = ['TIDB_DATABASE_URL', 'AUTH_SECRET'];

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    if (path === '/api/health') {
      const out = { ok: REQUIRED.every((k) => !!env[k]), hasUrl: !!env.TIDB_DATABASE_URL, hasAuthSecret: !!env.AUTH_SECRET, hasGasUrl: !!env.GAS_UPLOAD_URL, hasGasSecret: !!env.GAS_UPLOAD_SECRET };
      // DIAGNOSTIK SEMENTARA: /api/health?db=1 (hapus blok ini setelah login berhasil)
      if (new URL(request.url).searchParams.get('db') === '1' && out.hasUrl) {
        try { [out.dbInfo] = await getDb(env).execute("SELECT DATABASE() AS db,(SELECT COUNT(*) FROM users) AS users,(SELECT LEFT(password_hash,8) FROM users WHERE username='admin' LIMIT 1) AS adminHashStart"); }
        catch (e) { out.dbError = String(e && e.message ? e.message : e); }
        try {
          const H = 'a1b2c3d4e5f60718$3be7f0285bfe91a3d13e41e542ac3500e2f5b4135ce526dcdaab509d6173966f';
          out.cryptoSelfTest = await checkPw('Admin12345', H); // harus true: uji PBKDF2 di server Cloudflare
          const [u] = await getDb(env).execute('SELECT role,password_hash FROM users WHERE username=? AND active=1', ['admin']);
          out.loginRow = u ? { found: true, hashLen: String(u.password_hash).length, equalsExpected: u.password_hash === H, matchAdmin12345: await checkPw('Admin12345', u.password_hash), matchAdmin2026: await checkPw('Admin#2026', u.password_hash) } : { found: false };
        } catch (e) { out.testError = String(e && e.message ? e.message : e); }
      }
      return json(out);
    }
    const mod = routes[path];
    if (!mod) return path.startsWith('/api/') ? json({ ok: false, error: 'Endpoint tidak ada' }, 404) : env.ASSETS.fetch(request);
    const missing = REQUIRED.filter((k) => !env[k]);
    if (missing.length) return json({ ok: false, error: 'Konfigurasi server belum lengkap: ' + missing.join(', ') + ' belum diisi' }, 500);
    const m = request.method;
    const handler = mod['onRequest' + m[0] + m.slice(1).toLowerCase()];
    if (!handler) return json({ ok: false, error: 'Method Not Allowed' }, 405);
    try {
      // Proteksi x-api-key di SEMUA endpoint, kecuali proses login itu sendiri
      let user = null;
      if (!(path === '/api/login' && m === 'POST')) {
        user = await getUser(request, env);
        if (!user) return json({ ok: false, error: 'x-api-key tidak valid atau sesi berakhir' }, 401);
      }
      return await handler({ request, env, ctx, user });
    } catch (e) { return json({ ok: false, error: 'Kesalahan server: ' + (e && e.message ? e.message : e) }, 500); }
  },
};
