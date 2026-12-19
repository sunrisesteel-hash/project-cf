import { getDb } from './db.js';
export const DEFAULTS = {
  subject: '[HSE Project] {id_project} - {nama_project}: {status}',
  body: 'Halo,\n\nProject {id_project} "{nama_project}" kini berstatus {status}.\n\nDiubah oleh : {oleh}\nTanggal     : {tanggal}\nEstimasi    : {estimasi}\nCatatan     : {catatan}\n\nBuka aplikasi: {link}\n\nSalam,\nHSE Project & Development',
};
const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k] ?? '-') : m));
export async function getMailConfig(env) {
  const rows = await getDb(env).execute("SELECT k,v FROM settings WHERE k IN ('mail_enabled','mail_subject','mail_body')");
  const m = Object.fromEntries(rows.map((r) => [r.k, r.v]));
  return { enabled: m.mail_enabled !== '0', subject: m.mail_subject || DEFAULTS.subject, body: m.mail_body || DEFAULTS.body };
}
// Kirim lewat Apps Script (MailApp), satu email per penerima agar alamat penerima lain tidak terlihat
export async function sendNotification(env, vars, { force = false } = {}) {
  const cfg = await getMailConfig(env); if (!cfg.enabled && !force) return { sent: 0 };
  const to = (await getDb(env).execute('SELECT email FROM email_recipients WHERE active=1')).map((r) => r.email);
  if (!to.length) { if (force) throw new Error('Belum ada penerima email yang aktif'); return { sent: 0 }; }
  if (!env.GAS_UPLOAD_URL || !env.GAS_UPLOAD_SECRET) throw new Error('GAS_UPLOAD_URL / GAS_UPLOAD_SECRET belum diisi');
  const res = await fetch(env.GAS_UPLOAD_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow',
    body: JSON.stringify({ secret: env.GAS_UPLOAD_SECRET, action: 'mail', to, subject: fill(cfg.subject, vars).replace(/[\r\n]+/g, ' ').slice(0, 200), body: fill(cfg.body, vars).slice(0, 5000) }) });
  const j = await res.json(); if (!j.ok) throw new Error(j.error || 'Pengiriman email gagal'); return { sent: j.sent ?? to.length };
}
