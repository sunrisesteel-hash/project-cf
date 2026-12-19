import { getDb, run } from '../_lib/db.js';
import { json } from '../_lib/auth.js';
import { getMailConfig, DEFAULTS, sendNotification } from '../_lib/mail.js';
const no = () => json({ ok: false, error: 'Hanya admin' }, 403);
const EM = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;
export async function onRequestGet({ env, user }) {
  if (user.role !== 'admin') return no();
  return json({ ok: true, data: { config: await getMailConfig(env), defaults: DEFAULTS, recipients: await getDb(env).execute('SELECT id,email,name,active FROM email_recipients ORDER BY id') } });
}
export async function onRequestPut({ request, env, user }) { // simpan teks & saklar notifikasi
  if (user.role !== 'admin') return no();
  const b = await request.json(), subject = String(b.subject || '').trim(), body = String(b.body || '').trim();
  if (!subject || subject.length > 200 || !body || body.length > 2000) return json({ ok: false, error: 'Subjek (maks 200) dan isi pesan (maks 2000 karakter) wajib diisi' }, 400);
  const db = getDb(env);
  for (const [k, v] of [['mail_enabled', b.enabled ? '1' : '0'], ['mail_subject', subject], ['mail_body', body]]) await db.execute('REPLACE INTO settings (k,v) VALUES (?,?)', [k, v]);
  return json({ ok: true });
}
export async function onRequestPost({ request, env, user }) {
  if (user.role !== 'admin') return no();
  const b = await request.json();
  if (b.action === 'test') {
    const r = await sendNotification(env, { id_project: 'P0000', nama_project: 'Contoh Project (email uji)', status: 'Request', oleh: user.name, tanggal: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), estimasi: '-', catatan: 'Ini email uji dari menu Notifikasi Email', link: new URL(request.url).origin }, { force: true });
    return json({ ok: true, data: r });
  }
  const email = String(b.email || '').trim().toLowerCase(); if (!EM.test(email) || email.length > 100) return json({ ok: false, error: 'Alamat email tidak valid' }, 400);
  try { await run(env, 'INSERT INTO email_recipients (email,name) VALUES (?,?)', [email, String(b.name || '').trim().slice(0, 100) || null]); } catch { return json({ ok: false, error: 'Email sudah terdaftar' }, 409); }
  return json({ ok: true });
}
export async function onRequestPatch({ request, env, user }) {
  if (user.role !== 'admin') return no();
  const b = await request.json(), sets = [], args = [];
  if ('email' in b) { const e = String(b.email).trim().toLowerCase(); if (!EM.test(e)) return json({ ok: false, error: 'Alamat email tidak valid' }, 400); sets.push('email=?'); args.push(e); }
  if ('name' in b) { sets.push('name=?'); args.push(String(b.name || '').trim().slice(0, 100) || null); }
  if (b.active === 0 || b.active === 1) { sets.push('active=?'); args.push(b.active); }
  if (!sets.length) return json({ ok: false, error: 'Tidak ada perubahan' }, 400);
  try { await getDb(env).execute(`UPDATE email_recipients SET ${sets.join(',')} WHERE id=?`, [...args, b.id]); } catch { return json({ ok: false, error: 'Email sudah terdaftar' }, 409); }
  return json({ ok: true });
}
export async function onRequestDelete({ request, env, user }) {
  if (user.role !== 'admin') return no();
  await getDb(env).execute('DELETE FROM email_recipients WHERE id=?', [new URL(request.url).searchParams.get('id')]);
  return json({ ok: true });
}
