-- Order source: remember which link an order came from.
--
-- A link can carry `?src=<code>`, for example the other seller's shared link
-- `https://dibaj.trade/women?src=cs`. The browser remembers the code for the
-- visit and sends it with the order; the server validates and stores it here.
--
-- This is a label only. It is never used for pricing, authorization, or who can
-- see an order; it exists so sales can be split outside the site. Orders placed
-- through a link without `?src=` keep source = null.

alter table public.orders
    add column source text,
    add constraint chk_orders_source
        check (source is null or source ~ '^[a-z0-9][a-z0-9_-]{0,31}$');

create index idx_orders_source on public.orders (source);

comment on column public.orders.source is
    'Optional code from the order link (?src=...). A label only; never used for pricing or access.';

-- Re-create place_order with the optional source. The default value keeps the
-- previous 9-argument call working while the Edge Function is redeployed.
drop function if exists public.place_order(
    bigint, jsonb, text, text, text, text, text, text, text
);

create function public.place_order(
    p_product_id bigint,
    p_items jsonb,
    p_customer_name text,
    p_customer_phone text,
    p_customer_phone_alt text,
    p_governorate text,
    p_city text,
    p_delivery_address text,
    p_notes text,
    p_source text default null
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_product public.products;
    v_threshold integer;
    v_variant_id bigint;
    v_variant_name text;
    v_quantity integer;
    v_line_total numeric(10, 2);
    v_pieces integer := 0;
    v_subtotal numeric(10, 2) := 0;
    v_shipping_fee numeric(10, 2);
    v_total numeric(10, 2);
    v_lines jsonb := '[]'::jsonb;
    v_reference text;
    v_order_id bigint;
    v_source text;
begin
    --------------------------------------------------------------- payload shape
    if p_items is null
        or jsonb_typeof(p_items) <> 'array'
        or jsonb_array_length(p_items) = 0 then
        raise exception 'empty_items';
    end if;

    -- A cap keeps a hostile payload from being turned into thousands of rows.
    if jsonb_array_length(p_items) > 20 then
        raise exception 'too_many_items';
    end if;

    -- Shape checks run before any cast so a malformed value can never raise a
    -- raw Postgres error. Quantities are 1..999 with no leading zeros.
    if exists (
        select 1
        from jsonb_array_elements(p_items) as item
        where jsonb_typeof(item) <> 'object'
           or coalesce(item ->> 'quantity', '') !~ '^[1-9][0-9]{0,2}$'
           or (
                coalesce(jsonb_typeof(item -> 'variantId'), 'null') <> 'null'
                and coalesce(item ->> 'variantId', '') !~ '^[1-9][0-9]{0,17}$'
           )
    ) then
        raise exception 'invalid_items';
    end if;

    ------------------------------------------------------------------- product
    select * into v_product
    from public.products
    where id = p_product_id and is_active;

    if not found then
        raise exception 'product_unavailable';
    end if;

    ------------------------------------------------------- destination + promo
    select fee into v_shipping_fee
    from public.shipping_rates
    where governorate = p_governorate and is_enabled;

    if not found then
        raise exception 'destination_unavailable';
    end if;

    select free_shipping_min_items into v_threshold
    from public.store_settings
    where id = 1;

    --------------------------------------------------------------- price lines
    -- Grouping by variant folds a repeated colour into one line: sending
    -- "red 1" twice means two red scarves, not two order rows.
    for v_variant_id, v_quantity in
        select (item ->> 'variantId')::bigint,
               sum((item ->> 'quantity')::integer)::integer
        from jsonb_array_elements(p_items) as item
        group by 1
        order by 1 nulls first
    loop
        v_variant_name := null;

        if v_variant_id is not null then
            select name into v_variant_name
            from public.product_variants
            where id = v_variant_id
              and product_id = v_product.id
              and is_active;

            if not found then
                raise exception 'variant_unavailable';
            end if;
        elsif exists (
            select 1
            from public.product_variants
            where product_id = v_product.id and is_active
        ) then
            -- The product has colours, so a line without one is incomplete.
            raise exception 'variant_required';
        end if;

        v_line_total := round(v_product.price * v_quantity, 2);
        v_subtotal := v_subtotal + v_line_total;
        v_pieces := v_pieces + v_quantity;

        v_lines := v_lines || jsonb_build_object(
            'variant_id', v_variant_id,
            'variant_name', v_variant_name,
            'quantity', v_quantity,
            'line_total', v_line_total
        );
    end loop;

    if v_pieces > 9999 then
        raise exception 'invalid_quantity';
    end if;

    ----------------------------------------------------------- free shipping
    -- The promotion counts every ordered piece, whatever the mix of colours.
    if coalesce(v_threshold, 0) > 0 and v_pieces >= v_threshold then
        v_shipping_fee := 0;
    end if;

    v_total := v_subtotal + v_shipping_fee;

    ---------------------------------------------------------------- source tag
    -- Normalise first: a code is lowercase, starts with a letter/digit and may
    -- contain hyphens or underscores. An empty value means "no source".
    v_source := lower(nullif(btrim(coalesce(p_source, '')), ''));

    if v_source is not null and v_source !~ '^[a-z0-9][a-z0-9_-]{0,31}$' then
        raise exception 'invalid_source';
    end if;

    ------------------------------------------------------------------ persist
    loop
        v_reference := 'ORD-'
            || to_char((now() at time zone 'utc'), 'YYMMDD')
            || '-'
            || lpad((100000 + floor(random() * 900000))::bigint::text, 6, '0');
        exit when not exists (
            select 1 from public.orders where order_reference = v_reference
        );
    end loop;

    insert into public.orders (
        order_reference, source, customer_name, customer_phone, customer_phone_alt,
        governorate, city, delivery_address, notes,
        subtotal, shipping_fee, total, status
    ) values (
        v_reference,
        v_source,
        btrim(p_customer_name),
        btrim(p_customer_phone),
        nullif(btrim(coalesce(p_customer_phone_alt, '')), ''),
        p_governorate,
        btrim(p_city),
        btrim(p_delivery_address),
        nullif(btrim(coalesce(p_notes, '')), ''),
        v_subtotal,
        v_shipping_fee,
        v_total,
        'NEW'
    )
    returning id into v_order_id;

    insert into public.order_items (
        order_id, product_id, variant_id, product_name, variant_name,
        unit_price, quantity, line_total
    )
    select
        v_order_id,
        v_product.id,
        (line ->> 'variant_id')::bigint,
        v_product.name,
        line ->> 'variant_name',
        v_product.price,
        (line ->> 'quantity')::integer,
        (line ->> 'line_total')::numeric
    from jsonb_array_elements(v_lines) as line;

    return v_reference;
end;
$$;

comment on function public.place_order(
    bigint, jsonb, text, text, text, text, text, text, text, text
) is
    'Creates an order and one item per colour atomically, pricing everything from the database and recording the optional link source.';

-- Only the Edge Function (service role) may call this; it is a security-definer
-- function, so leaving it callable by anon would let anyone write orders.
revoke all on function public.place_order(
    bigint, jsonb, text, text, text, text, text, text, text, text
) from public, anon, authenticated;

-- PostgREST caches function signatures; tell it to pick up the new one.
notify pgrst, 'reload schema';
