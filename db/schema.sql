-- Instalasi BARU. Untuk database yang sudah berjalan gunakan db/migrate.sql
CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) NOT NULL UNIQUE, name VARCHAR(100) NOT NULL,
  password_hash VARCHAR(200) NOT NULL, role VARCHAR(20) NOT NULL DEFAULT 'user', -- 'admin' | 'user'
  active TINYINT(1) DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS projects (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE, title VARCHAR(200) NOT NULL,
  description TEXT, category VARCHAR(60), priority VARCHAR(10) DEFAULT 'Sedang', due_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'Submit', -- Submit | Received | Approved | Process | Revision | Finish
  submit_date DATE, received_date DATE, approved_date DATE, process_date DATE, revision_date DATE, finish_date DATE,
  created_by_name VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, INDEX idx_status (status));
CREATE TABLE IF NOT EXISTS project_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, project_id BIGINT NOT NULL, status VARCHAR(20) NOT NULL,
  note VARCHAR(500), by_name VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_p (project_id));
CREATE TABLE IF NOT EXISTS files (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, target VARCHAR(50) NOT NULL, drive_file_id VARCHAR(100) NOT NULL UNIQUE,
  file_name VARCHAR(255) NOT NULL, original_name VARCHAR(255), mime_type VARCHAR(100), size_bytes INT,
  file_url VARCHAR(500) NOT NULL, thumb_url VARCHAR(500), ref_table VARCHAR(64), ref_id BIGINT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_ref (ref_table, ref_id));
-- Admin awal: admin / Admin#2026 (GANTI segera lewat menu Pengaturan > Kelola User > Reset password)
INSERT INTO users (username,name,password_hash,role) VALUES ('admin','Administrator','e168dddeecf2a811$50bdee2a5f81f57edac5fc159ab63a6539d60c6733cda5f44f2c157174ee88c2','admin');
