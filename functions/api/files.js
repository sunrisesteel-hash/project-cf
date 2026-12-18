import { getDb } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
export async function onRequestGet({ env }) {
  return json({ ok: true, data: await getDb(env).execute("SELECT f.id,f.target,f.file_name,f.original_name,f.mime_type,f.file_url,f.thumb_url,f.created_at,p.code,p.title FROM files f LEFT JOIN projects p ON f.ref_table='projects' AND p.id=f.ref_id ORDER BY f.id DESC LIMIT 300") });
}
