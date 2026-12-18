import { getDb } from '../_lib/db.js';
import { checkPw, makeToken, getUser, json } from '../_lib/auth.js';
const cookie = (v, age) => `sid=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;
export async function onRequestGet({ request, env }) { const u = await getUser(request, env); return u ? json({ ok: true, data: u }) : json({ ok: false }, 401); }
export async function onRequestPost({ request, env }) {
  const { username, password } = await request.json();
  const [u] = await getDb(env).execute('SELECT id,username,name,role,password_hash FROM users WHERE username=? AND active=1', [username || '']);
  if (!u || !(await checkPw(password || '', u.password_hash))) return json({ ok: false, error: 'Username atau password salah' }, 401);
  const user = { id: u.id, username: u.username, name: u.name, role: u.role };
  return json({ ok: true, data: user }, 200, { 'Set-Cookie': cookie(await makeToken(env, user), 604800) });
}
export const onRequestDelete = () => json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
