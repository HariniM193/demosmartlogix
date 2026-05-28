ALTER TABLE fulfillment
ADD CONSTRAINT fk_fulfillment_merchant
FOREIGN KEY (merchant_id)
REFERENCES merchant(merchant_id)
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- 3. Add Foreign Key for Service Zone
ALTER TABLE fulfillment
ADD CONSTRAINT fk_fulfillment_service_zone
FOREIGN KEY (service_zone_id)
REFERENCES service_zone(zone_id)
ON DELETE RESTRICT
ON UPDATE CASCADE;