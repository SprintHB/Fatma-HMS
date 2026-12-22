begin;
insert into public.permissions(code,module,description) values
 ('emergency.view','Emergency Bookings','View emergency requests, alerts and history'),
 ('emergency.manage','Emergency Bookings','Acknowledge, assign and update emergency requests'),
 ('emergency.settings','Emergency Bookings','Configure emergency notification routing')
on conflict(code) do nothing;

create table if not exists public.emergency_requests (
 id uuid primary key default gen_random_uuid(),
 reference_number text unique not null default ('EMG-'||upper(replace(gen_random_uuid()::text,'-',''))),
 idempotency_key uuid unique not null,
 patient_name text not null check(length(btrim(patient_name)) between 1 and 100 and patient_name ~ '[^[:space:]]'),
 age smallint not null check(age between 0 and 120),
 mobile_number text not null check(mobile_number ~ '^[6-9][0-9]{9}$'),
 problem_description text not null check(length(problem_description) between 1 and 1000 and problem_description ~ '[^[:space:]]'),
 status text not null default 'new' check(status in ('new','acknowledged','contact_attempted','contacted','awaiting_arrival','arrived','resolved','cancelled')),
 assigned_to uuid references public.staff_users(id),
 acknowledged_by uuid references public.staff_users(id),
 acknowledged_at timestamptz, contacted_at timestamptz, arrived_at timestamptz, resolved_at timestamptz,
 revision integer not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists emergency_queue on public.emergency_requests(status,created_at);
create index if not exists emergency_assignment on public.emergency_requests(assigned_to);
create index if not exists emergency_mobile_time on public.emergency_requests(mobile_number,created_at);
create table if not exists public.emergency_activity_logs (
 id uuid primary key default gen_random_uuid(),
 emergency_request_id uuid not null references public.emergency_requests(id),
 action text not null, previous_status text, new_status text not null,
 performed_by uuid references public.staff_users(id), assigned_to uuid references public.staff_users(id),
 remarks text check(length(remarks)<=500),created_at timestamptz not null default now()
);
create index if not exists emergency_history on public.emergency_activity_logs(emergency_request_id,created_at);
create table if not exists public.emergency_notification_outbox (
 id uuid primary key default gen_random_uuid(),
 emergency_request_id uuid not null references public.emergency_requests(id),
 event_type text not null default 'emergency.created', channel text not null default 'whatsapp',
 status text not null default 'disabled' check(status in ('disabled','pending','sent','failed')),
 attempt_count int not null default 0,next_attempt_at timestamptz,provider_message_id text,last_error_code text,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),sent_at timestamptz,
 unique(emergency_request_id,event_type,channel)
);
create index if not exists emergency_retry on public.emergency_notification_outbox(next_attempt_at) where status='pending';
create table if not exists public.emergency_settings (
 singleton boolean primary key default true check(singleton),
 whatsapp_enabled boolean not null default false check(not whatsapp_enabled),
 management uuid references public.staff_users(id), desk uuid references public.staff_users(id),
 backup uuid references public.staff_users(id), template_name text, reminder_minutes integer check(reminder_minutes between 1 and 1440)
);
insert into public.emergency_settings(singleton) values(true) on conflict do nothing;
-- Only an invalidation counter is replicated. Never publish the queue or outbox.
create table if not exists public.emergency_signal (
 singleton boolean primary key check(singleton), version bigint not null default 0
);
insert into public.emergency_signal(singleton) values(true) on conflict do nothing;
alter table public.emergency_signal enable row level security;
alter table public.emergency_requests enable row level security;
alter table public.emergency_activity_logs enable row level security;
alter table public.emergency_settings enable row level security;
alter table public.emergency_notification_outbox enable row level security;
revoke all on public.emergency_requests,public.emergency_activity_logs,public.emergency_settings,
 public.emergency_notification_outbox,public.emergency_signal from public,anon,authenticated,service_role;
grant select on public.emergency_requests,public.emergency_activity_logs,public.emergency_settings to service_role;
grant select on public.emergency_signal to authenticated;

create or replace function public.emergency_can_view() returns boolean language sql stable
security definer set search_path='' as $$
 select exists(select from public.staff_users s join public.role_permissions rp using(role_id)
 join public.permissions p on p.id=rp.permission_id
 where s.auth_user_id=auth.uid() and s.is_active and p.code='emergency.view')
