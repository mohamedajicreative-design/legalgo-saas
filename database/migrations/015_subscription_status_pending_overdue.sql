ALTER TABLE domiciliation_subscriptions
  MODIFY status ENUM('pending', 'active', 'overdue', 'past_due', 'cancelled', 'expired') NOT NULL DEFAULT 'active';
