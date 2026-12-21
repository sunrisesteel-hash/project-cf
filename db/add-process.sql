-- Untuk database v3.x yang SUDAH berjalan: jalankan ini saja (tidak menghapus data)
CREATE TABLE IF NOT EXISTS project_process (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, project_id BIGINT NOT NULL,
  stage VARCHAR(20) NOT NULL,                                  -- Buying | Laser Cutting | Bending | Welding | Finishing
  description TEXT, budget BIGINT NOT NULL DEFAULT 0,          -- rupiah, tanpa desimal
  status VARCHAR(20) NOT NULL DEFAULT 'Belum Mulai',           -- Belum Mulai | Proses | Selesai
  created_by_name VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_pp (project_id));
