begin;

create sequence if not exists public.patient_uhid_seq;

create or replace function public.normalize_indian_phone(value text)
returns text language sql immutable set search_path='' as $$
  with cleaned as (
    select regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g') as digits
  )
  select case
    when length(digits) = 12 and left(digits, 2) = '91' then right(digits, 10)
    when length(digits) = 11 and left(digits, 1) = '0' then right(digits, 10)
    when length(digits) = 10 then digits
    else ''
  end
  from cleaned
$$;

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  uhid text not null unique,
  full_name text not null,
  full_name_normalized text generated always as (lower(btrim(full_name))) stored,
  phone text not null default '',
  phone_display text not null default '',
  phone_normalized text not null check (phone_normalized ~ '^[6-9][0-9]{9}$'),
  email text not null default '',
  age smallint check (age between 0 and 120),
  gender text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.patients
  add column if not exists id uuid,
  add column if not exists uhid text,
  add column if not exists full_name text not null default '',
  add column if not exists full_name_normalized text generated always as (lower(btrim(full_name))) stored,
  add column if not exists phone text not null default '',
  add column if not exists phone_display text not null default '',
  add column if not exists phone_normalized text,
  add column if not exists email text not null default '',
  add column if not exists age smallint,
  add column if not exists gender text not null default '',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.patients
  alter column id set default gen_random_uuid(),
  alter column id set not null,
  alter column uhid set default ('FH-PAT-' || lpad(nextval('public.patient_uhid_seq')::text, 6, '0')),
  alter column uhid set not null,
  alter column full_name set not null,
  alter column phone set default '',
  alter column phone_display set default '',
  alter column email set default '',
  alter column gender set default '';

update public.patients
set phone = coalesce(nullif(btrim(phone), ''), nullif(btrim(phone_display), ''), phone_normalized, ''),
    phone_display = coalesce(nullif(btrim(phone_display), ''), nullif(btrim(phone), ''), phone_normalized, ''),
    phone_normalized = public.normalize_indian_phone(
      coalesce(nullif(btrim(phone), ''), nullif(btrim(phone_display), ''), phone_normalized, '')
    );

alter table public.patients alter column phone_normalized set not null;
do $$
begin
  if not exists (
    select from pg_constraint
    where conrelid = 'public.patients'::regclass
      and conname = 'patients_phone_normalized_check'
      and contype = 'c'
  ) then
    alter table public.patients
      add constraint patients_phone_normalized_check
      check (phone_normalized ~ '^[6-9][0-9]{9}$');
  end if;
  if not exists (
    select from pg_constraint
    where conrelid = 'public.patients'::regclass and contype = 'p'
  ) then
    alter table public.patients add constraint patients_pkey primary key (id);
  end if;
  if not exists (
    select from pg_index i
    where i.indrelid = 'public.patients'::regclass
      and i.indisunique
      and i.indpred is null
      and i.indnkeyatts = 1
      and i.indkey[0] = (
        select attnum from pg_attribute
        where attrelid = 'public.patients'::regclass and attname = 'uhid' and not attisdropped
      )
  ) then
    alter table public.patients add constraint patients_uhid_key unique (uhid);
  end if;
end
$$;

create or replace function public.patient_assign_uhid()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.uhid is null or new.uhid = '' then
    new.uhid := 'FH-PAT-' || lpad(nextval('public.patient_uhid_seq')::text, 6, '0');
  end if;
  return new;
end
$$;
drop trigger if exists patient_assign_uhid on public.patients;
create trigger patient_assign_uhid before insert on public.patients
for each row execute function public.patient_assign_uhid();

do $$
declare
  phone_index record;
