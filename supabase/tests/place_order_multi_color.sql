-- Test harness for the multi-colour place_order.
-- Run against a scratch database: no Supabase project or Docker needed.
--   createdb dibaj_test
--   psql -d dibaj_test -v ON_ERROR_STOP=1 -f supabase/tests/place_order_multi_color.sql
\set ON_ERROR_STOP on

-- Supabase provisions these API roles; a plain Postgres has none of them.
do $$
begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then
        create role anon nologin;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then
        create role authenticated nologin;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then
        create role service_role nologin;
    end if;
end $$;

create schema auth;
create table auth.users (id uuid primary key);

create schema storage;
create table storage.buckets (
    id text primary key,
    name text,
    public boolean,
    file_size_limit bigint,
    allowed_mime_types text[]
);

-- Paths are relative to the repository root; run psql from there.
\i supabase/migrations/20261103090000_init_schema.sql
\i supabase/migrations/20261107090000_multi_color_orders.sql
\i supabase/migrations/20261108090000_product_compare_at_price.sql
\i supabase/migrations/20261118090000_product_category.sql
\i supabase/migrations/20261212090000_order_source.sql
\i supabase/migrations/20261214090000_checkout_leads.sql
\i supabase/migrations/20261217090000_checkout_lead_tag.sql
\i supabase/migrations/20261219090000_push_subscriptions.sql

-- ---------------------------------------------------------------- fixtures
insert into public.products (id, name, price, category, is_active)
values
    (1, 'شال', 500.00, 'women', true),
    (2, 'شال غير متاح', 300.00, 'women', false),
    (3, 'شال بلا ألوان', 250.00, 'men', true);

insert into public.product_variants (id, product_id, name, is_active)
values (1, 1, 'أحمر', true), (2, 1, 'بيج', true), (3, 1, 'أزرق قديم', false), (4, 3, 'غير مستخدم', false);

insert into public.shipping_rates (governorate, fee) values ('القاهرة', 60.00), ('أسوان', 0);
update public.shipping_rates set is_enabled = false where governorate = 'أسوان';

insert into public.store_settings (id, free_shipping_min_items) values (1, 0);

-- ---------------------------------------------------------------- helpers
create function pg_temp.expect_error(label text, expected text, stmt text) returns void
language plpgsql as $$
begin
    begin
        execute stmt;
        raise exception 'FAIL %: expected error %, but the call succeeded', label, expected;
    exception when others then
        if sqlerrm <> expected then
            raise exception 'FAIL %: expected %, got %', label, expected, sqlerrm;
        end if;
    end;
    raise notice 'ok: %', label;
end;
$$;

create function pg_temp.customer() returns text
language sql as $$ select '2026-11-07' $$;

-- ---------------------------------------------------------------- happy path
select public.place_order(1, '[{"variantId":1,"quantity":1},{"variantId":2,"quantity":2}]'::jsonb,
    'عميل تجريبي', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);

do $$
declare o public.orders; n integer; line record;
begin
    select * into o from public.orders order by id desc limit 1;

    if o.subtotal <> 1500.00 then raise exception 'FAIL subtotal: %', o.subtotal; end if;
    if o.shipping_fee <> 60.00 then raise exception 'FAIL shipping: %', o.shipping_fee; end if;
    if o.total <> 1560.00 then raise exception 'FAIL total: %', o.total; end if;

    -- No `?src=` on the order: the tag stays empty.
    if o.source is not null then raise exception 'FAIL default source: %', o.source; end if;

    select count(*) into n from public.order_items where order_id = o.id;
    if n <> 2 then raise exception 'FAIL item count: %', n; end if;

    select variant_name, quantity, line_total into line
    from public.order_items where order_id = o.id and variant_name = 'بيج';
    if line.quantity <> 2 or line.line_total <> 1000.00 then
        raise exception 'FAIL beige line: % %', line.quantity, line.line_total;
    end if;

    raise notice 'ok: two colours in one order';
end $$;

-- ---------------------------------------------------------------- source tag
do $$
declare o public.orders;
begin
    -- Hyphens are allowed and the code is normalised to lowercase.
    perform public.place_order(1, '[{"variantId":1,"quantity":1}]'::jsonb,
        'عميل تجريبي', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null, 'My-Ad');

    select * into o from public.orders order by id desc limit 1;

    if o.source <> 'my-ad' then raise exception 'FAIL source: %', o.source; end if;
    raise notice 'ok: link source is stored (lowercase, hyphens allowed)';
end $$;

