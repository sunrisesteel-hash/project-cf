import { getDb } from './db.js';
// Kode berurutan (P0001, U001, ...) tanpa bergantung pada AUTO_INCREMENT TiDB yang melompat per kelompok.
// Ambil nomor terbesar + 1; jika bentrok (dua request bersamaan) kolom UNIQUE menolak dan dicoba lagi.
export async function insertWithCode(env, table, col, prefix, pad, sql, argsFor) {
  const db = getDb(env); let last;
  for (let i = 0; i < 6; i++) {
    const [r] = await db.execute(`SELECT MAX(CAST(SUBSTRING(${col},2) AS UNSIGNED)) AS m FROM ${table} WHERE ${col} REGEXP '^${prefix}[0-9]+$'`);
    const code = prefix + String((Number(r && r.m) || 0) + 1).padStart(pad, '0');
    try { const res = await db.execute(sql, argsFor(code), { fullResult: true }); return { id: res.lastInsertId, code }; }
    catch (e) { last = e; if (!String(e && e.message).includes(`'${code}'`)) throw e; }
  }
  throw last;
}
