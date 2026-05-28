-- Seed Merchant 1
INSERT INTO merchant (merchant_id, name, status) VALUES (1, 'SmartLogix Global Merchant', 'ACTIVE')
ON DUPLICATE KEY UPDATE name='SmartLogix Global Merchant', status='ACTIVE';

-- Seed Depot 1
INSERT INTO depot (depot_id, name, status) VALUES (1, 'Main Distribution Center', 'ACTIVE')
ON DUPLICATE KEY UPDATE name='Main Distribution Center', status='ACTIVE';
