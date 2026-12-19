import { getDb } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
import { UPLOAD_TARGETS } from '../_lib/upload-config.js';
const KEYS = ['prefix_foto', 'prefix_dokumen'];
export async function onRequestGet({ env, user }) {
  if (user.role !== 'admin') return json({ ok: false, error: 'Hanya admin' }, 403);
  const m = Object.fromEntries((await getDb(env).execute("SELECT k,v FROM settings WHERE k LIKE 'prefix\\_%'")).map((r) => [r.k, r.v]));
  return json({ ok: true, data: { prefix_foto: m.prefix_foto || UPLOAD_TARGETS.foto.prefix, prefix_dokumen: m.prefix_dokumen || UPLOAD_TARGETS.dokumen.prefix } });
}
export async function onRequestPut({ request, env, user }) {
  if (user.role !== 'admin') return json({ ok: false, error: 'Hanya admin' }, 403);
  const b = await request.json();
  for (const k of KEYS) if (!/^[A-Za-z0-9_-]{1,20}$/.test(String(b[k] || ''))) return json({ ok: false, error: 'Prefix hanya boleh huruf, angka, _ dan -, 1-20 karakter' }, 400);
  for (const k of KEYS) await getDb(env).execute('REPLACE INTO settings (k,v) VALUES (?,?)', [k, b[k]]);
  return json({ ok: true });
}
