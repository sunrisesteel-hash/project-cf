import { getDb } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
const KEYS = ['login_bg', 'login_logo', 'app_bg', 'app_logo'];
// GET publik hanya mengembalikan pengaturan halaman login; setelah login semua pengaturan
export async function onRequestGet({ env, user }) {
  const o = {}; for (const r of await getDb(env).execute('SELECT k,v FROM settings')) if (KEYS.includes(r.k) && (user || r.k.startsWith('login_'))) o[r.k] = r.v;
  return json({ ok: true, data: o });
}
export async function onRequestPut({ request, env, user }) {
  if (!user || user.role !== 'admin') return json({ ok: false, error: 'Hanya admin' }, 403);
  const b = await request.json(); if (!KEYS.includes(b.key)) return json({ ok: false, error: 'Key tidak valid' }, 400);
  if (!b.value) await getDb(env).execute('DELETE FROM settings WHERE k=?', [b.key]);
  else { if (!/^data:image\/(png|jpeg|webp);base64,/.test(b.value) || b.value.length > 900000) return json({ ok: false, error: 'Gambar tidak valid atau terlalu besar' }, 400); await getDb(env).execute('REPLACE INTO settings (k,v) VALUES (?,?)', [b.key, b.value]); }
  return json({ ok: true });
}
