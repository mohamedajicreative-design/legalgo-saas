ALTER TABLE notifications
  MODIFY user_id BIGINT UNSIGNED NULL;

SET @add_role_target = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE notifications ADD COLUMN role_target VARCHAR(40) NULL AFTER user_id',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'notifications'
    AND COLUMN_NAME = 'role_target'
);
PREPARE stmt FROM @add_role_target;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @add_role_index = (
  SELECT IF(
    COUNT(*) = 0,
    'CREATE INDEX IDX_notifications_role_created ON notifications (role_target, created_at)',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'notifications'
    AND INDEX_NAME = 'IDX_notifications_role_created'
);
PREPARE stmt FROM @add_role_index;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