$$;
revoke all on function public.emergency_can_view() from public,anon;
grant execute on function public.emergency_can_view() to authenticated;
do $$ begin
 if not exists(select from pg_policies where schemaname='public' and tablename='emergency_signal' and policyname='emergency_listener') then
  create policy emergency_listener on public.emergency_signal for select to authenticated using ((select public.emergency_can_view()));
 end if;
 if exists(select from pg_publication where pubname='supabase_realtime') and not exists(
  select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='emergency_signal') then
  alter publication supabase_realtime add table public.emergency_signal;
 end if;
 if not exists(select from pg_trigger where tgname='emergency_updated' and tgrelid='public.emergency_requests'::regclass) then
  create trigger emergency_updated before update on public.emergency_requests for each row execute function public.set_updated_at();
 end if;
end $$;

create or replace function public.emergency_submit(k uuid,n text,a integer,m text,d text)
returns text language plpgsql security definer set search_path='' as $$
declare r public.emergency_requests;
begin
 perform pg_advisory_xact_lock(hashtext(k::text));
 select * into r from public.emergency_requests where idempotency_key=k;
 if found then
  if (r.patient_name,r.age,r.mobile_number,r.problem_description) is distinct from (n,a::smallint,m,d) then
   raise exception 'Conflicting retry' using errcode='PT409';
  end if;
  return r.reference_number;
 end if;
 perform pg_advisory_xact_lock(1,hashtext(m));
 if (select count(*) from public.emergency_requests where mobile_number=m and created_at>now()-interval '10 minutes')>=5 then
  raise exception 'Rate limited' using errcode='PT429';
 end if;
 insert into public.emergency_requests(idempotency_key,patient_name,age,mobile_number,problem_description)
 values(k,n,a,m,d) returning * into r;
 insert into public.emergency_activity_logs(emergency_request_id,action,new_status) values(r.id,'submitted','new');
 insert into public.emergency_notification_outbox(emergency_request_id) values(r.id);
 update public.emergency_signal set version=version+1 where singleton;
 return r.reference_number;
end $$;

create or replace function public.emergency_staff() returns table(id uuid,full_name text)
language sql stable security definer set search_path='' as $$
 select s.id,s.full_name from public.staff_users s where s.is_active and
 (select count(*) from public.role_permissions rp join public.permissions p on rp.permission_id=p.id
 where rp.role_id=s.role_id and p.code in ('emergency.view','emergency.manage'))=2 order by s.full_name
$$;

create or replace function public.emergency_change(actor uuid,request_id uuid,expected integer,
 operation text,assignee uuid,note text) returns integer language plpgsql security definer set search_path='' as $$
declare r public.emergency_requests; prior text;
begin
 if not exists(select from public.emergency_staff() s where s.id=actor) then
  raise exception 'Forbidden' using errcode='PT403';
 end if;
 select * into r from public.emergency_requests where id=request_id for update;
 if not found or r.revision is distinct from expected or r.status in ('resolved','cancelled') then
  raise exception 'Refresh request' using errcode='PT409';
 end if;
 prior:=r.status;
 if operation='assign' then
  if not exists(select from public.emergency_staff() s where s.id=assignee) then raise exception 'Invalid assignment'; end if;
  r.assigned_to:=assignee;
 elsif prior='new' and operation='acknowledged' then
  r.acknowledged_by:=actor; r.acknowledged_at:=now(); r.status:=operation;
 elsif prior<>'new' and (
  (operation in ('resolved','cancelled')) or
  (operation='contact_attempted' and prior in ('acknowledged','contact_attempted')) or
  (operation='contacted' and prior in ('acknowledged','contact_attempted')) or
  (operation='awaiting_arrival' and prior in ('acknowledged','contact_attempted','contacted')) or
  (operation='arrived' and prior<>'arrived')) then
  if operation in ('resolved','cancelled') and coalesce(note,'') !~ '[^[:space:]]' then raise exception 'Remarks required'; end if;
  if operation='resolved' then r.resolved_at:=now(); end if;
  if operation='contacted' then r.contacted_at:=now(); end if;
  if operation='arrived' then r.arrived_at:=now(); end if;
  r.status:=operation;
 else raise exception 'Invalid transition' using errcode='PT409';
 end if;
 update public.emergency_requests set status=r.status,assigned_to=r.assigned_to,acknowledged_by=r.acknowledged_by,
 acknowledged_at=r.acknowledged_at,contacted_at=r.contacted_at,arrived_at=r.arrived_at,resolved_at=r.resolved_at,
 revision=revision+1 where id=r.id;
 insert into public.emergency_activity_logs(emergency_request_id,action,previous_status,new_status,performed_by,assigned_to,remarks)
 values(r.id,operation,prior,r.status,actor,r.assigned_to,nullif(btrim(note),''));
 update public.emergency_signal set version=version+1 where singleton;
 return expected+1;
