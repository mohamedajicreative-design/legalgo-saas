UPDATE requests SET status = 'documents_requested' WHERE status = 'awaiting_documents';
UPDATE requests SET status = 'documents_received' WHERE status = 'submitted';
UPDATE requests SET status = 'processing' WHERE status = 'in_review';

UPDATE request_status_history SET old_status = 'documents_requested' WHERE old_status = 'awaiting_documents';
UPDATE request_status_history SET old_status = 'documents_received' WHERE old_status = 'submitted';
UPDATE request_status_history SET old_status = 'processing' WHERE old_status = 'in_review';
UPDATE request_status_history SET new_status = 'documents_requested' WHERE new_status = 'awaiting_documents';
UPDATE request_status_history SET new_status = 'documents_received' WHERE new_status = 'submitted';
UPDATE request_status_history SET new_status = 'processing' WHERE new_status = 'in_review';

ALTER TABLE requests
  MODIFY status ENUM(
    'draft',
    'pending_payment',
    'documents_requested',
    'documents_received',
    'processing',
    'completed',
    'rejected',
    'cancelled'
  ) NOT NULL DEFAULT 'draft';

ALTER TABLE request_status_history
  MODIFY old_status ENUM(
    'draft',
    'pending_payment',
    'documents_requested',
    'documents_received',
    'processing',
    'completed',
    'rejected',
    'cancelled'
  ) NULL,
  MODIFY new_status ENUM(
    'draft',
    'pending_payment',
    'documents_requested',
    'documents_received',
    'processing',
    'completed',
    'rejected',
    'cancelled'
  ) NOT NULL;

SET @add_requested_by_admin = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE documents ADD COLUMN requested_by_admin TINYINT(1) NOT NULL DEFAULT 0 AFTER requested_message',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'documents'
    AND COLUMN_NAME = 'requested_by_admin'
);
PREPARE stmt FROM @add_requested_by_admin;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @add_requested_at = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE documents ADD COLUMN requested_at TIMESTAMP NULL AFTER requested_by_admin',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'documents'
    AND COLUMN_NAME = 'requested_at'
);
PREPARE stmt FROM @add_requested_at;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  request_id BIGINT UNSIGNED NULL,
  type VARCHAR(80) NOT NULL,
  title VARCHAR(191) NOT NULL,
  message TEXT NOT NULL,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX IDX_notifications_user_created (user_id, created_at),
  INDEX IDX_notifications_request (request_id),
  CONSTRAINT FK_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT FK_notifications_request FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
