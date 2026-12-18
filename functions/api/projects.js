import { getDb, run } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
const DC = { Submit: 'submit_date', Received: 'received_date', Approved: 'approved_date', Process: 'process_date', Revision: 'revision_date', Finish: 'finish_date' };
const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const admin = (u) => u.role === 'admin';
const no = () => json({ ok: false, error: 'Hanya admin yang boleh melakukan ini' }, 403);
export async function onRequestGet({ request, env }) {
  const db = getDb(env), id = new URL(request.url).searchParams.get('id');
  const cols = 'id,code,title,description,category,priority,due_date,status,created_by_name,created_at,submit_date,received_date,approved_date,process_date,revision_date,finish_date';
  if (!id) return json({ ok: true, data: await db.execute(`SELECT ${cols},(SELECT COUNT(*) FROM files f WHERE f.ref_table='projects' AND f.ref_id=projects.id) AS file_count FROM projects ORDER BY id DESC LIMIT 300`) });
  const [p] = await db.execute(`SELECT ${cols} FROM projects WHERE id=?`, [id]); if (!p) return json({ ok: false, error: 'Tidak ditemukan' }, 404);
  return json({ ok: true, data: { ...p,
    history: await db.execute('SELECT status,note,by_name,created_at FROM project_history WHERE project_id=? ORDER BY id', [id]),
    files: await db.execute("SELECT id,target,file_name,mime_type,file_url,thumb_url FROM files WHERE ref_table='projects' AND ref_id=? ORDER BY id", [id]) } });
}
export async function onRequestPost({ request, env, user }) {
  if (!admin(user)) return no();
  const b = await request.json(); if (!b.title?.trim()) return json({ ok: false, error: 'Nama proyek wajib diisi' }, 400);
  const code = 'PRJ' + today().replace(/-/g, '') + Math.random().toString(36).slice(2, 5).toUpperCase();
  const r = await run(env, 'INSERT INTO projects (code,title,description,category,priority,due_date,status,submit_date,created_by_name) VALUES (?,?,?,?,?,?,?,?,?)',
    [code, b.title.trim(), b.description || null, b.category || null, b.priority || 'Sedang', b.due_date || null, 'Submit', today(), user.name]);
  await run(env, 'INSERT INTO project_history (project_id,status,note,by_name) VALUES (?,?,?,?)', [r.lastInsertId, 'Submit', 'Proyek dibuat', user.name]);
  return json({ ok: true, data: { id: r.lastInsertId, code } });
}
export async function onRequestPatch({ request, env, user }) {
  if (!admin(user)) return no();
  const b = await request.json(), db = getDb(env);
  const [old] = await db.execute('SELECT status FROM projects WHERE id=?', [b.id]); if (!old) return json({ ok: false, error: 'Tidak ditemukan' }, 404);
  const sets = [], args = [];
  for (const k of ['title', 'description', 'category', 'priority', 'due_date']) if (k in b) {
    if (k === 'title' && !String(b.title || '').trim()) return json({ ok: false, error: 'Nama proyek wajib diisi' }, 400);
    sets.push(k + '=?'); args.push(b[k] || null);
  }
  const changed = b.status && b.status !== old.status;
  if (b.status) { if (!DC[b.status]) return json({ ok: false, error: 'Status tidak dikenal' }, 400); sets.push('status=?'); args.push(b.status); }
  const dates = { ...(b.dates || {}) };
  if (changed && !dates[b.status]) dates[b.status] = today();
  for (const [s, d] of Object.entries(dates)) if (DC[s]) { sets.push(DC[s] + '=?'); args.push(d || null); }
  if (!sets.length) return json({ ok: false, error: 'Tidak ada perubahan' }, 400);
  await db.execute(`UPDATE projects SET ${sets.join(',')} WHERE id=?`, [...args, b.id]);
  if (changed) await db.execute('INSERT INTO project_history (project_id,status,note,by_name) VALUES (?,?,?,?)', [b.id, b.status, b.note || null, user.name]);
  return json({ ok: true });
}
export async function onRequestDelete({ request, env, user }) {
  if (!admin(user)) return no();
  const id = new URL(request.url).searchParams.get('id'), db = getDb(env); if (!id) return json({ ok: false, error: 'id wajib' }, 400);
  await db.execute('DELETE FROM project_history WHERE project_id=?', [id]);
  await db.execute("DELETE FROM files WHERE ref_table='projects' AND ref_id=?", [id]);
  await db.execute('DELETE FROM projects WHERE id=?', [id]);
  return json({ ok: true });
}
