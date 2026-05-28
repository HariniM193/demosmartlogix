-- Add ingestion-pipeline columns introduced by the order-ingestion redesign.
-- postal_code is the primary key for zone matching.
-- channel records the ingestion source (REST / CSV / MARKETPLACE).

ALTER TABLE fulfillment
    ADD COLUMN delivery_postal_code VARCHAR(20) NULL,
    ADD COLUMN channel              VARCHAR(30) NULL;
