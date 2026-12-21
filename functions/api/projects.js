import { getDb, run } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
import { sendNotification } from '../_lib/mail.js';
import { listProcess } from '../_lib/process.js';
// Alur: Open -(operator)-> Receive -(approval)-> Approve -(operator)-> Proses -(operator)-> Finish | Revisi(hanya jika lewat estimasi) -> Proses/Finish
const FLOW = { Open: [['Receive', 'operator']], Receive: [['Approve', 'approval']], Approve: [['Proses', 'operator']], Proses: [['Finish', 'operator'], ['Revisi', 'operator']], Revisi: [['Proses', 'operator'], ['Finish', 'operator']] };
const DC = { Receive: 'received_date', Approve: 'approved_date', Proses: 'process_date', Revisi: 'revision_date', Finish: 'finish_date' };
const COLS = 'id,code,title,description,drive_link,due_date,status,created_by_name,created_at,submit_date,received_date,approved_date,process_date,revision_date,revision_count,finish_date';
const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const overdue = (p) => !!p.due_date && today() > String(p.due_date).slice(0, 10);
const actions = (p, u) => (FLOW[p.status] || []).filter(([to, role]) => (u.role === 'admin' || u.role === role) && (to !== 'Revisi' || overdue(p))).map((x) => x[0]);
const notify = (env, ctx, request, p, status, user, note) => {
  const t = sendNotification(env, { id_project: p.code, nama_project: p.title, status: status === 'Open' ? 'Request' : status, oleh: user.name, tanggal: today(), estimasi: p.due_date ? String(p.due_date).slice(0, 10) : '-', catatan: note || '-', link: new URL(request.url).origin }).catch(() => {});
  if (ctx && ctx.waitUntil) ctx.waitUntil(t); return t;
};
const dateOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
const remind = (env, p, date, status, note, by) => run(env, 'INSERT INTO reminders (remind_date,project_id,project_code,project_title,status,note,by_name) VALUES (?,?,?,?,?,?,?)', [date, p.id, p.code, p.title, status, note, by]);
export async function onRequestGet({ request, env, user }) {
  const db = getDb(env), id = new URL(request.url).searchParams.get('id'), own = user.role === 'pengguna'; // Pengguna hanya melihat project buatannya sendiri
  if (!id) { const rows = await db.execute(`SELECT ${COLS},(SELECT COUNT(*) FROM files f WHERE f.ref_table='projects' AND f.ref_id=projects.id) AS file_count FROM projects ${own ? 'WHERE created_by=?' : ''} ORDER BY id DESC LIMIT 500`, own ? [user.id] : []); return json({ ok: true, data: rows.map((p) => ({ ...p, actions: actions(p, user) })) }); }
  const [p] = await db.execute(`SELECT ${COLS},created_by FROM projects WHERE id=?`, [id]); if (!p || (own && String(p.created_by) !== String(user.id))) return json({ ok: false, error: 'Tidak ditemukan' }, 404);
  return json({ ok: true, data: { ...p, actions: actions(p, user),
    history: await db.execute('SELECT status,note,by_name,created_at FROM project_history WHERE project_id=? ORDER BY id', [id]),
    files: await db.execute("SELECT id,target,file_name,mime_type,file_url,thumb_url FROM files WHERE ref_table='projects' AND ref_id=? ORDER BY id", [id]),
    process: await listProcess(env, id) } });
}
export async function onRequestPost({ request, env, ctx, user }) {
  if (!['pengguna', 'admin'].includes(user.role)) return json({ ok: false, error: 'Hanya role Pengguna yang boleh membuat request' }, 403);
  const b = await request.json(), t = String(b.title || '').trim();
  if (!t) return json({ ok: false, error: 'Nama project wajib diisi' }, 400);
  if (!/^https?:\/\/\S+$/.test(String(b.drive_link || '').trim())) return json({ ok: false, error: 'Link Drive wajib diisi (diawali https://)' }, 400);
  if (!dateOk(b.due_date)) return json({ ok: false, error: 'Tanggal/estimasi dibutuhkan wajib diisi' }, 400);
  const r = await run(env, 'INSERT INTO projects (code,title,description,drive_link,due_date,status,submit_date,created_by_name,created_by) VALUES (?,?,?,?,?,?,?,?,?)',
    ['T' + crypto.randomUUID().slice(0, 8), t, b.description || null, b.drive_link.trim(), b.due_date, 'Open', today(), user.name, user.id]);
  const p = { id: r.lastInsertId, code: 'P' + String(r.lastInsertId).padStart(4, '0'), title: t };
  await run(env, 'UPDATE projects SET code=? WHERE id=?', [p.code, p.id]);
  await run(env, 'INSERT INTO project_history (project_id,status,note,by_name) VALUES (?,?,?,?)', [p.id, 'Open', 'Request dibuat', user.name]);
  await remind(env, p, today(), 'Open', 'Request dibuat', user.name);
  await remind(env, p, b.due_date, 'Open', 'Batas estimasi dibutuhkan', user.name);
  notify(env, ctx, request, { ...p, due_date: b.due_date }, 'Open', user, b.description ? String(b.description).slice(0, 200) : null);
  return json({ ok: true, data: p });
}
export async function onRequestPatch({ request, env, ctx, user }) {
  const b = await request.json(), db = getDb(env);
  const [p] = await db.execute(`SELECT ${COLS} FROM projects WHERE id=?`, [b.id]); if (!p) return json({ ok: false, error: 'Tidak ditemukan' }, 404);
  const rule = (FLOW[p.status] || []).find((x) => x[0] === b.status);
  if (!rule) return json({ ok: false, error: `Dari status ${p.status} tidak bisa langsung ke ${b.status}` }, 400);
  if (user.role !== 'admin' && user.role !== rule[1]) return json({ ok: false, error: `Hanya role ${rule[1]} yang boleh mengubah ke ${b.status}` }, 403);
  if (b.status === 'Revisi' && !overdue(p)) return json({ ok: false, error: 'Revisi hanya bisa dipilih jika project melewati tanggal estimasi' }, 400);
  const sets = ['status=?'], args = [b.status], col = DC[b.status];
  sets.push(b.status === 'Proses' ? `${col}=COALESCE(${col},?)` : `${col}=?`); args.push(today());
  if (b.status === 'Revisi') sets.push('revision_count=revision_count+1');
  await db.execute(`UPDATE projects SET ${sets.join(',')} WHERE id=?`, [...args, p.id]);
  await db.execute('INSERT INTO project_history (project_id,status,note,by_name) VALUES (?,?,?,?)', [p.id, b.status, String(b.note || '').slice(0, 500) || null, user.name]);
  await remind(env, p, dateOk(b.remind_date) ? b.remind_date : today(), b.status, String(b.note || '').slice(0, 200) || null, user.name);
  notify(env, ctx, request, p, b.status, user, String(b.note || '').slice(0, 200) || null);
  return json({ ok: true });
}
export async function onRequestDelete({ request, env, user }) {
  if (user.role !== 'admin') return json({ ok: false, error: 'Hanya admin yang boleh menghapus' }, 403);
  const id = new URL(request.url).searchParams.get('id'), db = getDb(env); if (!id) return json({ ok: false, error: 'id wajib' }, 400);
  for (const q of ["DELETE FROM files WHERE ref_table='project_process' AND ref_id IN (SELECT id FROM project_process WHERE project_id=?)", 'DELETE FROM project_process WHERE project_id=?', 'DELETE FROM project_history WHERE project_id=?', 'DELETE FROM reminders WHERE project_id=?', "DELETE FROM files WHERE ref_table='projects' AND ref_id=?", 'DELETE FROM projects WHERE id=?']) await db.execute(q, [id]);
  return json({ ok: true });
}
