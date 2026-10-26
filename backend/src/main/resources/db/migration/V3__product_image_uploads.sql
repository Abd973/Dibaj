-- Product photos can now be uploaded from the seller's device and stored in the
-- database. The `url` column stays for images that reference an external URL.
ALTER TABLE product_images
    ADD COLUMN content_type VARCHAR(100),
    ADD COLUMN byte_size INTEGER,
    ADD COLUMN original_filename VARCHAR(255);

ALTER TABLE product_images ALTER COLUMN url DROP NOT NULL;

-- Image bytes live in their own table so product listings never load them.
CREATE TABLE product_image_data (
    image_id BIGINT PRIMARY KEY REFERENCES product_images (id) ON DELETE CASCADE,
    data BYTEA NOT NULL
);