begin
  for phone_index in
    select i.indexrelid, c.conname
    from pg_index i
    left join pg_constraint c on c.conindid = i.indexrelid and c.contype in ('u', 'p')
    where i.indrelid = 'public.patients'::regclass
      and i.indisunique
      and i.indnkeyatts = 1
      and i.indkey[0] = (
        select attnum from pg_attribute
        where attrelid = 'public.patients'::regclass
          and attname = 'phone_normalized' and not attisdropped
      )
  loop
    if phone_index.conname is null then
      execute format('drop index %s', phone_index.indexrelid::regclass);
    else
      execute format('alter table public.patients drop constraint %I', phone_index.conname);
    end if;
  end loop;
end
$$;

do $$
declare
  phone_name_constraint text;
begin
  if to_regclass('public.idx_patients_phone') is not null
     and not exists (
       select from pg_index i
       where i.indexrelid = to_regclass('public.idx_patients_phone')
         and i.indrelid = 'public.patients'::regclass
         and not i.indisunique
         and i.indpred is null
         and i.indnkeyatts = 1
         and i.indkey[0] = (
           select attnum from pg_attribute
           where attrelid = 'public.patients'::regclass
             and attname = 'phone_normalized' and not attisdropped
         )
     ) then
    if exists (
      select from pg_index i
      where i.indexrelid = to_regclass('public.idx_patients_phone')
        and i.indrelid = 'public.patients'::regclass
        and i.indisunique
        and i.indpred is null
        and i.indnkeyatts = 1
        and i.indkey[0] = (
          select attnum from pg_attribute
          where attrelid = 'public.patients'::regclass
            and attname = 'phone_normalized' and not attisdropped
        )
    ) then
      drop index public.idx_patients_phone;
    else
      raise exception 'Existing idx_patients_phone has a conflicting definition.';
    end if;
  end if;
  if to_regclass('public.idx_patients_phone_name') is not null
     and not exists (
       select from pg_index i
       where i.indexrelid = to_regclass('public.idx_patients_phone_name')
         and i.indrelid = 'public.patients'::regclass
         and i.indisunique
         and i.indpred is null
         and i.indnkeyatts = 2
         and i.indkey[0] = (
           select attnum from pg_attribute
           where attrelid = 'public.patients'::regclass
             and attname = 'phone_normalized' and not attisdropped
         )
         and i.indkey[1] = (
           select attnum from pg_attribute
           where attrelid = 'public.patients'::regclass
             and attname = 'full_name_normalized' and not attisdropped
         )
     ) then
    if exists (
      select from pg_index i
      where i.indexrelid = to_regclass('public.idx_patients_phone_name')
        and i.indrelid = 'public.patients'::regclass
        and i.indisunique
        and i.indpred is null
        and pg_get_indexdef(i.indexrelid) like '%(phone_normalized, full_name)%'
    ) or exists (
      select from pg_index i
      where i.indexrelid = to_regclass('public.idx_patients_phone_name')
        and i.indrelid = 'public.patients'::regclass
        and i.indisunique
        and i.indpred is null
        and pg_get_indexdef(i.indexrelid) like '%(phone_normalized, lower(btrim(full_name)))%'
    ) then
      select conname into phone_name_constraint
      from pg_constraint
      where conindid = to_regclass('public.idx_patients_phone_name') and contype = 'u';
      if phone_name_constraint is null then
        drop index public.idx_patients_phone_name;
      else
        execute format('alter table public.patients drop constraint %I', phone_name_constraint);
      end if;
    else
      raise exception 'Existing idx_patients_phone_name has a conflicting definition.';
    end if;
  end if;
end
$$;
create index if not exists idx_patients_phone on public.patients(phone_normalized);
do $$
begin
  if not exists (
    select from pg_index i
    where i.indrelid = 'public.patients'::regclass
      and i.indisunique
      and i.indpred is null
      and i.indnkeyatts = 2
      and i.indkey[0] = (
        select attnum from pg_attribute
        where attrelid = 'public.patients'::regclass
          and attname = 'phone_normalized' and not attisdropped
      )
      and i.indkey[1] = (
        select attnum from pg_attribute
        where attrelid = 'public.patients'::regclass
          and attname = 'full_name_normalized' and not attisdropped
      )
  ) then
    create unique index idx_patients_phone_name
      on public.patients(phone_normalized, full_name_normalized);
  end if;
