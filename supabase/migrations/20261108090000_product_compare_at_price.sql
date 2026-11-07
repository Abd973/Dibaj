-- Two prices per product: the price the customer pays (`price`) and an optional
-- "compare at" price shown crossed out next to it, e.g. «٧٥٠ بدل ٨٥٠».
--
-- Only `price` is ever charged: place_order() reads products.price, so this
-- column cannot change order totals. The constraint keeps the pair meaningful,
-- so a crossed-out price can never be lower than (or equal to) the real one.
alter table public.products
    add column compare_at_price numeric(10, 2);

alter table public.products
    add constraint chk_products_compare_at_price
    check (compare_at_price is null or compare_at_price > price);

notify pgrst, 'reload schema';
