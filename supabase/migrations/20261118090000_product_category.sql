-- Storefront sections: every product belongs to exactly one catalogue page.
--
-- Existing products are treated as women's products during the backfill; the
-- seller can move any of them to «رجالي» from the dashboard afterwards. The
-- temporary DEFAULT exists only so the backfill can run on an existing table, and
-- is dropped again so every new product has to state its category explicitly.

create type public.product_category as enum ('men', 'women');

alter table public.products
    add column category public.product_category not null default 'women';

alter table public.products
    alter column category drop default;

-- The two storefront pages filter by category and only show active products.
create index idx_products_category_active on public.products (category, is_active);