end
$$;
alter table public.patients enable row level security;
revoke all on public.patients from public, anon, authenticated;
grant select, insert, update on public.patients to service_role;
grant usage, select on sequence public.patient_uhid_seq to service_role;

alter table public.patient_bookings
  add column if not exists patient_id uuid,
  add column if not exists phone_normalized text,
  add column if not exists idempotency_key uuid,
  add column if not exists is_possible_duplicate boolean not null default false,
  add column if not exists duplicate_of_id uuid;
alter table public.lab_report_requests
  add column if not exists patient_id uuid,
  add column if not exists phone_normalized text,
  add column if not exists idempotency_key uuid,
  add column if not exists is_possible_duplicate boolean not null default false,
  add column if not exists duplicate_of_id uuid;
alter table public.enquiry_messages
  add column if not exists patient_id uuid,
  add column if not exists phone_normalized text,
  add column if not exists idempotency_key uuid,
  add column if not exists is_possible_duplicate boolean not null default false,
  add column if not exists duplicate_of_id uuid;
alter table public.emergency_requests
  add column if not exists patient_id uuid,
  add column if not exists phone_normalized text,
  add column if not exists idempotency_key uuid,
  add column if not exists is_possible_duplicate boolean not null default false,
  add column if not exists duplicate_of_id uuid;

do $$
declare
  table_name text;
  table_oid regclass;
  patient_attnum smallint;
  duplicate_attnum smallint;
begin
  foreach table_name in array array[
    'patient_bookings', 'lab_report_requests', 'enquiry_messages', 'emergency_requests'
  ] loop
    table_oid := format('public.%I', table_name)::regclass;
    select attnum into patient_attnum from pg_attribute
      where attrelid = table_oid and attname = 'patient_id' and not attisdropped;
    if not exists (
      select from pg_constraint
      where conrelid = table_oid and contype = 'f'
        and confrelid = 'public.patients'::regclass
        and conkey = array[patient_attnum]::smallint[]
    ) then
      execute format(
        'alter table %s add constraint %I foreign key (patient_id) references public.patients(id) on delete set null',
        table_oid, table_name || '_patient_id_fkey'
      );
    end if;

    select attnum into duplicate_attnum from pg_attribute
      where attrelid = table_oid and attname = 'duplicate_of_id' and not attisdropped;
    if not exists (
      select from pg_constraint
      where conrelid = table_oid and contype = 'f'
        and confrelid = table_oid
        and conkey = array[duplicate_attnum]::smallint[]
    ) then
      execute format(
        'alter table %s add constraint %I foreign key (duplicate_of_id) references %s(id) on delete set null',
        table_oid, table_name || '_duplicate_of_id_fkey', table_oid
      );
    end if;
  end loop;
end
$$;

update public.patient_bookings
set phone_normalized = public.normalize_indian_phone(patient_phone),
    idempotency_key = coalesce(idempotency_key, submission_id);
update public.lab_report_requests
set phone_normalized = public.normalize_indian_phone(patient_phone),
    idempotency_key = coalesce(idempotency_key, submission_id);
update public.enquiry_messages
set phone_normalized = public.normalize_indian_phone(sender_phone);
update public.emergency_requests
set phone_normalized = public.normalize_indian_phone(mobile_number);

insert into public.patients(full_name, phone, phone_normalized, email, age, gender)
select distinct on (phone_normalized, lower(btrim(full_name)))
  btrim(full_name), phone, phone_normalized, coalesce(email, ''), age, coalesce(gender, '')