select pg_temp.expect_error('invalid source', 'invalid_source', $q$
    select public.place_order(1, '[{"variantId":1,"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null, 'bad source!')
$q$);

-- ------------------------------------------------- duplicate colour folding
do $$
declare o public.orders; n integer; q integer;
begin
    perform public.place_order(1, '[{"variantId":1,"quantity":1},{"variantId":1,"quantity":2}]'::jsonb,
        'عميل تجريبي', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);

    select * into o from public.orders order by id desc limit 1;
    select count(*), sum(quantity) into n, q from public.order_items where order_id = o.id;

    if n <> 1 or q <> 3 then raise exception 'FAIL fold: % rows, % pieces', n, q; end if;
    raise notice 'ok: repeated colour folded into one line';
end $$;

-- --------------------------------------------------------- free shipping
update public.store_settings set free_shipping_min_items = 3;

do $$
declare o public.orders;
begin
    perform public.place_order(1, '[{"variantId":1,"quantity":1},{"variantId":2,"quantity":2}]'::jsonb,
        'عميل تجريبي', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);

    select * into o from public.orders order by id desc limit 1;

    if o.shipping_fee <> 0 then raise exception 'FAIL promo shipping: %', o.shipping_fee; end if;
    if o.total <> 1500.00 then raise exception 'FAIL promo total: %', o.total; end if;
    raise notice 'ok: free shipping counts all pieces';
end $$;

update public.store_settings set free_shipping_min_items = 0;

-- --------------------------------------------------------- product without colours
do $$
declare o public.orders; line record;
begin
    perform public.place_order(3, '[{"variantId":null,"quantity":2}]'::jsonb,
        'عميل تجريبي', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);

    select * into o from public.orders order by id desc limit 1;
    select * into line from public.order_items where order_id = o.id;

    if line.variant_name is not null or line.quantity <> 2 or o.subtotal <> 500.00 then
        raise exception 'FAIL plain product: %, %, %', line.variant_name, line.quantity, o.subtotal;
    end if;
    raise notice 'ok: product without colours still orders';
end $$;

-- --------------------------------------------------------- price snapshot
do $$
declare before_price numeric; after_price numeric; new_order_id bigint;
begin
    perform public.place_order(1, '[{"variantId":1,"quantity":2}]'::jsonb,
        'عميل تجريبي', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);

    select max(o.id) into new_order_id from public.orders o;
    select i.unit_price into before_price from public.order_items i where i.order_id = new_order_id;

    update public.products set price = 999.00 where id = 1;
    select i.unit_price into after_price from public.order_items i where i.order_id = new_order_id;
    update public.products set price = 500.00 where id = 1;

    if before_price <> after_price or after_price <> 500.00 then
        raise exception 'FAIL snapshot: % -> %', before_price, after_price;
    end if;
    raise notice 'ok: unit price is snapshotted';
end $$;

-- --------------------------------------------------------------- rejections
select pg_temp.expect_error('empty items', 'empty_items', $q$
    select public.place_order(1, '[]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('null items', 'empty_items', $q$
    select public.place_order(1, null, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('zero quantity', 'invalid_items', $q$
    select public.place_order(1, '[{"variantId":1,"quantity":0}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('quantity over 999', 'invalid_items', $q$
    select public.place_order(1, '[{"variantId":1,"quantity":1000}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('fractional quantity', 'invalid_items', $q$
    select public.place_order(1, '[{"variantId":1,"quantity":1.5}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('non-numeric quantity', 'invalid_items', $q$
    select public.place_order(1, '[{"variantId":1,"quantity":"abc"}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('missing variantId', 'variant_required', $q$
    select public.place_order(1, '[{"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('variant of another product', 'variant_unavailable', $q$
    select public.place_order(3, '[{"variantId":1,"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('inactive variant', 'variant_unavailable', $q$
    select public.place_order(1, '[{"variantId":3,"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('inactive product', 'product_unavailable', $q$
    select public.place_order(2, '[{"variantId":1,"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('missing product', 'product_unavailable', $q$
    select public.place_order(999, '[{"variantId":1,"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('disabled destination', 'destination_unavailable', $q$
    select public.place_order(1, '[{"variantId":1,"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'أسوان', 'مدينة نصر', 'شارع 9', null)
$q$);

select pg_temp.expect_error('unknown destination', 'destination_unavailable', $q$
    select public.place_order(1, '[{"variantId":1,"quantity":1}]'::jsonb, 'عميل', '01012345678', null, 'الجيزة', 'مدينة نصر', 'شارع 9', null)
$q$);

-- --------------------------------------------- a rejected call writes nothing
do $$
declare orders_before bigint; orders_after bigint; items_before bigint; items_after bigint;
begin
    select count(*) into orders_before from public.orders;
    select count(*) into items_before from public.order_items;

    begin
        perform public.place_order(1, '[{"variantId":1,"quantity":1},{"variantId":999,"quantity":1}]'::jsonb,
            'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);
    exception when others then null;
    end;

    select count(*) into orders_after from public.orders;
    select count(*) into items_after from public.order_items;

    if orders_before <> orders_after or items_before <> items_after then
        raise exception 'FAIL partial write: %/% -> %/%', orders_before, items_before, orders_after, items_after;
    end if;
    raise notice 'ok: failed order leaves no rows behind';
end $$;

-- ------------------------------------------------------- compare-at price
-- The crossed-out «بدل» price is display-only and must beat the charged price.
update public.products set compare_at_price = 900.00 where id = 1;

select pg_temp.expect_error(
    'compare-at price below the charged price is rejected',
    'new row for relation "products" violates check constraint "chk_products_compare_at_price"',
    $sql$update public.products set compare_at_price = 400.00 where id = 1$sql$
);

-- Two scarves at 500 still cost 1000, even though the card shows «500 بدل 900».
do $$
declare o public.orders; line record;
begin
    perform public.place_order(1, '[{"variantId":1,"quantity":2}]'::jsonb,
        'عميل تجريبي', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);

    select * into o from public.orders order by id desc limit 1;
    select * into line from public.order_items where order_id = o.id;

    if line.unit_price <> 500.00 or o.subtotal <> 1000.00 then
        raise exception 'FAIL compare-at leaked into the order: %, %', line.unit_price, o.subtotal;
    end if;
    raise notice 'ok: orders charge the normal price, never the compare-at price';
end $$;

-- ------------------------------------------------------------ abandoned leads
do $$
declare lead public.checkout_leads;
begin
    perform public.save_checkout_lead(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
        '01012345678',
        '  عميل متردد  ',
        1,
        '[{"variantId":1,"quantity":2},{"variantId":2,"quantity":1}]'::jsonb,
        'القاهرة', 'مدينة نصر', 'شارع 9', 'My-Ad');

    select * into lead from public.checkout_leads
    where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;

    if lead.status <> 'OPEN' then raise exception 'FAIL lead status: %', lead.status; end if;
    if lead.customer_name <> 'عميل متردد' then raise exception 'FAIL lead name: %', lead.customer_name; end if;
    if lead.source <> 'my-ad' then raise exception 'FAIL lead source: %', lead.source; end if;
    if lead.tag <> 'INCOMPLETE' then raise exception 'FAIL default lead tag: %', lead.tag; end if;
    if lead.product_name <> 'شال' then raise exception 'FAIL lead product: %', lead.product_name; end if;
    if jsonb_array_length(lead.items) <> 2 then raise exception 'FAIL lead items: %', lead.items; end if;
    if lead.items -> 0 ->> 'variant_name' <> 'أحمر'
        or (lead.items -> 0 ->> 'quantity')::integer <> 2 then
        raise exception 'FAIL lead colour snapshot: %', lead.items;
    end if;

    raise notice 'ok: a valid phone is saved as one open lead with a colour snapshot';
end $$;

-- The same form saves again: it must not create a second row.
do $$
declare n integer; lead public.checkout_leads;
begin
    perform public.save_checkout_lead(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
        '01098765432', 'اسم محدث', 1, '[]'::jsonb, '', '', '', null);

    select count(*) into n from public.checkout_leads
    where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;
    if n <> 1 then raise exception 'FAIL duplicate leads: %', n; end if;

    select * into lead from public.checkout_leads
    where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;
    if lead.customer_phone <> '01098765432' or lead.customer_name <> 'اسم محدث' then
        raise exception 'FAIL lead update: %, %', lead.customer_phone, lead.customer_name;
    end if;
    if lead.source is not null then raise exception 'FAIL cleared source: %', lead.source; end if;

    raise notice 'ok: repeated saves update the same lead row';
end $$;

-- The seller's tag is independent of form saves and only allows its two values.
do $$
declare lead public.checkout_leads; rejected boolean := false;
begin
    update public.checkout_leads set tag = 'COMPLETED'
    where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;

    perform public.save_checkout_lead(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
        '01011112222', 'اسم بعد الوسم', 1, '[]'::jsonb, null, null, null, null);

    select * into lead from public.checkout_leads
    where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;

    if lead.tag <> 'COMPLETED' or lead.customer_phone <> '01011112222' then
        raise exception 'FAIL completed tag after save: %, %', lead.tag, lead.customer_phone;
    end if;

    begin
        update public.checkout_leads set tag = 'DONE'
        where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;
    exception when check_violation then rejected := true;
    end;

    if not rejected then raise exception 'FAIL invalid lead tag accepted'; end if;

    update public.checkout_leads set tag = 'INCOMPLETE'
    where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;

    select * into lead from public.checkout_leads
    where checkout_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;
    if lead.tag <> 'INCOMPLETE' then raise exception 'FAIL moved back tag: %', lead.tag; end if;

    raise notice 'ok: lead tag moves between INCOMPLETE and COMPLETED and survives saves';
end $$;

-- Dismissing hides the lead for good; a late save must not bring it back.
do $$
declare result text; s text;
begin
    perform public.save_checkout_lead(
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        '01012345678', null, 1, '[]'::jsonb, null, null, null, null);

    update public.checkout_leads set status = 'DISMISSED'
    where checkout_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid;

    result := public.save_checkout_lead(
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        '01098765432', null, 1, '[]'::jsonb, null, null, null, null);

    select status into s from public.checkout_leads
    where checkout_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid;

    if result <> 'IGNORED' or s <> 'DISMISSED' then
        raise exception 'FAIL dismissed lead reopened: %, %', result, s;
    end if;
    raise notice 'ok: a dismissed lead is not reopened by a late save';
end $$;

-- Converted by the order: a save that arrives late must not reopen it.
do $$
declare result text; s text;
begin
    perform public.save_checkout_lead(
        'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid,
        '01012345678', null, 1, '[]'::jsonb, null, null, null, null);

    update public.checkout_leads set status = 'CONVERTED'
    where checkout_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid;

    result := public.save_checkout_lead(
        'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid,
        '01098765432', null, 1, '[]'::jsonb, null, null, null, null);

    select status into s from public.checkout_leads
    where checkout_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid;

    if result <> 'IGNORED' or s <> 'CONVERTED' then
        raise exception 'FAIL converted lead reopened: %, %', result, s;
    end if;
    raise notice 'ok: a converted lead is not reopened by a late save';
end $$;

select pg_temp.expect_error('invalid lead phone', 'invalid_phone', $q$
    select public.save_checkout_lead(
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
        '0101234', null, 1, '[]'::jsonb, null, null, null, null)
$q$);

select pg_temp.expect_error('a colour from another product', 'invalid_items', $q$
    select public.save_checkout_lead(
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
        '01012345678', null, 1, '[{"variantId":4,"quantity":1}]'::jsonb, null, null, null, null)
$q$);

-- ------------------------------------------------- totals always reconcile
do $$
declare bad integer;
begin
    select count(*) into bad
    from public.orders o
    where o.subtotal <> (select coalesce(sum(line_total), 0) from public.order_items i where i.order_id = o.id)
       or o.total <> o.subtotal + o.shipping_fee;

    if bad <> 0 then raise exception 'FAIL reconciliation: % orders', bad; end if;
    raise notice 'ok: subtotal and total match the stored lines';
end $$;

-- ------------------------------------------------- push subscriptions
do $$
declare owner uuid := '11111111-1111-4111-8111-111111111111'; rejected boolean := false;
begin
    insert into auth.users (id) values (owner) on conflict do nothing;

    insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
    values (owner, 'https://push.example/abc', 'p256dh-value', 'auth-value');

    -- The same endpoint belongs to one browser, so re-subscribing updates the
    -- existing row instead of adding a duplicate.
    insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
    values (owner, 'https://push.example/abc', 'newer-p256dh', 'auth-value')
    on conflict (endpoint) do update set p256dh = excluded.p256dh;

    if (select count(*) from public.push_subscriptions where endpoint = 'https://push.example/abc') <> 1 then
        raise exception 'FAIL duplicate push endpoint row';
    end if;

    begin
        insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
        values (owner, 'https://push.example/abc', 'x', 'y');
    exception when unique_violation then rejected := true;
    end;

    if not rejected then raise exception 'FAIL duplicate push endpoint accepted'; end if;

    raise notice 'ok: push subscriptions keep one row per endpoint';
end $$;

-- ------------------------------------------------- anon cannot call the function
do $$
declare blocked boolean := false;
begin
    execute 'set local role anon';
    begin
        perform public.place_order(1, '[{"variantId":1,"quantity":1}]'::jsonb,
            'عميل', '01012345678', null, 'القاهرة', 'مدينة نصر', 'شارع 9', null);
    exception when insufficient_privilege then blocked := true;
    end;
    execute 'reset role';

    if not blocked then raise exception 'FAIL: anon could execute place_order'; end if;
    raise notice 'ok: anon is denied execute';
end $$;

do $$
declare blocked boolean := false;
begin
    execute 'set local role anon';
    begin
        perform public.save_checkout_lead(
            'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid,
            '01012345678', null, 1, '[]'::jsonb, null, null, null, null);
    exception when insufficient_privilege then blocked := true;
    end;
    execute 'reset role';

    if not blocked then raise exception 'FAIL: anon could execute save_checkout_lead'; end if;
    raise notice 'ok: anon is denied execute on lead saving';
end $$;

select 'ALL TESTS PASSED' as result;
