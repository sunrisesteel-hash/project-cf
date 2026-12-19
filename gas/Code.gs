// Apps Script: Deploy > Web App (Execute as: Me, Access: Anyone). Deploy ulang (New version) setiap mengubah kode.
const SECRET = 'HafidzAlfath2026';                 // sama dengan GAS_UPLOAD_SECRET di Cloudflare
const ALLOWED_FOLDERS = ['1Qy0ITXrbeT2xzMk0UfI1bGG4aQANt5gK', '1ghUpXIEKqjYef4Roiwb7AHIslo9eq0Gb'];     // sama dengan upload-config.js
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.secret !== SECRET) return out({ ok: false, error: 'Unauthorized' });
    if (b.action === 'mail') {   // kirim notifikasi email (butuh izin "Kirim email" saat Deploy)
      const to = (b.to || []).filter(function (x) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x); }).slice(0, 50);
      if (!to.length) return out({ ok: false, error: 'Tidak ada penerima valid' });
      to.forEach(function (addr) { MailApp.sendEmail({ to: addr, subject: String(b.subject).slice(0, 200), body: String(b.body).slice(0, 5000), name: 'HSE Project & Development' }); });
      return out({ ok: true, sent: to.length });
    }
    if (ALLOWED_FOLDERS.indexOf(b.folderId) === -1) return out({ ok: false, error: 'Folder tidak diizinkan' });
    const file = DriveApp.getFolderById(b.folderId).createFile(Utilities.newBlob(Utilities.base64Decode(b.data), b.mimeType, b.fileName));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return out({ ok: true, fileId: file.getId(), size: file.getSize() });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}
const out = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
