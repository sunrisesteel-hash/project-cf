# HSE Project & Development (Cloudflare Workers + TiDB Cloud + Google Drive)

Alur: Browser -> Cloudflare Worker (`src/worker.js`, rute `/api/*`) -> TiDB Cloud (data) dan Apps Script -> Google Drive (foto).

## Langkah setup
1. TiDB Cloud: buat database, jalankan `db/schema.sql` di SQL Editor. Login awal: admin / Admin#2026 (segera ganti; user baru: `node scripts/hash.mjs PasswordBaru`, lalu INSERT ke tabel users).
2. Drive: isi ID folder foto di `functions/_lib/upload-config.js` (folderId) dan `gas/Code.gs` (ALLOWED_FOLDERS), isi SECRET di `gas/Code.gs`, Deploy > Web App (Execute as: Me, Access: Anyone), salin URL `/exec`.
3. GitHub: isi repo dengan ISI folder ini (wrangler.toml harus di akar repo, bukan di dalam subfolder).
4. Cloudflare: Workers & Pages > Create > Import a repository. Nama Worker = `project-cf` (sama dengan `name` di wrangler.toml). Build command kosong, Deploy command `npx wrangler deploy`.
5. Cloudflare > Worker > Settings > Variables and secrets (BUKAN Build variables). Tambahkan sebagai tipe **Secret**: TIDB_DATABASE_URL, AUTH_SECRET, GAS_UPLOAD_SECRET, dan GAS_UPLOAD_URL (boleh Text). Klik Deploy.
6. Cek: buka `https://<worker>.workers.dev/api/health` -> semua nilai harus `true`.
