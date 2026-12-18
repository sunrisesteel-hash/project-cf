import { getDb, run } from '../_lib/db.js';
import { hashPw, json } from '../_lib/auth.js';
const no = () => json({ ok: false, error: 'Hanya admin yang boleh mengelola user' }, 403);
export async function onRequestGet({ env, user }) {
  if (user.role !== 'admin') return no();
  return json({ ok: true, data: await getDb(env).execute('SELECT id,username,name,role,active,created_at FROM users ORDER BY id') });
}
export async function onRequestPost({ request, env, user }) {
  if (user.role !== 'admin') return no();
  const b = await request.json(), un = String(b.username || '').trim().toLowerCase(), nm = String(b.name || '').trim();
  if (!/^[a-z0-9._-]{3,30}$/.test(un) || !nm || String(b.password || '').length < 8) return json({ ok: false, error: 'Username 3-30 karakter (huruf kecil/angka), nama wajib, password minimal 8 karakter' }, 400);
  try { await run(env, 'INSERT INTO users (username,name,password_hash,role) VALUES (?,?,?,?)', [un, nm, await hashPw(b.password), b.role === 'admin' ? 'admin' : 'user']); }
  catch { return json({ ok: false, error: 'Username sudah dipakai' }, 409); }
  return json({ ok: true });
}
export async function onRequestPatch({ request, env, user }) {
  if (user.role !== 'admin') return no();
  const b = await request.json(), sets = [], args = [];
  if (String(b.id) === String(user.id) && (b.active === 0 || b.role === 'user')) return json({ ok: false, error: 'Tidak bisa menonaktifkan atau menurunkan akun Anda sendiri' }, 400);
  if (b.active === 0 || b.active === 1) { sets.push('active=?'); args.push(b.active); }
  if (b.role) { sets.push('role=?'); args.push(b.role === 'admin' ? 'admin' : 'user'); }
  if (b.name) { sets.push('name=?'); args.push(String(b.name).trim()); }
  if (b.password) { if (String(b.password).length < 8) return json({ ok: false, error: 'Password minimal 8 karakter' }, 400); sets.push('password_hash=?'); args.push(await hashPw(b.password)); }
  if (!sets.length) return json({ ok: false, error: 'Tidak ada perubahan' }, 400);
  await getDb(env).execute(`UPDATE users SET ${sets.join(',')} WHERE id=?`, [...args, b.id]);
  return json({ ok: true });
}
