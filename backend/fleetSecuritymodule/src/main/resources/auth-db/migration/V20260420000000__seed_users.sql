-- Create app_users table if not exists (Hibernate might have created it, but let's be sure)
CREATE TABLE IF NOT EXISTS app_users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL
);

-- Delete existing seed users to prevent duplicates if the test is re-run
DELETE FROM app_users WHERE username IN (
    'admin@smartlogix.io',
    'merchant@smartlogix.io',
    'dispatcher@smartlogix.io',
    'driver@smartlogix.io',
    'customer@smartlogix.io',
    'manager@smartlogix.io',
    'carrier@smartlogix.io',
    'finance@smartlogix.io'
);
