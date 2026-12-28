-- Apply after 20261229_whatsapp_receipts.sql.
begin;
create table if not exists public.whatsapp_webhook_events (
  message_hash text not null,
  kind text not null check (kind in ('incoming','sent','delivered','read','failed')),
  received_at timestamptz not null default clock_timestamp(),
  primary key (message_hash,kind)
);
create index if not exists whatsapp_received on public.whatsapp_webhook_events(received_at desc);
alter table public.whatsapp_webhook_events enable row level security;
revoke all on public.whatsapp_webhook_events from public,anon,authenticated,service_role;
grant select(kind,received_at) on public.whatsapp_webhook_events to service_role;

create or replace function public.whatsapp_receive(mid text, event_kind text, window_closed boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if mid is null or mid not like 'wamid._%' then raise exception 'Invalid message ID'; end if;
  insert into public.whatsapp_webhook_events(message_hash,kind)
    values (encode(sha256(convert_to(mid,'UTF8')),'hex'),event_kind)
    on conflict do nothing;
  if not found or event_kind='incoming' then return; end if;
  update public.whatsapp_outbox
    set status=event_kind, updated_at=clock_timestamp(),
      error_code=case when event_kind='failed' then
        case when window_closed then 'WINDOW_CLOSED' else 'DELIVERY_FAILED' end end
    where provider_message_id=mid and event_type in ('emergency.alert','emergency.test')
      and (status='accepted' or (status='sent' and event_kind<>'sent')
           or (status='delivered' and event_kind='read'));
end $$;
revoke all on function public.whatsapp_receive(text,text,boolean) from public,anon,authenticated;
grant execute on function public.whatsapp_receive(text,text,boolean) to service_role;
commit;
