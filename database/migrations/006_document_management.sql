ALTER TABLE documents
  MODIFY COLUMN file VARCHAR(255) NULL,
  ADD COLUMN original_name VARCHAR(255) NULL AFTER file,
  ADD COLUMN mime_type VARCHAR(120) NULL AFTER original_name,
  ADD COLUMN size_bytes INT UNSIGNED NULL AFTER mime_type,
  ADD COLUMN status ENUM('pending', 'sent', 'validated', 'rejected', 'official_available') NOT NULL DEFAULT 'sent' AFTER type,
  ADD COLUMN rejection_reason VARCHAR(500) NULL AFTER status,
  ADD COLUMN requested_message VARCHAR(500) NULL AFTER rejection_reason,
  ADD COLUMN uploaded_by_id BIGINT UNSIGNED NULL AFTER requested_message,
  ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at,
  ADD KEY idx_documents_status (status),
  ADD KEY idx_documents_uploaded_by_id (uploaded_by_id),
  ADD CONSTRAINT fk_documents_uploaded_by FOREIGN KEY (uploaded_by_id) REFERENCES users(id) ON DELETE SET NULL;
