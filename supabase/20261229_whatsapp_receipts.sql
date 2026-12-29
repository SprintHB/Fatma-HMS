alter table public.whatsapp_outbox
  drop constraint if exists whatsapp_outbox_status_check,
  add constraint whatsapp_outbox_status_check check (
    status in ('disabled','pending','processing','accepted','sent','delivered','read','failed')
  );
