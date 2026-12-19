import { getDb } from '../_lib/db.js';
import { checkPw, makeToken, json } from '../_lib/auth.js';
const ROLES = ['admin', 'pengguna', 'approval', 'operator'];
export async function onRequestGet({ user }) { return json({ ok: true, data: user }); }
export async function onRequestPost({ request, env }) {
  const { username, password } = await request.json().catch(() => ({}));
  const [u] = await getDb(env).execute('SELECT id,user_code,username,name,role,password_hash FROM users WHERE username=? AND active=1', [String(username || '').trim().toLowerCase()]);
  if (!u || !(await checkPw(password || '', u.password_hash))) return json({ ok: false, error: 'Username atau password salah' }, 401);
  const user = { id: u.id, code: u.user_code, username: u.username, name: u.name, role: ROLES.includes(u.role) ? u.role : 'pengguna' };
  return json({ ok: true, data: { ...user, apiKey: await makeToken(env, user) } });
}
