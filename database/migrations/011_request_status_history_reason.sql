ALTER TABLE request_status_history
  ADD COLUMN reason VARCHAR(500) NULL AFTER changed_by;
