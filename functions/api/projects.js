import { getDb, run } from '../_lib/db.js';
import { getUser, json } from '../_lib/auth.js';
// Alur status dan siapa yang boleh memindahkannya (sesuaikan bila alur berbeda)
const FLOW = {
  Open: { to: ['Receive'], by: ['operator', 'admin'] }, Receive: { to: ['Approve'], by: ['approval', 'admin'] },
  Approve: { to: ['Proses'], by: ['operator', 'admin'] }, Proses: { to: ['Revisi', 'Finish'], by: ['approval', 'admin'] },
  Revisi: { to: ['Proses'], by: ['operator', 'admin'] },
};
export async function onRequestGet({ request, env }) {
  const u = await getUser(request, env); if (!u) return json({ ok: false, error: 'Belum login' }, 401);
  const db = getDb(env), id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ ok: true, data: await db.execute('SELECT id,code,title,category,priority,due_date,status,created_by_name FROM projects ORDER BY id DESC LIMIT 200') });
  const [p] = await db.execute('SELECT * FROM projects WHERE id=?', [id]); if (!p) return json({ ok: false, error: 'Tidak ditemukan' }, 404);
  const f = FLOW[p.status];
  return json({ ok: true, data: { ...p, actions: f && f.by.includes(u.role) ? f.to : [],
    history: await db.execute('SELECT status,note,by_name,created_at FROM project_history WHERE project_id=? ORDER BY id', [id]),
    files: await db.execute("SELECT file_name,file_url,thumb_url FROM files WHERE ref_table='projects' AND ref_id=? ORDER BY id", [id]) } });
}
export async function onRequestPost({ request, env }) {
  const u = await getUser(request, env); if (!u) return json({ ok: false, error: 'Belum login' }, 401);
  if (!['pengguna', 'admin'].includes(u.role)) return json({ ok: false, error: 'Hanya pengguna/admin yang dapat membuat project' }, 403);
  const b = await request.json(); if (!b.title?.trim()) return json({ ok: false, error: 'Judul wajib diisi' }, 400);
  const code = 'PRJ' + new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10).replace(/-/g, '') + Math.random().toString(36).slice(2, 5).toUpperCase();
  const r = await run(env, 'INSERT INTO projects (code,title,description,category,priority,due_date,created_by_name) VALUES (?,?,?,?,?,?,?)',
    [code, b.title.trim(), b.description || null, b.category || null, b.priority || 'Sedang', b.due_date || null, u.name]);
  await run(env, 'INSERT INTO project_history (project_id,status,note,by_name) VALUES (?,?,?,?)', [r.lastInsertId, 'Open', 'Project dibuat', u.name]);
  return json({ ok: true, data: { id: r.lastInsertId, code } });
}
export async function onRequestPatch({ request, env }) {
  const u = await getUser(request, env); if (!u) return json({ ok: false, error: 'Belum login' }, 401);
  const { id, status, note } = await request.json(), db = getDb(env);
  const [p] = await db.execute('SELECT status FROM projects WHERE id=?', [id]); if (!p) return json({ ok: false, error: 'Tidak ditemukan' }, 404);
  const f = FLOW[p.status];
  if (!f || !f.to.includes(status) || !f.by.includes(u.role)) return json({ ok: false, error: 'Perubahan status tidak diizinkan' }, 403);
  await db.execute('UPDATE projects SET status=? WHERE id=?', [status, id]);
  await db.execute('INSERT INTO project_history (project_id,status,note,by_name) VALUES (?,?,?,?)', [id, status, note || null, u.name]);
  return json({ ok: true });
}
