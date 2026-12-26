-- Optional, after 20261222_emergency.sql. No sender or automatic activation.
begin;
create table public.whatsapp_outbox (
 id uuid primary key default gen_random_uuid(),
 event_type text not null,
 source_id uuid not null,
 channel text not null default 'whatsapp' check(channel='whatsapp'),
 provider text not null default 'meta-cloud' check(provider='meta-cloud'),
 provider_message_id text unique,
 status text not null default 'disabled' check(status in ('disabled','pending','processing','accepted','delivered','failed')),
 template_name text,
 retry_count int not null default 0 check(retry_count>=0),
 idempotency_key text not null unique,
 error_code text check(error_code ~ '^[A-Z0-9_]{1,40}$'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.whatsapp_outbox enable row level security;
revoke all on public.whatsapp_outbox from public,anon,authenticated,service_role;
grant select,update(status,provider_message_id,template_name,retry_count,error_code,updated_at) on public.whatsapp_outbox to service_role;
create index whatsapp_pending on public.whatsapp_outbox(created_at) where status='pending';
create index whatsapp_recent on public.whatsapp_outbox(created_at desc);

create function public.record_whatsapp_event() returns trigger language plpgsql security definer
set search_path='' as $$
declare event_name text; revision text := '1'; source uuid := new.id;
begin
 if tg_table_name='emergency_notification_outbox' then
   event_name:='emergency.created';
   source:=new.emergency_request_id;
 elsif tg_table_name='lab_report_requests' then
   if new.status <> 'ready' or old.status = 'ready' then return new; end if;
   event_name:='report.ready';
   revision:=new.updated_revision::text;
 elsif tg_op='INSERT' then
   event_name:='appointment.submitted';
 else
   if new.status not in ('confirmed','rescheduled','cancelled') then return new; end if;
   if old.status=new.status and (new.status <> 'rescheduled' or
     (old.confirmed_date,old.confirmed_slot) is not distinct from (new.confirmed_date,new.confirmed_slot)) then return new; end if;
   event_name:='appointment.'||new.status;
   revision:=new.updated_revision::text;
 end if;
 insert into public.whatsapp_outbox(event_type,source_id,idempotency_key)
 values(event_name,source,event_name||':'||source::text||':'||revision)
 on conflict(idempotency_key) do nothing;
 return new;
exception when others then
 raise warning 'WhatsApp event capture failed (%)', SQLSTATE;
 return new;
end $$;
revoke all on function public.record_whatsapp_event() from public,anon,authenticated;
create trigger whatsapp_booking after insert or update on public.patient_bookings
 for each row execute function public.record_whatsapp_event();
create trigger whatsapp_report after update on public.lab_report_requests
 for each row execute function public.record_whatsapp_event();
create trigger whatsapp_emergency after insert on public.emergency_notification_outbox
 for each row execute function public.record_whatsapp_event();
commit;
