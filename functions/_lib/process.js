import { getDb } from './db.js';
export const STAGES = ['Buying', 'Laser Cutting', 'Bending', 'Welding', 'Finishing'];
export const PSTATUS = ['Belum Mulai', 'Proses', 'Selesai'];
// Daftar pemrosesan satu project, lengkap dengan foto dokumentasinya
export async function listProcess(env, projectId) {
  const db = getDb(env);
  const rows = await db.execute('SELECT id,project_id,stage,description,budget,status,created_by_name,created_at,updated_at FROM project_process WHERE project_id=?', [projectId]);
  if (!rows.length) return [];
  const ids = rows.map((r) => Number(r.id));
  const files = await db.execute(`SELECT id,ref_id,target,file_name,file_url,thumb_url FROM files WHERE ref_table='project_process' AND ref_id IN (${ids.map(() => '?').join(',')}) ORDER BY id`, ids);
  return rows.map((r) => ({ ...r, budget: Number(r.budget), files: files.filter((f) => Number(f.ref_id) === Number(r.id)) }))
    .sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || a.id - b.id);
}
