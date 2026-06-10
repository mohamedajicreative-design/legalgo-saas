CREATE TABLE IF NOT EXISTS domiciliation_plans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `key` VARCHAR(40) NOT NULL,
  title VARCHAR(120) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  duration_months INT NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_domiciliation_plans_key (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO domiciliation_plans (`key`, title, amount, duration_months, active)
VALUES
  ('monthly', 'Mensuel', 15.00, 1, TRUE),
  ('annual', 'Annuel', 135.00, 12, TRUE),
  ('biannual', 'Bi-annuel', 270.00, 24, TRUE)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  amount = VALUES(amount),
  duration_months = VALUES(duration_months),
  active = VALUES(active);

ALTER TABLE payments
  DROP FOREIGN KEY fk_payments_request;

ALTER TABLE payments
  MODIFY request_id BIGINT UNSIGNED NULL;

ALTER TABLE payments
  ADD CONSTRAINT fk_payments_request FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE;

ALTER TABLE domiciliation_subscriptions
  DROP FOREIGN KEY fk_domiciliation_subscriptions_request;

ALTER TABLE domiciliation_subscriptions
  MODIFY request_id BIGINT UNSIGNED NULL,
  ADD COLUMN plan_id BIGINT UNSIGNED NULL AFTER request_id,
  ADD COLUMN amount DECIMAL(10,2) NULL AFTER formula,
  ADD COLUMN stripe_subscription_id VARCHAR(255) NULL AFTER renewal_date,
  ADD COLUMN started_at TIMESTAMP NULL AFTER stripe_subscription_id,
  ADD COLUMN expires_at DATE NULL AFTER started_at,
  ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER status,
  ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at,
  ADD KEY idx_domiciliation_subscriptions_plan_id (plan_id),
  ADD UNIQUE KEY uq_domiciliation_subscriptions_stripe_subscription_id (stripe_subscription_id);

UPDATE domiciliation_subscriptions subscription
LEFT JOIN domiciliation_plans plan
  ON plan.title = subscription.formula
SET
  subscription.plan_id = COALESCE(subscription.plan_id, plan.id),
  subscription.amount = COALESCE(subscription.amount, subscription.monthly_price),
  subscription.started_at = COALESCE(subscription.started_at, TIMESTAMP(subscription.start_date)),
  subscription.expires_at = COALESCE(subscription.expires_at, subscription.renewal_date);

ALTER TABLE domiciliation_subscriptions
  ADD CONSTRAINT fk_domiciliation_subscriptions_request FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_domiciliation_subscriptions_plan FOREIGN KEY (plan_id) REFERENCES domiciliation_plans(id) ON DELETE RESTRICT;
