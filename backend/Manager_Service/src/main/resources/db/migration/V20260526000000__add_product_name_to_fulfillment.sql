-- Add product_name column to the fulfillment table so that customers and
-- merchants can label the item being shipped (e.g. "Mobile Phone", "Apparel").
-- Nullable because existing rows and B2B flows may not provide a product name.

ALTER TABLE fulfillment
    ADD COLUMN product_name VARCHAR(255) NULL;