from (
  select patient_name as full_name, patient_phone as phone, phone_normalized,
    coalesce(patient_email, '') as email, patient_age as age, coalesce(patient_gender, '') as gender,
    created_at
  from public.patient_bookings
  union all
  select patient_name, patient_phone, phone_normalized, '', null, '', created_at
  from public.lab_report_requests
  union all
  select sender_name, sender_phone, phone_normalized, coalesce(sender_email, ''), null, '', created_at
  from public.enquiry_messages
  union all
  select patient_name, mobile_number, phone_normalized, '', age, '', created_at
  from public.emergency_requests
) submissions
where btrim(full_name) <> ''
  and phone_normalized ~ '^[6-9][0-9]{9}$'
order by phone_normalized, lower(btrim(full_name)), created_at
on conflict (phone_normalized, full_name_normalized) do nothing;

update public.patient_bookings b set patient_id = p.id
from public.patients p
where b.phone_normalized = p.phone_normalized
  and lower(btrim(b.patient_name)) = p.full_name_normalized;
update public.lab_report_requests r set patient_id = p.id
from public.patients p
where r.phone_normalized = p.phone_normalized
  and lower(btrim(r.patient_name)) = p.full_name_normalized;
update public.enquiry_messages e set patient_id = p.id
from public.patients p
where e.phone_normalized = p.phone_normalized
  and lower(btrim(e.sender_name)) = p.full_name_normalized;
update public.emergency_requests e set patient_id = p.id
from public.patients p
where e.phone_normalized = p.phone_normalized
  and lower(btrim(e.patient_name)) = p.full_name_normalized;

do $$
declare
  table_name text;
  index_name text;
  table_oid regclass;
  key_attnum smallint;
begin
  foreach table_name in array array[
    'patient_bookings', 'lab_report_requests', 'enquiry_messages', 'emergency_requests'
  ] loop
    index_name := case table_name
      when 'patient_bookings' then 'uq_patient_bookings_idempotency_key'
      when 'lab_report_requests' then 'uq_lab_report_requests_idempotency_key'
      when 'enquiry_messages' then 'uq_enquiry_messages_idempotency_key'
      else 'uq_emergency_requests_idempotency_key'
    end;
    table_oid := format('public.%I', table_name)::regclass;
    select attnum into key_attnum from pg_attribute
      where attrelid = table_oid and attname = 'idempotency_key' and not attisdropped;
    if to_regclass(format('public.%I', index_name)) is not null
       and not exists (
         select from pg_index i
         where i.indexrelid = to_regclass(format('public.%I', index_name))
           and i.indrelid = table_oid
           and i.indisunique
           and i.indnkeyatts = 1
           and i.indkey[0] = key_attnum
           and (
             i.indpred is null
               or lower(trim(both '()' from pg_get_expr(i.indpred, i.indrelid))) =
                 'idempotency_key is not null'
           )
       ) then
      raise exception 'Existing % has a conflicting definition.', index_name;
    end if;
    if not exists (
      select from pg_index i
      where i.indrelid = table_oid
        and i.indisunique
        and i.indnkeyatts = 1
        and i.indkey[0] = key_attnum
        and (
          i.indpred is null
          or lower(trim(both '()' from pg_get_expr(i.indpred, i.indrelid))) =
            'idempotency_key is not null'
        )
    ) then
      execute format(
        'create unique index if not exists %I on public.%I(idempotency_key) where idempotency_key is not null',
        index_name, table_name
      );
    end if;
  end loop;
end
$$;
create index if not exists patient_bookings_patient_id on public.patient_bookings(patient_id);
create index if not exists patient_bookings_phone_normalized on public.patient_bookings(phone_normalized);
create index if not exists lab_report_requests_patient_id on public.lab_report_requests(patient_id);
create index if not exists lab_report_requests_phone_normalized on public.lab_report_requests(phone_normalized);
create index if not exists enquiry_messages_patient_id on public.enquiry_messages(patient_id);
create index if not exists enquiry_messages_phone_normalized_created
  on public.enquiry_messages(phone_normalized, created_at desc);
create index if not exists emergency_requests_patient_id on public.emergency_requests(patient_id);
create index if not exists emergency_requests_phone_normalized_created
  on public.emergency_requests(phone_normalized, created_at desc);

