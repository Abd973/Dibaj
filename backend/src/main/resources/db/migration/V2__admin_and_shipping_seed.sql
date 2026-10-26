CREATE TABLE admin_users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_admin_username UNIQUE (username)
);

-- Seed all 27 Egyptian governorates with a default fee of 0
-- The admin will update fees from the dashboard.
INSERT INTO shipping_rates (governorate, fee, is_enabled) VALUES
    ('القاهرة',        0, TRUE),
    ('الجيزة',         0, TRUE),
    ('الإسكندرية',    0, TRUE),
    ('الدقهلية',       0, TRUE),
    ('البحيرة',        0, TRUE),
    ('الفيوم',         0, TRUE),
    ('الغربية',        0, TRUE),
    ('الإسماعيلية',  0, TRUE),
    ('المنوفية',       0, TRUE),
    ('المنيا',         0, TRUE),
    ('القليوبية',      0, TRUE),
    ('الوادي الجديد', 0, TRUE),
    ('السويس',         0, TRUE),
    ('أسوان',          0, TRUE),
    ('أسيوط',          0, TRUE),
    ('بني سويف',      0, TRUE),
    ('بورسعيد',        0, TRUE),
    ('دمياط',          0, TRUE),
    ('جنوب سيناء',   0, TRUE),
    ('كفر الشيخ',    0, TRUE),
    ('مطروح',          0, TRUE),
    ('الأقصر',         0, TRUE),
    ('قنا',            0, TRUE),
    ('شمال سيناء',   0, TRUE),
    ('سوهاج',          0, TRUE),
    ('البحر الأحمر', 0, TRUE),
    ('الشرقية',        0, TRUE);
