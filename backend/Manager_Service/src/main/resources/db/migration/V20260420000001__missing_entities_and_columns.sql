
-- Missing Domains creation

CREATE TABLE IF NOT EXISTS depot (
    depot_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    address_json JSON,
    time_zone VARCHAR(100),
    capacity_json JSON,
    status VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS merchant (
    merchant_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    contact_info_json JSON,
    billing_terms_json JSON,
    status VARCHAR(50)
);

