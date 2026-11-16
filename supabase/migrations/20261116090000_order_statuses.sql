-- The seller's real fulfilment workflow: contact the customer, confirm, then
-- record whether the courier handed the order over or not. This replaces the
-- original generic statuses (PREPARING/SHIPPED/DELIVERED/CANCELLED).

-- Drop the old constraint first so the remapping below can run.
alter table public.orders drop constraint if exists chk_orders_status;

-- Rewrite existing orders to the closest new status so no historical order is
-- left with a value the new constraint rejects.
update public.orders set status = 'CONFIRMED' where status in ('PREPARING', 'SHIPPED');
update public.orders set status = 'RECEIVED' where status = 'DELIVERED';
update public.orders set status = 'REJECTED' where status = 'CANCELLED';

alter table public.orders
    add constraint chk_orders_status check (status in (
        'NEW', 'CONTACTING', 'CONFIRMED', 'RECEIVED', 'REJECTED', 'NO_SHOW'
    ));