end $$;
revoke all on function public.emergency_submit(uuid,text,integer,text,text), public.emergency_staff(),
 public.emergency_change(uuid,uuid,integer,text,uuid,text) from public,anon,authenticated;
grant execute on function public.emergency_submit(uuid,text,integer,text,text),public.emergency_staff(),
 public.emergency_change(uuid,uuid,integer,text,uuid,text) to service_role;
create or replace function public.emergency_desk(actor uuid,params jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 rights text[]; result jsonb; kind text:=params->>'action';
 term text:=lower(trim(params->>'search')); staff uuid; field text;
begin
 select array_agg(p.code) into rights from public.staff_users s join public.role_permissions rp using(role_id)
 join public.permissions p on p.id=rp.permission_id where s.id=actor and s.is_active;
 if not coalesce('emergency.view'=any(rights),false) then raise exception 'Forbidden' using errcode='PT403'; end if;
 if kind='summary' then
  select jsonb_build_object('fresh',count(*) filter(where status='new'),
   'latest',max(created_at) filter(where status='new'),'oldest',min(created_at) filter(where status='new'),
   'ack',count(*) filter(where status='acknowledged'),
   'progress',count(*) filter(where status in ('contact_attempted','contacted','awaiting_arrival','arrived')),
   'resolved',count(*) filter(where status='resolved'),
   'version',(select version from public.emergency_signal),
   'minutes',(select reminder_minutes from public.emergency_settings)) into result from public.emergency_requests;
  return result;
 end if;
 if kind='settings' then
  if not ('emergency.settings'=any(rights)) then raise exception 'Forbidden' using errcode='PT403'; end if;
  foreach field in array array['management','desk','backup'] loop
   staff:=nullif(params->>field,'')::uuid;
   if staff is not null and not exists(select from public.emergency_staff() s where s.id=staff) then raise exception 'Invalid staff'; end if;
  end loop;
  update public.emergency_settings set management=nullif(params->>'management','')::uuid,
   desk=nullif(params->>'desk','')::uuid,backup=nullif(params->>'backup','')::uuid,
   template_name=nullif(params->>'template_name',''),reminder_minutes=nullif(params->>'reminder_minutes','')::int where singleton;
  return '{"saved":true}';
 end if;
 if kind='review' then
  select jsonb_build_object('record',to_jsonb(r)-'idempotency_key',
   'logs',coalesce((select jsonb_agg(to_jsonb(l) order by l.created_at desc) from public.emergency_activity_logs l
     where l.emergency_request_id=r.id),'[]')) into result from public.emergency_requests r where r.id=(params->>'id')::uuid;
  if result is null then raise exception 'Not found' using errcode='PT404'; end if;
  return result;
 end if;
 if kind<>'list' or kind is null then raise exception 'Unknown operation'; end if;
 with matches as (
  select r.id,r.patient_name,r.age,r.mobile_number,r.reference_number,r.status,r.assigned_to,r.created_at,
   left(r.problem_description,100) as problem_description
  from public.emergency_requests r where
   (coalesce(term,'')='' or strpos(lower(r.patient_name||' '||r.reference_number||' '||r.mobile_number),term)>0)
   and (coalesce(params->>'status','')='' or r.status=params->>'status')
   and (coalesce(params->>'assigned','')='' or r.assigned_to=nullif(params->>'assigned','')::uuid)
   and (coalesce(params->>'from','')='' or r.created_at>=nullif(params->>'from','')::date::timestamp at time zone 'Asia/Kolkata')
   and (coalesce(params->>'to','')='' or r.created_at<(nullif(params->>'to','')::date+1)::timestamp at time zone 'Asia/Kolkata')
 ), page as (
  select * from matches order by (status='new') desc,case when status='new' then created_at end,created_at desc,id
   limit 20 offset greatest(0,(params->>'page')::int)*20
 )
 select jsonb_build_object('items',coalesce((select jsonb_agg(page) from page),'[]'),
  'total',(select count(*) from matches),
  'staff',coalesce((select jsonb_agg(s) from public.emergency_staff() s),'[]'),
  'settings',case when 'emergency.settings'=any(rights) then (select to_jsonb(c) from public.emergency_settings c) end)
 into result;
 return result;
end $$;
revoke all on function public.emergency_desk(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.emergency_desk(uuid,jsonb) to service_role;
commit;
