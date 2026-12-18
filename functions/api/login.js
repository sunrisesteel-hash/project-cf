import { getDb } from '../_lib/db.js';
import { checkPw, makeToken, json } from '../_lib/auth.js';
export async function onRequestGet({ user }) { return json({ ok: true, data: user }); }
export async function onRequestPost({ request, env }) {
  const { username, password } = await request.json().catch(() => ({}));
  const [u] = await getDb(env).execute('SELECT id,username,name,role,password_hash FROM users WHERE username=? AND active=1', [String(username || '').trim().toLowerCase()]);
  if (!u || !(await checkPw(password || '', u.password_hash))) return json({ ok: false, error: 'Username atau password salah' }, 401);
  const user = { id: u.id, username: u.username, name: u.name, role: u.role === 'admin' ? 'admin' : 'user' };
  return json({ ok: true, data: { ...user, apiKey: await makeToken(env, user) } });
}