do $$
begin
  if to_regclass('public.uq_active_patient_doctor_date') is not null
     and not exists (
       select from pg_index i
       where i.indexrelid = to_regclass('public.uq_active_patient_doctor_date')
         and i.indrelid = 'public.patient_bookings'::regclass
         and i.indisunique
         and i.indnkeyatts = 3
         and i.indkey[0] = (
           select attnum from pg_attribute
           where attrelid = 'public.patient_bookings'::regclass
             and attname = 'patient_id' and not attisdropped
         )
         and i.indkey[1] = (
           select attnum from pg_attribute
           where attrelid = 'public.patient_bookings'::regclass
             and attname = 'doctor_id' and not attisdropped
         )
         and i.indkey[2] = (
           select attnum from pg_attribute
           where attrelid = 'public.patient_bookings'::regclass
             and attname = 'preferred_date' and not attisdropped
         )
         and i.indpred is not null
         and lower(pg_get_expr(i.indpred, i.indrelid)) like '%patient_id is not null%'
         and lower(pg_get_expr(i.indpred, i.indrelid)) like '%doctor_id is not null%'
         and lower(pg_get_expr(i.indpred, i.indrelid)) like '%preferred_date is not null%'
         and lower(pg_get_expr(i.indpred, i.indrelid)) like '%pending%'
         and lower(pg_get_expr(i.indpred, i.indrelid)) like '%contacted%'
         and lower(pg_get_expr(i.indpred, i.indrelid)) like '%confirmed%'
         and lower(pg_get_expr(i.indpred, i.indrelid)) like '%rescheduled%'
     ) then
    raise exception 'Existing uq_active_patient_doctor_date has a conflicting definition.';
  end if;
end
$$;
create unique index if not exists uq_active_patient_doctor_date
  on public.patient_bookings(patient_id, doctor_id, preferred_date)
  where patient_id is not null and doctor_id is not null and preferred_date is not null
    and status in ('pending', 'contacted', 'confirmed', 'rescheduled');

create or replace function public.patient_request_view_ids(
  p_queue text,
  p_view text,
  p_allowed_tables text[],
  p_assigned_only text[],
  p_owner uuid
) returns table(id uuid)
language sql stable security definer set search_path='' as $$
  with requests as (
    select 'patient_bookings'::text as source, b.id, b.patient_id, b.phone_normalized,
      b.created_at, b.is_possible_duplicate, b.assigned_to_staff_id as assigned_to
    from public.patient_bookings b
    where 'patient_bookings' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('patient_bookings' <> all(coalesce(p_assigned_only, array[]::text[]))
        or b.assigned_to_staff_id = p_owner)
    union all
    select 'emergency_requests', e.id, e.patient_id, e.phone_normalized,
      e.created_at, e.is_possible_duplicate, e.assigned_to
    from public.emergency_requests e
    where 'emergency_requests' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('emergency_requests' <> all(coalesce(p_assigned_only, array[]::text[]))
        or e.assigned_to = p_owner)
    union all
    select 'enquiry_messages', e.id, e.patient_id, e.phone_normalized,
      e.created_at, e.is_possible_duplicate, e.assigned_to_staff_id
    from public.enquiry_messages e
    where 'enquiry_messages' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('enquiry_messages' <> all(coalesce(p_assigned_only, array[]::text[]))
        or e.assigned_to_staff_id = p_owner)
    union all
    select 'lab_report_requests', r.id, r.patient_id, r.phone_normalized,
      r.created_at, r.is_possible_duplicate, r.assigned_to_staff_id
    from public.lab_report_requests r
    where 'lab_report_requests' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('lab_report_requests' <> all(coalesce(p_assigned_only, array[]::text[]))
        or r.assigned_to_staff_id = p_owner)
  ), ranked as (
    select r.*,
      row_number() over (
        partition by source,
          coalesce('patient:' || patient_id::text,
            'phone:' || nullif(phone_normalized, ''),
            'record:' || id::text)
        order by created_at desc, id desc
      ) as latest,
      count(*) filter (where patient_id is not null) over (partition by patient_id) as patient_count,
      count(*) filter (where nullif(phone_normalized, '') is not null) over (partition by phone_normalized) as phone_count
    from requests r
  )
  select r.id
  from ranked r
  where r.source = p_queue
    and case p_view
      when 'unique' then r.latest = 1
      when 'duplicates' then r.is_possible_duplicate
      when 'returning' then r.patient_count > 1 or r.phone_count > 1
      else true
    end
