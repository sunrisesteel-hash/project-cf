import { getDb } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
export async function onRequestGet({ env }) {
  return json({ ok: true, data: await getDb(env).execute('SELECT id,remind_date,project_id,project_code,project_title,status,note,by_name FROM reminders ORDER BY remind_date DESC,id DESC LIMIT 800') });
}
