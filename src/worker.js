import * as login from '../functions/api/login.js';
import * as projects from '../functions/api/projects.js';
import * as upload from '../functions/api/upload.js';
import * as users from '../functions/api/users.js';
import * as files from '../functions/api/files.js';
import * as reminders from '../functions/api/reminders.js';
import * as settings from '../functions/api/settings.js';
import * as notif from '../functions/api/notif.js';
import * as config from '../functions/api/config.js';
import * as processApi from '../functions/api/process.js';
import { getUser } from '../functions/_lib/auth.js';

const routes = { '/api/login': login, '/api/projects': projects, '/api/upload': upload, '/api/users': users, '/api/files': files, '/api/reminders': reminders, '/api/settings': settings, '/api/notif': notif, '/api/config': config, '/api/process': processApi };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const REQUIRED = ['TIDB_DATABASE_URL', 'AUTH_SECRET'];

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    if (path === '/api/health') return json({ ok: REQUIRED.every((k) => !!env[k]), hasUrl: !!env.TIDB_DATABASE_URL, hasAuthSecret: !!env.AUTH_SECRET, hasGasUrl: !!env.GAS_UPLOAD_URL, hasGasSecret: !!env.GAS_UPLOAD_SECRET });
    const mod = routes[path];
    if (!mod) return path.startsWith('/api/') ? json({ ok: false, error: 'Endpoint tidak ada' }, 404) : env.ASSETS.fetch(request);
    const missing = REQUIRED.filter((k) => !env[k]);
    if (missing.length) return json({ ok: false, error: 'Konfigurasi server belum lengkap: ' + missing.join(', ') + ' belum diisi' }, 500);
    const m = request.method;
    const handler = mod['onRequest' + m[0] + m.slice(1).toLowerCase()];
    if (!handler) return json({ ok: false, error: 'Method Not Allowed' }, 405);
    try {
      // Proteksi x-api-key di SEMUA endpoint, kecuali proses login itu sendiri
      const pub = (path === '/api/login' && m === 'POST') || (path === '/api/settings' && m === 'GET');
      const user = await getUser(request, env);
      if (!user && !pub) return json({ ok: false, error: 'x-api-key tidak valid atau sesi berakhir' }, 401);
      return await handler({ request, env, ctx, user });
    } catch (e) { return json({ ok: false, error: 'Kesalahan server: ' + (e && e.message ? e.message : e) }, 500); }
  },
};
