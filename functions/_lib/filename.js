import { FILENAME_PATTERN } from './upload-config.js';
const clean = (s) => String(s || '').normalize('NFKD').replace(/[^\w-]+/g, '').slice(0, 30);
export function buildFileName({ prefix, ref, originalName, mimeType }) {
  const iso = new Date(Date.now() + 7 * 36e5).toISOString(); // WIB
  const ext = (originalName?.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '') || ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' })[mimeType] || 'bin';
  const base = FILENAME_PATTERN.replace('{PREFIX}', clean(prefix)).replace('{REF}', clean(ref)).replace('{DATE}', iso.slice(0, 10).replace(/-/g, ''))
    .replace('{TIME}', iso.slice(11, 19).replace(/:/g, '')).replace('{RAND}', Math.random().toString(36).slice(2, 6).toUpperCase())
    .replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
  return `${base}.${ext}`;
}
