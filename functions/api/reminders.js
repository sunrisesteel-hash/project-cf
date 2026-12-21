import { getDb } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
export async function onRequestGet({ env, user }) {
  const own = user.role === 'pengguna';   // Pengguna hanya menerima reminder project buatannya sendiri
  return json({ ok: true, data: await getDb(env).execute(`SELECT r.id,r.remind_date,r.project_id,r.project_code,r.project_title,r.status,r.note,r.by_name FROM reminders r ${own ? 'JOIN projects p ON p.id=r.project_id WHERE p.created_by=?' : ''} ORDER BY r.remind_date DESC,r.id DESC LIMIT 800`, own ? [user.id] : []) });
}
