-- City management was removed from the admin dashboard, so the reordering
-- helper it used has no callers left. The cities table and its public read
-- endpoint stay: the storefront order form still needs the list.
drop function if exists public.move_city(bigint, text);
