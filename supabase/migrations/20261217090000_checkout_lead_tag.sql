-- Seller-controlled tag for abandoned-checkout leads.
--
-- Incomplete forms are shown inside the main «الطلبات» list, not in a separate
-- tab. Every open lead starts «غير مكتمل» (INCOMPLETE); the seller can move it
-- to «مكتمل» (COMPLETED) after handling the customer, or back again.
--
-- `status` stays the hidden lifecycle: OPEN means it is listed, CONVERTED is
-- set when the customer submits the matching real order, and DISMISSED when the
-- seller deletes the lead. Saving the form never changes the seller's tag.

alter table public.checkout_leads
    add column tag varchar(20) not null default 'INCOMPLETE',
    add constraint chk_checkout_leads_tag
        check (tag in ('INCOMPLETE', 'COMPLETED'));

comment on column public.checkout_leads.tag is
    'Seller-visible tag: INCOMPLETE (غير مكتمل) or COMPLETED (مكتمل).';

comment on table public.checkout_leads is
    'Phone-first leads from an order form that was started but not submitted. Listed inside the orders page with the INCOMPLETE/COMPLETED tag; never priced as orders.';

notify pgrst, 'reload schema';
