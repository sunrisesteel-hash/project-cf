import { run, getDb } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
import { uploadToDrive } from '../_lib/drive.js';
import { UPLOAD_TARGETS, MAX_PHOTOS_PER_PROJECT } from '../_lib/upload-config.js';
import { buildFileName } from '../_lib/filename.js';
export async function onRequestPost({ request, env, user }) { // login & x-api-key sudah dicek di worker.js; admin dan user boleh upload
  try {
    if (user.role === 'approval') return json({ ok: false, error: 'Role Approval tidak bisa menambah file atau foto' }, 403);   // Approval hanya melakukan approve
    const form = await request.formData(), file = form.get('file'), target = String(form.get('target') || ''), cfg = UPLOAD_TARGETS[target];
    if (!cfg) return json({ ok: false, error: 'Target upload tidak dikenal' }, 400);
    if (!cfg.folderId || cfg.folderId.startsWith('ISI_')) return json({ ok: false, error: 'ID folder Drive belum diisi di functions/_lib/upload-config.js' }, 500);
    if (!env.GAS_UPLOAD_URL || !env.GAS_UPLOAD_SECRET) return json({ ok: false, error: 'GAS_UPLOAD_URL / GAS_UPLOAD_SECRET belum diisi' }, 500);
    const rt = form.get('refTable');
    if (rt === 'project_process' && !['operator', 'admin'].includes(user.role)) return json({ ok: false, error: 'Hanya Operator atau Admin yang boleh mengunggah dokumentasi pemrosesan' }, 403);
    if (user.role === 'pengguna') { // Pengguna hanya boleh mengunggah ke project buatannya sendiri
      const [o] = rt === 'projects' ? await getDb(env).execute('SELECT id FROM projects WHERE id=? AND created_by=?', [form.get('refId'), user.id]) : [];
      if (!o) return json({ ok: false, error: 'Anda hanya bisa mengunggah file ke project milik Anda' }, 403);
    }
    if (!(file instanceof File)) return json({ ok: false, error: 'File tidak ada' }, 400);
    if (!cfg.allowedMime.includes(file.type)) return json({ ok: false, error: 'Tipe file tidak diizinkan' }, 400);
    if (file.size > cfg.maxBytes) return json({ ok: false, error: 'Ukuran file melebihi 1 MB' }, 400);
    if (target === 'foto' && ['projects', 'project_process'].includes(form.get('refTable'))) {
      const [c] = await getDb(env).execute("SELECT COUNT(*) AS n FROM files WHERE target='foto' AND ref_table=? AND ref_id=?", [form.get('refTable'), form.get('refId')]);
      if (Number(c.n) >= MAX_PHOTOS_PER_PROJECT) return json({ ok: false, error: 'Maksimal ' + MAX_PHOTOS_PER_PROJECT + ' foto per ' + (form.get('refTable') === 'project_process' ? 'tahap pemrosesan' : 'project') }, 400);
    }
    const fileName = buildFileName({ prefix: ((await getDb(env).execute('SELECT v FROM settings WHERE k=?', ['prefix_' + target]))[0] || {}).v || cfg.prefix, ref: form.get('ref'), originalName: file.name, mimeType: file.type });
    const { fileId, size } = await uploadToDrive(env, { folderId: cfg.folderId, fileName, mimeType: file.type, buffer: await file.arrayBuffer() });
    const fileUrl = `https://drive.google.com/file/d/${fileId}/view`, thumbUrl = file.type.startsWith('image/') ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000` : null;
    await run(env, 'INSERT INTO files (target,drive_file_id,file_name,original_name,mime_type,size_bytes,file_url,thumb_url,ref_table,ref_id) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [target, fileId, fileName, file.name, file.type, size, fileUrl, thumbUrl, form.get('refTable') || null, form.get('refId') || null]);
    return json({ ok: true, data: { fileName, fileUrl, thumbUrl } });
  } catch (e) { return json({ ok: false, error: e.message }, 500); }
}
