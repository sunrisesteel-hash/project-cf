-- Jalankan SEKALI, satu per satu (blok per blok) di SQL Editor TiDB Cloud pada database yang sudah ada.
ALTER TABLE projects MODIFY status VARCHAR(20) NOT NULL DEFAULT 'Submit';
ALTER TABLE projects MODIFY priority VARCHAR(10) DEFAULT 'Sedang';
UPDATE projects SET status = CASE status WHEN 'Open' THEN 'Submit' WHEN 'Receive' THEN 'Received' WHEN 'Approve' THEN 'Approved' WHEN 'Proses' THEN 'Process' WHEN 'Revisi' THEN 'Revision' ELSE status END;
UPDATE project_history SET status = CASE status WHEN 'Open' THEN 'Submit' WHEN 'Receive' THEN 'Received' WHEN 'Approve' THEN 'Approved' WHEN 'Proses' THEN 'Process' WHEN 'Revisi' THEN 'Revision' ELSE status END;
ALTER TABLE projects ADD COLUMN submit_date DATE, ADD COLUMN received_date DATE, ADD COLUMN approved_date DATE, ADD COLUMN process_date DATE, ADD COLUMN revision_date DATE, ADD COLUMN finish_date DATE;
UPDATE projects SET submit_date = DATE(created_at);
UPDATE projects p SET received_date = (SELECT DATE(MIN(created_at)) FROM project_history h WHERE h.project_id = p.id AND h.status = 'Received');
UPDATE projects p SET approved_date = (SELECT DATE(MIN(created_at)) FROM project_history h WHERE h.project_id = p.id AND h.status = 'Approved');
UPDATE projects p SET process_date = (SELECT DATE(MIN(created_at)) FROM project_history h WHERE h.project_id = p.id AND h.status = 'Process');
UPDATE projects p SET revision_date = (SELECT DATE(MAX(created_at)) FROM project_history h WHERE h.project_id = p.id AND h.status = 'Revision');
UPDATE projects p SET finish_date = (SELECT DATE(MIN(created_at)) FROM project_history h WHERE h.project_id = p.id AND h.status = 'Finish');
ALTER TABLE users MODIFY role VARCHAR(20) NOT NULL DEFAULT 'user';
UPDATE users SET role = 'user' WHERE role <> 'admin';
