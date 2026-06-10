ALTER TABLE users
  ADD COLUMN password_reset_token_hash VARCHAR(255) NULL AFTER refresh_token_hash,
  ADD COLUMN password_reset_expires_at TIMESTAMP NULL AFTER password_reset_token_hash;

ALTER TABLE requests
  MODIFY user_id BIGINT UNSIGNED NULL,
  ADD COLUMN customer_email VARCHAR(191) NULL AFTER total_price,
  ADD COLUMN customer_phone VARCHAR(30) NULL AFTER customer_email,
  ADD COLUMN customer_firstname VARCHAR(120) NULL AFTER customer_phone,
  ADD COLUMN customer_lastname VARCHAR(120) NULL AFTER customer_firstname,
  ADD COLUMN context_route VARCHAR(255) NULL AFTER customer_lastname,
  MODIFY status ENUM(
    'draft',
    'pending_payment',
    'submitted',
    'processing',
    'in_review',
    'awaiting_documents',
    'completed',
    'rejected',
    'cancelled'
  ) NOT NULL DEFAULT 'draft';

ALTER TABLE request_status_history
  MODIFY old_status ENUM(
    'draft',
    'pending_payment',
    'submitted',
    'processing',
    'in_review',
    'awaiting_documents',
    'completed',
    'rejected',
    'cancelled'
  ) NULL,
  MODIFY new_status ENUM(
    'draft',
    'pending_payment',
    'submitted',
    'processing',
    'in_review',
    'awaiting_documents',
    'completed',
    'rejected',
    'cancelled'
  ) NOT NULL;

ALTER TABLE packs
  ADD COLUMN benefits JSON NULL AFTER delay_days,
  ADD COLUMN recommended BOOLEAN NOT NULL DEFAULT FALSE AFTER benefits,
  ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE AFTER recommended;
