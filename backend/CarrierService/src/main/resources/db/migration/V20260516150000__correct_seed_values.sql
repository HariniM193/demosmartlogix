-- Seed Carrier C-001 (Always runs because CarrierService owns this table)
INSERT INTO carriers (carrier_id, name, status, max_weight_kg)
VALUES ('C-001', 'Standard Logistics Carrier', 'ACTIVE', 5000.0)
    ON DUPLICATE KEY UPDATE name='Standard Logistics Carrier', status='ACTIVE';

-- Safely seed Driver and Vehicle only if the tables exist in this specific database
DELIMITER $$

CREATE PROCEDURE IF NOT EXISTS DynamicSeedOptionalTables()
BEGIN
    -- Check and seed Driver D-001 (user_id removed)
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE() AND table_name = 'drivers'
    ) THEN
        PREPARE stmt1 FROM "INSERT INTO drivers (driver_id, license_number, status, max_daily_hours)
                            VALUES ('D-001', 'L-TEST-001', 'AVAILABLE', 8)
                            ON DUPLICATE KEY UPDATE license_number='L-TEST-001', status='AVAILABLE'";
EXECUTE stmt1;
DEALLOCATE PREPARE stmt1;
END IF;

    -- Check and seed Vehicle V-001
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE() AND table_name = 'vehicles'
    ) THEN
        PREPARE stmt2 FROM "INSERT INTO vehicles (vehicle_id, type, capacity_kg, registration_number, status)
                            VALUES ('V-001', 'TRUCK', 10000.0, 'REG-001', 'AVAILABLE')
                            ON DUPLICATE KEY UPDATE type='TRUCK', registration_number='REG-001', status='AVAILABLE'";
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;
END IF;
END$$

DELIMITER ;

-- Run the procedure and clean up
CALL DynamicSeedOptionalTables();
DROP PROCEDURE IF EXISTS DynamicSeedOptionalTables;