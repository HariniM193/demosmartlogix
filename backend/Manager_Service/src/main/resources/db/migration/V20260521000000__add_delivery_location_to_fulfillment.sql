-- ------------------------------------------------------------
-- Add delivery location columns to the fulfillment table.
-- Merchants capture the exact delivery address and coordinates
-- when creating a shipment so dispatchers can auto-populate
-- manifest stop lat/lng without leaving the Dispatcher Portal.
-- ------------------------------------------------------------

ALTER TABLE fulfillment
    ADD COLUMN delivery_address TEXT        NULL,
    ADD COLUMN delivery_lat     DOUBLE      NULL,
    ADD COLUMN delivery_lon     DOUBLE      NULL;
