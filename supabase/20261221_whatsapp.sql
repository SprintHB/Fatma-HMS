-- Apply after 20261221_requests.sql
begin;
alter table public.patient_bookings add column if not exists whatsapp_consent_at timestamptz;
alter table public.lab_report_requests add column if not exists whatsapp_consent_at timestamptz;
create table if not exists public.communication_history (
 id uuid primary key default gen_random_uuid(),
 booking_id uuid references public.patient_bookings,
 lab_id uuid references public.lab_report_requests,
 check (num_nonnulls(booking_id,lab_id)=1),
 recipient_ref text not null,
 template text not null, language text not null check(language in ('en','hi')),
 channel text not null default 'whatsapp' check(channel='whatsapp'),
 provider text not null check(provider in ('mock','click-to-chat','meta-cloud')),
 initiated_by uuid not null references public.staff_users,
 request_revision bigint not null,
 status text not null default 'draft',
 check ((provider='click-to-chat' and status in ('draft','opened','manually_sent','cancelled'))
 or (provider='mock' and status in ('draft','simulated','cancelled'))
 or (provider='meta-cloud' and status in ('queued','accepted','sent','delivered','read','failed'))),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists communication_recent on public.communication_history(created_at desc);
create index if not exists communication_booking on public.communication_history(booking_id);
create index if not exists communication_lab on public.communication_history(lab_id);
alter table public.communication_history enable row level security;
revoke all on public.communication_history from public,anon,authenticated;
grant select,insert,update(status,updated_at) on public.communication_history to service_role;
commit;
