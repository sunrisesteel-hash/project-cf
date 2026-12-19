-- Untuk database v3 yang SUDAH berjalan: jalankan ini saja (tidak menghapus data)
CREATE TABLE IF NOT EXISTS email_recipients (id BIGINT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(100) NOT NULL UNIQUE, name VARCHAR(100), active TINYINT(1) DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