$$;

create or replace function public.patient_request_repeat_counts(
  p_refs jsonb,
  p_allowed_tables text[],
  p_assigned_only text[],
  p_owner uuid
) returns table(request_id uuid, repeat_count bigint, uhid text)
language sql stable security definer set search_path='' as $$
  with refs as (
    select * from jsonb_to_recordset(coalesce(p_refs, '[]'::jsonb))
      as x(id uuid, patient_id uuid, phone_normalized text)
  ), requests as (
    select b.id, b.patient_id, b.phone_normalized, b.assigned_to_staff_id as assigned_to
    from public.patient_bookings b
    where 'patient_bookings' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('patient_bookings' <> all(coalesce(p_assigned_only, array[]::text[]))
        or b.assigned_to_staff_id = p_owner)
    union all
    select e.id, e.patient_id, e.phone_normalized, e.assigned_to
    from public.emergency_requests e
    where 'emergency_requests' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('emergency_requests' <> all(coalesce(p_assigned_only, array[]::text[]))
        or e.assigned_to = p_owner)
    union all
    select e.id, e.patient_id, e.phone_normalized, e.assigned_to_staff_id
    from public.enquiry_messages e
    where 'enquiry_messages' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('enquiry_messages' <> all(coalesce(p_assigned_only, array[]::text[]))
        or e.assigned_to_staff_id = p_owner)
    union all
    select r.id, r.patient_id, r.phone_normalized, r.assigned_to_staff_id
    from public.lab_report_requests r
    where 'lab_report_requests' = any(coalesce(p_allowed_tables, array[]::text[]))
      and ('lab_report_requests' <> all(coalesce(p_assigned_only, array[]::text[]))
        or r.assigned_to_staff_id = p_owner)
  )
  select refs.id, count(requests.id), p.uhid
  from refs
  left join requests on
    (refs.patient_id is not null and requests.patient_id = refs.patient_id)
    or (nullif(refs.phone_normalized, '') is not null
      and requests.phone_normalized = refs.phone_normalized)
  left join public.patients p on p.id = refs.patient_id
  group by refs.id, p.uhid
$$;

