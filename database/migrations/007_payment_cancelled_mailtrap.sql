ALTER TABLE requests
  DROP FOREIGN KEY fk_requests_user;

ALTER TABLE requests
  MODIFY user_id BIGINT UNSIGNED NOT NULL,
  MODIFY payment_status ENUM('pending', 'paid', 'failed', 'cancelled', 'refunded') NOT NULL DEFAULT 'pending';

ALTER TABLE requests
  ADD CONSTRAINT fk_requests_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE payments
  MODIFY status ENUM('pending', 'paid', 'failed', 'cancelled', 'refunded') NOT NULL DEFAULT 'pending';

ALTER TABLE subscription_payments
  MODIFY status ENUM('pending', 'paid', 'failed', 'cancelled', 'refunded') NOT NULL DEFAULT 'pending';
