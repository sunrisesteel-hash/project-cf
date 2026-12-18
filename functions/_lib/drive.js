function toBase64(buf) { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
export async function uploadToDrive(env, { folderId, fileName, mimeType, buffer }) {
  const res = await fetch(env.GAS_UPLOAD_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow',
    body: JSON.stringify({ secret: env.GAS_UPLOAD_SECRET, folderId, fileName, mimeType, data: toBase64(buffer) }) });
  const j = await res.json(); if (!j.ok) throw new Error(j.error || 'Upload ke Drive gagal'); return j;
}
