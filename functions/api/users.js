import { getDb, run } from '../_lib/db.js';
import { hashPw, json } from '../_lib/auth.js';
const ROLES = ['admin', 'pengguna', 'approval', 'operator'];
const no = () => json({ ok: false, error: 'Hanya admin yang boleh mengelola user' }, 403);
export async function onRequestGet({ env, user }) {
  if (user.role !== 'admin') return no();
  return json({ ok: true, data: await getDb(env).execute('SELECT id,user_code,username,name,gender,position,department,role,active FROM users ORDER BY id') });
}
export async function onRequestPost({ request, env, user }) {
  if (user.role !== 'admin') return no();
  const b = await request.json(), un = String(b.username || '').trim().toLowerCase(), nm = String(b.name || '').trim();
  if (!/^[a-z0-9._-]{3,30}$/.test(un) || !nm || String(b.password || '').length < 8 || !ROLES.includes(b.role)) return json({ ok: false, error: 'Username 3-30 karakter (huruf kecil/angka), nama wajib, role valid, password minimal 8 karakter' }, 400);
  try {
    const r = await run(env, 'INSERT INTO users (user_code,username,password_hash,name,gender,position,department,role) VALUES (?,?,?,?,?,?,?,?)',
      ['T' + crypto.randomUUID().slice(0, 8), un, await hashPw(b.password), nm, b.gender || null, b.position || null, b.department || null, b.role]);
    await run(env, 'UPDATE users SET user_code=? WHERE id=?', ['U' + String(r.lastInsertId).padStart(3, '0'), r.lastInsertId]);
  } catch { return json({ ok: false, error: 'Username sudah dipakai' }, 409); }
  return json({ ok: true });
}
export async function onRequestPatch({ request, env, user }) {
  if (user.role !== 'admin') return no();
  const b = await request.json(), sets = [], args = [];
  if (String(b.id) === String(user.id) && (b.active === 0 || (b.role && b.role !== 'admin'))) return json({ ok: false, error: 'Tidak bisa menonaktifkan atau menurunkan akun Anda sendiri' }, 400);
  for (const k of ['name', 'gender', 'position', 'department']) if (k in b) { if (k === 'name' && !String(b.name).trim()) return json({ ok: false, error: 'Nama wajib diisi' }, 400); sets.push(k + '=?'); args.push(String(b[k] ?? '').trim() || null); }
  if (b.role) { if (!ROLES.includes(b.role)) return json({ ok: false, error: 'Role tidak valid' }, 400); sets.push('role=?'); args.push(b.role); }
  if (b.active === 0 || b.active === 1) { sets.push('active=?'); args.push(b.active); }
  if (b.password) { if (String(b.password).length < 8) return json({ ok: false, error: 'Password minimal 8 karakter' }, 400); sets.push('password_hash=?'); args.push(await hashPw(b.password)); }
  if (!sets.length) return json({ ok: false, error: 'Tidak ada perubahan' }, 400);
  await getDb(env).execute(`UPDATE users SET ${sets.join(',')} WHERE id=?`, [...args, b.id]);
  return json({ ok: true });
}
