import { getDb } from './db.js';
export const STAGES = ['Buying', 'Laser Cutting', 'Bending', 'Welding', 'Finishing'];
export const PSTATUS = ['Belum Mulai', 'Proses', 'Selesai'];
const COLS = 'x.id,x.project_id,x.stage,x.description,x.budget,x.status,x.created_by_name,x.req_username,x.req_name,x.req_description,x.created_at,x.updated_at,p.code AS project_code,p.title AS project_title,p.status AS project_status';
// Daftar pemrosesan, lengkap dengan foto dokumentasinya. Tanpa projectId = semua project (maks 500 data terbaru)
export async function listProcess(env, projectId = null, ownerId = null) {   // ownerId: batasi ke project buatan pengguna itu
  const db = getDb(env);
  const rows = projectId
    ? await db.execute(`SELECT ${COLS} FROM project_process x JOIN projects p ON p.id=x.project_id WHERE x.project_id=? ${ownerId ? 'AND p.created_by=?' : ''}`, ownerId ? [projectId, ownerId] : [projectId])
    : await db.execute(`SELECT ${COLS} FROM project_process x JOIN projects p ON p.id=x.project_id ${ownerId ? 'WHERE p.created_by=?' : ''} ORDER BY x.id DESC LIMIT 500`, ownerId ? [ownerId] : []);
  if (!rows.length) return [];
  const ids = rows.map((r) => Number(r.id));
  const files = await db.execute(`SELECT id,ref_id,target,file_name,file_url,thumb_url FROM files WHERE ref_table='project_process' AND ref_id IN (${ids.map(() => '?').join(',')}) ORDER BY id`, ids);
  return rows.map((r) => ({ ...r, id: Number(r.id), project_id: Number(r.project_id), budget: Number(r.budget), files: files.filter((f) => Number(f.ref_id) === Number(r.id)) }))
    .sort((a, b) => (projectId ? 0 : b.project_id - a.project_id) || STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || a.id - b.id);
}