create or replace function public.emergency_submit(
  k uuid, n text, a integer, m text, d text, p_patient_id uuid
) returns text language plpgsql security definer set search_path='' as $$
declare
  r public.emergency_requests;
  duplicate_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext(k::text));
  select * into r from public.emergency_requests where idempotency_key = k;
  if found then
    if (r.patient_name, r.age, r.mobile_number, r.problem_description)
      is distinct from (n, a::smallint, m, d) then
      raise exception 'Conflicting retry' using errcode='PT409';
    end if;
    return r.reference_number;
  end if;

  perform pg_advisory_xact_lock(1, hashtext(m));
  select id into duplicate_id
  from public.emergency_requests
  where phone_normalized = public.normalize_indian_phone(m)
    and lower(btrim(patient_name)) = lower(btrim(n))
    and problem_description = d
    and status not in ('resolved', 'cancelled')
    and created_at > now() - interval '5 minutes'
  order by created_at desc
  limit 1;
  if duplicate_id is null and (select count(*) from public.emergency_requests
      where mobile_number = m and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Rate limited' using errcode='PT429';
  end if;

  insert into public.emergency_requests(
    idempotency_key, patient_id, phone_normalized, patient_name, age, mobile_number,
    problem_description, is_possible_duplicate, duplicate_of_id
  ) values (
    k, p_patient_id, public.normalize_indian_phone(m), n, a, m, d,
    duplicate_id is not null, duplicate_id
  ) returning * into r;
  insert into public.emergency_activity_logs(emergency_request_id, action, new_status)
    values(r.id, 'submitted', 'new');
  insert into public.emergency_notification_outbox(emergency_request_id) values(r.id);
  update public.emergency_signal set version = version + 1 where singleton;
  return r.reference_number;
end
$$;

drop function if exists public.emergency_submit_alert(uuid,text,integer,text,text,text,text,text);
drop function if exists public.emergency_submit_form_test(uuid,text,integer,text,text,text);
drop function if exists public.emergency_submit(uuid,text,integer,text,text);

create or replace function public.emergency_submit_alert(
  k uuid, n text, a integer, m text, d text, p_patient_id uuid,
  alert_kind text, verified text, template text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare ref text; source uuid; repeated boolean;
begin
  perform pg_advisory_xact_lock(hashtext(k::text));
  repeated := exists(select from public.emergency_requests where idempotency_key = k);
  ref := public.emergency_submit(k, n, a, m, d, p_patient_id);
  select id into source from public.emergency_requests where idempotency_key = k;
  if not repeated then
    begin
      insert into public.whatsapp_outbox(
        event_type, source_id, contact_id, contact_revision, recipient_name, phone_suffix,
        alert_mode, status, template_name, idempotency_key
      )
      select 'emergency.alert', source, c.id, c.revision, c.name, right(c.phone, 4),
        alert_kind, 'pending', template, 'emergency.alert:' || source || ':' || c.id
      from public.emergency_alert_contacts c
      where c.enabled and c.consent_at is not null and c.removed_at is null
        and ((alert_kind = 'test' and c.phone = verified and template = 'hello_world'
          and (n, a, m, d) = ('Demo Emergency', 30, '9000000000', 'TEST ONLY - DO NOT CALL'))
          or (alert_kind = 'production' and template <> 'hello_world' and verified is null))
      on conflict(idempotency_key) do nothing;
    exception when others then
      raise warning 'Emergency alert queue unavailable (%)', SQLSTATE;
    end;
  end if;
  return jsonb_build_object('reference', ref, 'source', source);
end
$$;

-- This RPC is for localhost developer testing only; remove it from production if that path is retired.
create or replace function public.emergency_submit_form_test(
  k uuid, n text, a integer, m text, d text, p_patient_id uuid, verified text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare ref text; source uuid; repeated boolean;
begin
  perform pg_advisory_xact_lock(hashtext(k::text));
  repeated := exists(select from public.emergency_requests where idempotency_key = k);
  ref := public.emergency_submit(k, n, a, m, d, p_patient_id);
  select id into source from public.emergency_requests where idempotency_key = k;
  if not repeated then
    begin
      insert into public.whatsapp_outbox(
        event_type, source_id, contact_id, contact_revision, recipient_name,
        phone_suffix, alert_mode, status, template_name, idempotency_key
      )
      select 'emergency.alert', source, c.id, c.revision, c.name, right(c.phone, 4),
        'test', 'pending', 'hello_world', 'form-test:' || source
      from public.emergency_alert_contacts c
      where c.phone = verified and c.enabled and c.consent_at is not null and c.removed_at is null
      on conflict(idempotency_key) do nothing;
    exception when others then
      raise warning 'Developer alert unavailable (%)', SQLSTATE;
    end;
  end if;
  return jsonb_build_object('reference', ref, 'source', source);
end
$$;

create or replace function public.emergency_desk_list(actor uuid, params jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  rights text[];
  result jsonb;
  term text := lower(trim(params->>'search'));
  allowed text[] := array[]::text[];
  assigned_only text[] := array[]::text[];
begin
  select array_agg(p.code) into rights
  from public.staff_users s
  join public.role_permissions rp using(role_id)
  join public.permissions p on p.id = rp.permission_id
  where s.id = actor and s.is_active;
  if not coalesce('emergency.view' = any(rights), false) then
    raise exception 'Forbidden' using errcode='PT403';
  end if;

  allowed := array['emergency_requests'];
  if 'bookings.view' = any(rights) then allowed := array_append(allowed, 'patient_bookings');
  elsif 'bookings.assigned' = any(rights) then
    allowed := array_append(allowed, 'patient_bookings');
    assigned_only := array_append(assigned_only, 'patient_bookings');
  end if;
  if 'labs.view' = any(rights) then allowed := array_append(allowed, 'lab_report_requests');
  elsif 'labs.assigned' = any(rights) then
    allowed := array_append(allowed, 'lab_report_requests');
    assigned_only := array_append(assigned_only, 'lab_report_requests');
  end if;
  if 'enquiries.view' = any(rights) then allowed := array_append(allowed, 'enquiry_messages'); end if;

  with matches as (
    select r.id, r.patient_id, r.phone_normalized, r.is_possible_duplicate,
      r.duplicate_of_id, r.patient_name, r.age, r.mobile_number, r.reference_number,
      r.status, r.assigned_to, r.created_at, left(r.problem_description, 100) as problem_description
    from public.emergency_requests r
    where (coalesce(term, '') = '' or strpos(lower(r.patient_name || ' ' || r.reference_number || ' ' || r.mobile_number), term) > 0)
      and (coalesce(params->>'status', '') = '' or r.status = params->>'status')
      and (coalesce(params->>'assigned', '') = '' or r.assigned_to = nullif(params->>'assigned', '')::uuid)
      and (coalesce(params->>'from', '') = '' or r.created_at >= nullif(params->>'from', '')::date::timestamp at time zone 'Asia/Kolkata')
      and (coalesce(params->>'to', '') = '' or r.created_at < (nullif(params->>'to', '')::date + 1)::timestamp at time zone 'Asia/Kolkata')
      and (coalesce(params->>'view', 'all') = 'all' or r.id in (
        select v.id from public.patient_request_view_ids(
          'emergency_requests', params->>'view', allowed, assigned_only, actor
        ) v
      ))
  ), page as (
    select * from matches
    order by (status = 'new') desc, case when status = 'new' then created_at end, created_at desc, id
    limit 20 offset greatest(0, (params->>'page')::int) * 20
  )
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(page) from page), '[]'::jsonb),
    'total', (select count(*) from matches),
    'staff', coalesce((select jsonb_agg(s) from public.emergency_staff() s), '[]'::jsonb),
    'settings', case when 'emergency.settings' = any(rights)
      then (select to_jsonb(c) from public.emergency_settings c) end
  ) into result;
  return result;
end
$$;

revoke all on function public.normalize_indian_phone(text),
  public.patient_assign_uhid(),
  public.patient_request_view_ids(text,text,text[],text[],uuid),
  public.patient_request_repeat_counts(jsonb,text[],text[],uuid),
  public.emergency_submit(uuid,text,integer,text,text,uuid),
  public.emergency_submit_alert(uuid,text,integer,text,text,uuid,text,text,text),
  public.emergency_submit_form_test(uuid,text,integer,text,text,uuid,text),
  public.emergency_desk_list(uuid,jsonb)
  from public, anon, authenticated;
grant execute on function public.normalize_indian_phone(text),
  public.patient_request_view_ids(text,text,text[],text[],uuid),
  public.patient_request_repeat_counts(jsonb,text[],text[],uuid),
  public.emergency_submit(uuid,text,integer,text,text,uuid),
  public.emergency_submit_alert(uuid,text,integer,text,text,uuid,text,text,text),
  public.emergency_submit_form_test(uuid,text,integer,text,text,uuid,text),
  public.emergency_desk_list(uuid,jsonb)
  to service_role;

notify pgrst, 'reload schema';
commit;
