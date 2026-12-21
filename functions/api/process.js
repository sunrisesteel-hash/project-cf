import { getDb, run } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
import { STAGES, PSTATUS, listProcess } from '../_lib/process.js';
// Pemrosesan project (Buying, Laser Cutting, Bending, Welding, Finishing). Dibaca lewat GET /api/projects?id=..
// Ditulis oleh operator (saat project berstatus Proses/Revisi) dan admin (kapan saja).
const WRITE = ['operator', 'admin'];
const budgetOk = (v) => Number.isInteger(v) && v >= 0 && v <= 999999999999;
async function guard(env, user, projectId) {
  if (!WRITE.includes(user.role)) return json({ ok: false, error: 'Hanya Operator atau Admin yang boleh mengelola pemrosesan' }, 403);
  const [p] = await getDb(env).execute('SELECT id,status FROM projects WHERE id=?', [projectId]);
  if (!p) return json({ ok: false, error: 'Project tidak ditemukan' }, 404);
  if (user.role !== 'admin' && !['Proses', 'Revisi'].includes(p.status)) return json({ ok: false, error: 'Pemrosesan hanya bisa diisi saat project berstatus Proses atau Revisi' }, 400);
  return null;
}
export async function onRequestPost({ request, env, user }) {
  const b = await request.json().catch(() => ({})), budget = Number(b.budget ?? 0), status = b.status || 'Belum Mulai';
  if (!STAGES.includes(b.stage)) return json({ ok: false, error: 'Tahap tidak valid' }, 400);
  if (!PSTATUS.includes(status)) return json({ ok: false, error: 'Status tidak valid' }, 400);
  if (!budgetOk(budget)) return json({ ok: false, error: 'Budget harus angka rupiah bulat, 0 atau lebih' }, 400);
  const bad = await guard(env, user, b.project_id); if (bad) return bad;
  const r = await run(env, 'INSERT INTO project_process (project_id,stage,description,budget,status,created_by_name) VALUES (?,?,?,?,?,?)',
    [b.project_id, b.stage, String(b.description || '').trim().slice(0, 1000) || null, budget, status, user.name]);
  return json({ ok: true, data: { id: r.lastInsertId } });
}
export async function onRequestPatch({ request, env, user }) {
  const b = await request.json().catch(() => ({})), db = getDb(env);
  const [x] = await db.execute('SELECT id,project_id FROM project_process WHERE id=?', [b.id]); if (!x) return json({ ok: false, error: 'Data tidak ditemukan' }, 404);
  const bad = await guard(env, user, x.project_id); if (bad) return bad;
  const sets = [], args = [];
  if ('stage' in b) { if (!STAGES.includes(b.stage)) return json({ ok: false, error: 'Tahap tidak valid' }, 400); sets.push('stage=?'); args.push(b.stage); }
  if ('description' in b) { sets.push('description=?'); args.push(String(b.description || '').trim().slice(0, 1000) || null); }
  if ('budget' in b) { const n = Number(b.budget); if (!budgetOk(n)) return json({ ok: false, error: 'Budget harus angka rupiah bulat, 0 atau lebih' }, 400); sets.push('budget=?'); args.push(n); }
  if ('status' in b) { if (!PSTATUS.includes(b.status)) return json({ ok: false, error: 'Status tidak valid' }, 400); sets.push('status=?'); args.push(b.status); }
  if (!sets.length) return json({ ok: false, error: 'Tidak ada perubahan' }, 400);
  await db.execute(`UPDATE project_process SET ${sets.join(',')} WHERE id=?`, [...args, x.id]);
  return json({ ok: true });
}
export async function onRequestDelete({ request, env, user }) {
  const id = new URL(request.url).searchParams.get('id'), db = getDb(env);
  const [x] = await db.execute('SELECT id,project_id FROM project_process WHERE id=?', [id]); if (!x) return json({ ok: false, error: 'Data tidak ditemukan' }, 404);
  const bad = await guard(env, user, x.project_id); if (bad) return bad;
  await db.execute("DELETE FROM files WHERE ref_table='project_process' AND ref_id=?", [x.id]);   // file di Drive tidak ikut terhapus
  await db.execute('DELETE FROM project_process WHERE id=?', [x.id]);
  return json({ ok: true });
}
export async function onRequestGet({ request, env }) {
  const pid = new URL(request.url).searchParams.get('project_id'); if (!pid) return json({ ok: false, error: 'project_id wajib' }, 400);
  return json({ ok: true, data: await listProcess(env, pid) });
}
