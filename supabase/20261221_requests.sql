begin;
alter table public.patient_bookings
 alter department_id drop not null, alter doctor_id drop not null,
 alter preferred_date drop not null, alter preferred_slot drop not null,
 add column if not exists service_id text,
 add column if not exists service_name text,
 add column if not exists requested_doctor_id text,
 add column if not exists source_page text,
 add column if not exists source_section text,
 add column if not exists preferred_language text check(preferred_language in ('en','hi')),
 add column if not exists assigned_to_staff_id uuid references public.staff_users on delete set null,
 add column if not exists changed_by text,
 add column if not exists submission_id uuid unique,
 drop constraint if exists patient_bookings_status_check;
alter table public.patient_bookings add constraint patient_bookings_status_check
 check(status in ('pending','contacted','confirmed','rescheduled','completed','cancelled','no_show'));
create table if not exists public.lab_report_requests(
 id uuid primary key default gen_random_uuid(), booking_ref text unique not null,
 submission_id uuid unique not null, patient_name text not null, patient_phone text not null,
 test_date date not null, service_id text not null, service_name text not null,
 other_test text, patient_reference text, patient_notes text,
 preferred_language text not null check(preferred_language in ('en','hi')),
 status text not null default 'new' check(status in ('new','under_verification','not_ready','ready','patient_not_found','delivered','rejected','closed')),
 verified_at timestamptz, verified_by text, delivered_at timestamptz,
 assigned_to_staff_id uuid references public.staff_users on delete set null,
 staff_remarks text not null default '', consent_at timestamptz not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 updated_revision bigint not null default 0, changed_by text,
 check(status <> 'delivered' or (verified_at is not null and verified_by is not null and delivered_at is not null))
);
alter table public.lab_report_requests enable row level security;
alter table public.patient_bookings enable row level security;
revoke all on public.lab_report_requests,public.patient_bookings from anon,authenticated,public;
grant select,insert,update on public.lab_report_requests, public.patient_bookings to service_role;
create index if not exists lab_phone on public.lab_report_requests(patient_phone);
create index if not exists lab_status on public.lab_report_requests(status);
create index if not exists lab_created on public.lab_report_requests(created_at desc);
create index if not exists lab_assigned on public.lab_report_requests(assigned_to_staff_id);
create index if not exists booking_phone on public.patient_bookings(patient_phone);
create index if not exists booking_created on public.patient_bookings(created_at desc);
create index if not exists booking_assigned on public.patient_bookings(assigned_to_staff_id);
-- Existing schedules may contain free-form times. Serialize new exact assignments only.
create or replace function public.request_change() returns trigger language plpgsql set search_path = '' as $$
declare who text; event text;
begin
 if tg_op='INSERT' and new.submission_id is not null then
   perform pg_advisory_xact_lock(hashtext(new.patient_phone));
   if (select count(*) from public.patient_bookings where patient_phone=new.patient_phone and created_at>now()-interval '1 minute' and submission_id is not null)
    + (select count(*) from public.lab_report_requests where patient_phone=new.patient_phone and created_at>now()-interval '1 minute') >= 6 then
     raise exception using errcode='P0429', message='Too many requests';
   end if;
 end if;
 if tg_op='UPDATE' then
   new.updated_revision := old.updated_revision+1;
   new.updated_at := now();
 end if;
 if tg_table_name='patient_bookings' then
   if new.status in ('confirmed','rescheduled') and new.doctor_id is not null then
     perform pg_advisory_xact_lock(hashtext(new.doctor_id || new.confirmed_date || new.confirmed_slot));
     if exists(select from public.patient_bookings b where b.doctor_id=new.doctor_id and b.confirmed_date=new.confirmed_date
       and b.confirmed_slot=new.confirmed_slot and b.id<>new.id and b.status in ('confirmed','rescheduled')) then
       raise unique_violation using message='Schedule conflict';
     end if;
   end if;
 end if;
 who:=coalesce(new.changed_by,'website');
 event:=case when tg_op='INSERT' then 'created' when old.status<>new.status then new.status else 'updated' end;
 if tg_op='UPDATE' then
   if old.assigned_to_staff_id is distinct from new.assigned_to_staff_id then event:=event||'.assigned'; end if;
   if tg_table_name='lab_report_requests' then
     if old.verified_at is null and new.verified_at is not null then event:=event||'.verified'; end if;
   elsif old.doctor_id is distinct from new.doctor_id then event:=event||'.doctor'; end if;
 end if;
 insert into public.activity_logs(actor_id,module,action,target_table,target_id,metadata)
 values(who,case when tg_table_name='patient_bookings' then 'Patient Bookings' else 'Lab Report Requests' end,
 tg_table_name||'.'||event,tg_table_name,new.id::text,jsonb_build_object('status',new.status));
 new.changed_by:=null;
 return new;
end $$;
create or replace trigger booking_change before insert or update on public.patient_bookings for each row execute function public.request_change();
create or replace trigger lab_change before insert or update on public.lab_report_requests for each row execute function public.request_change();
insert into public.permissions(code,module,description) values
('bookings.assigned','Patient Bookings','View own assigned bookings'),
('bookings.update','Patient Bookings','Add notes and record contact'),
('bookings.assign','Patient Bookings','Assign staff and doctors'),
('labs.view','Lab Report Requests','View report requests'),
('labs.assigned','Lab Report Requests','View own assigned requests'),
('labs.assign','Lab Report Requests','Assign laboratory staff'),
('labs.verify','Lab Report Requests','Verify identity and report ownership'),
('labs.update','Lab Report Requests','Update status and notes'),
('labs.release','Lab Report Requests','Confirm actual delivery'),
('labs.catalog','Lab Report Requests','Manage approved diagnostic catalog')
on conflict(code) do nothing;
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r cross join public.permissions p where r.slug='super_admin' and (p.code like 'labs.%' or p.code like 'bookings.%') on conflict do nothing;
-- Visibility overrides only. A toggle cannot introduce a new clinical offering.
create table if not exists public.diagnostic_visibility(
 test_id text primary key, visible boolean not null, changed_by uuid not null
);
alter table public.diagnostic_visibility enable row level security;
revoke all on public.diagnostic_visibility from public, anon, authenticated;
grant select,insert,update on public.diagnostic_visibility to service_role;
create or replace function public.audit_diagnostic_visibility() returns trigger language plpgsql set search_path='' as $$
begin
 insert into public.activity_logs(actor_id,module,action,target_table,target_id,metadata)
 values(new.changed_by::text,'Lab Report Requests','diagnostic.visibility','diagnostic_visibility',new.test_id,jsonb_build_object('visible',new.visible));
 return new;
end $$;
create or replace trigger diagnostic_audit after insert or update on public.diagnostic_visibility
 for each row execute function public.audit_diagnostic_visibility();
commit;
