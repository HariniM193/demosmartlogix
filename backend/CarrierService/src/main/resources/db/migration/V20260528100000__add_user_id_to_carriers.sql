-- Link carriers to their owning CARRIER_MANAGER user account in auth-service.
ALTER TABLE carriers ADD COLUMN user_id BIGINT;
