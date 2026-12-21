-- PERHATIAN: skema BARU (v3). Baris DROP di bawah menghapus data lama. Jalankan sekali di database hse_project_cf.
DROP TABLE IF EXISTS reminders; DROP TABLE IF EXISTS project_history; DROP TABLE IF EXISTS files;
DROP TABLE IF EXISTS projects; DROP TABLE IF EXISTS users; DROP TABLE IF EXISTS settings;
CREATE TABLE users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, user_code VARCHAR(12) NOT NULL UNIQUE,            -- U001, U002, ...
  username VARCHAR(50) NOT NULL UNIQUE, password_hash VARCHAR(200) NOT NULL,
  name VARCHAR(100) NOT NULL, gender VARCHAR(12), position VARCHAR(80), department VARCHAR(80),
  role VARCHAR(20) NOT NULL DEFAULT 'pengguna',                                            -- admin | pengguna | approval | operator
  active TINYINT(1) DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE projects (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(12) NOT NULL UNIQUE,                  -- P0001, P0002, ...
  title VARCHAR(200) NOT NULL, description TEXT, drive_link VARCHAR(500) NOT NULL, due_date DATE,
  status VARCHAR(12) NOT NULL DEFAULT 'Open',                                              -- Open|Receive|Approve|Proses|Revisi|Finish
  submit_date DATE, received_date DATE, approved_date DATE, process_date DATE, revision_date DATE,
  revision_count INT DEFAULT 0, finish_date DATE, created_by_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_status (status));
CREATE TABLE project_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, project_id BIGINT NOT NULL, status VARCHAR(12) NOT NULL,
  note VARCHAR(500), by_name VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_p (project_id));
CREATE TABLE reminders (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, remind_date DATE NOT NULL, project_id BIGINT NOT NULL,
  project_code VARCHAR(12), project_title VARCHAR(200), status VARCHAR(12), note VARCHAR(200), by_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_d (remind_date));
CREATE TABLE files (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, target VARCHAR(50) NOT NULL, drive_file_id VARCHAR(100) NOT NULL UNIQUE,
  file_name VARCHAR(255) NOT NULL, original_name VARCHAR(255), mime_type VARCHAR(100), size_bytes INT,
  file_url VARCHAR(500) NOT NULL, thumb_url VARCHAR(500), ref_table VARCHAR(64), ref_id BIGINT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_ref (ref_table, ref_id));
CREATE TABLE settings (k VARCHAR(40) PRIMARY KEY, v MEDIUMTEXT);
DROP TABLE IF EXISTS email_recipients;
CREATE TABLE email_recipients (id BIGINT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(100) NOT NULL UNIQUE, name VARCHAR(100), active TINYINT(1) DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
DROP TABLE IF EXISTS project_process;
CREATE TABLE IF NOT EXISTS project_process (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, project_id BIGINT NOT NULL,
  stage VARCHAR(20) NOT NULL,                                  -- Buying | Laser Cutting | Bending | Welding | Finishing
  description TEXT, budget BIGINT NOT NULL DEFAULT 0,          -- rupiah, tanpa desimal
  status VARCHAR(20) NOT NULL DEFAULT 'Belum Mulai',           -- Belum Mulai | Proses | Selesai
  created_by_name VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_pp (project_id));
-- Admin awal: admin / Admin12345 (GANTI lewat Manajemen User > Edit)
INSERT INTO users (user_code,username,password_hash,name,gender,position,department,role) VALUES
 ('U001','admin','a1b2c3d4e5f60718$3be7f0285bfe91a3d13e41e542ac3500e2f5b4135ce526dcdaab509d6173966f','Administrator','Laki-laki','Administrator','HSE','admin');
