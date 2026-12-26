-- Apply after 20261222_emergency.sql and 20261226_whatsapp_outbox.sql.
begin;
create table public.emergency_alert_contacts (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(btrim(name)) between 1 and 100),
 phone text not null check(phone ~ '^[1-9][0-9]{7,14}$'),
 designation text not null default '' check(length(designation)<=100),
 enabled boolean not null default false,
 consent_at timestamptz,
 removed_at timestamptz,
 revision integer not null default 1,
 updated_at timestamptz not null default now(),
 check(not enabled or (consent_at is not null and removed_at is null))
);
create unique index emergency_unique_number on public.emergency_alert_contacts(phone) where removed_at is null;
create table public.emergency_alert_audit (
 id uuid primary key default gen_random_uuid(),
 contact_id uuid not null references public.emergency_alert_contacts,
 actor uuid not null references public.staff_users,
 operation text not null,
 created_at timestamptz not null default now()
);
alter table public.emergency_alert_contacts enable row level security;
alter table public.emergency_alert_audit enable row level security;
revoke all on public.emergency_alert_contacts,public.emergency_alert_audit from public,anon,authenticated,service_role;
grant select on public.emergency_alert_contacts,public.emergency_alert_audit to service_role;
alter table public.whatsapp_outbox
 add column contact_id uuid references public.emergency_alert_contacts,
 add column contact_revision integer,
 add column recipient_name text,
 add column phone_suffix text,
 add column alert_mode text check(alert_mode in ('test','production'));
create index emergency_alert_history on public.whatsapp_outbox(source_id,created_at desc) where contact_id is not null;
create index emergency_contact_history on public.whatsapp_outbox(contact_id,created_at desc) where contact_id is not null;

-- Only server-authenticated operators may mutate contacts or request manual sends.
create function public.emergency_alert_manage(actor uuid,op text,p jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare c public.emergency_alert_contacts; job public.whatsapp_outbox; result uuid;
begin
 if not exists(select from public.staff_users s join public.role_permissions rp using(role_id)
 join public.permissions perm on perm.id=rp.permission_id
 where s.id=actor and s.is_active and perm.code='emergency.settings') then
  raise exception 'Denied' using errcode='PT403';
 end if;
 if op='add' then
  insert into public.emergency_alert_contacts(name,phone,designation,enabled,consent_at)
  values(p->>'name',p->>'phone',p->>'designation',(p->>'enabled')::boolean,
    case when (p->>'consent')::boolean then now() end) returning * into c;
 else
  if op='retry' then
   select * into job from public.whatsapp_outbox where id=(p->>'id')::uuid
    and event_type='emergency.alert' and alert_mode=p->>'mode'
    and status in ('failed','pending') and retry_count<5
    and error_code is distinct from 'OUTCOME_UNKNOWN' for update;
   if not found then raise exception 'Unavailable' using errcode='PT409'; end if;
  end if;
  select * into c from public.emergency_alert_contacts
   where id=coalesce(job.contact_id,(p->>'id')::uuid) and removed_at is null for update;
  if not found or c.revision is distinct from coalesce(job.contact_revision,(p->>'revision')::int)
   then raise exception 'Refresh' using errcode='PT409'; end if;
  if op='edit' then
   update public.emergency_alert_contacts set name=p->>'name',phone=p->>'phone',designation=p->>'designation',
    enabled=(p->>'enabled')::boolean,consent_at=case when (p->>'consent')::boolean then
      case when phone=p->>'phone' then coalesce(consent_at,now()) else now() end end,
    updated_at=now(),revision=revision+1 where id=c.id;
  elsif op='delete' then
   update public.emergency_alert_contacts set enabled=false,removed_at=now(),updated_at=now(),revision=revision+1 where id=c.id;
  elsif op in ('test','retry') then
   if not c.enabled or c.consent_at is null or (p->>'mode'='test' and c.phone is distinct from p->>'verified')
    then raise exception 'Ineligible' using errcode='PT403'; end if;
   if op='test' then
    if p->>'mode'<>'test' then raise exception 'Test only' using errcode='PT403'; end if;
    if exists(select from public.emergency_alert_audit where contact_id=c.id and operation='test'
       and created_at>now()-interval '15 seconds') then raise exception 'Wait' using errcode='PT429'; end if;
    insert into public.whatsapp_outbox(event_type,source_id,contact_id,contact_revision,recipient_name,phone_suffix,
      alert_mode,status,template_name,idempotency_key)
     values('emergency.test',c.id,c.id,c.revision,c.name,right(c.phone,4),'test','pending','hello_world',
       'contact-test:'||c.id||':'||(p->>'key')) returning id into result;
   else
    update public.whatsapp_outbox set status='pending',error_code=null,provider_message_id=null,
      retry_count=retry_count+1,updated_at=now() where id=job.id returning id into result;
   end if;
  else raise exception 'Denied' using errcode='PT403';
  end if;
 end if;
 insert into public.emergency_alert_audit(contact_id,actor,operation) values(c.id,actor,op);
 return coalesce(result,c.id);
exception when unique_violation then raise exception 'Duplicate' using errcode='PT409';
end $$;

-- The original procedure still owns intake, rate limits, activity and realtime signals.
create function public.emergency_submit_alert(k uuid,n text,a integer,m text,d text,
 alert_kind text,verified text,template text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ref text; source uuid; repeated boolean;
begin
 perform pg_advisory_xact_lock(hashtext(k::text));
 repeated:=exists(select from public.emergency_requests where idempotency_key=k);
 ref:=public.emergency_submit(k,n,a,m,d);
 select id into source from public.emergency_requests where idempotency_key=k;
 if not repeated then
  begin
   insert into public.whatsapp_outbox(event_type,source_id,contact_id,contact_revision,recipient_name,phone_suffix,
     alert_mode,status,template_name,idempotency_key)
    select 'emergency.alert',source,c.id,c.revision,c.name,right(c.phone,4),alert_kind,'pending',template,
      'emergency.alert:'||source||':'||c.id
    from public.emergency_alert_contacts c
    where c.enabled and c.consent_at is not null and c.removed_at is null
     and ((alert_kind='test' and c.phone=verified and template='hello_world'
       and (n,a,m,d)=('Demo Emergency',30,'9000000000','TEST ONLY - DO NOT CALL'))
       or (alert_kind='production' and template<>'hello_world' and verified is null))
    on conflict(idempotency_key) do nothing;
  exception when others then
   raise warning 'Emergency alert queue unavailable (%)',SQLSTATE;
  end;
 end if;
 return jsonb_build_object('reference',ref,'source',source);
end $$;

-- Conditional claim prevents two workers sending the same job. Recheck consent and revision.
create function public.emergency_alert_claim(job_id uuid,kind text,verified text,template text)
returns text language plpgsql security definer set search_path='' as $$
declare dest text; job public.whatsapp_outbox;
begin
 select * into job from public.whatsapp_outbox where id=job_id and status='pending'
  and event_type in ('emergency.alert','emergency.test') and alert_mode=kind for update skip locked;
 if not found then return null; end if;
 select phone into dest from public.emergency_alert_contacts where id=job.contact_id
  and enabled and consent_at is not null and removed_at is null and revision=job.contact_revision
  and job.template_name=template and ((kind='test' and phone=verified and template='hello_world')
   or (kind='production' and job.event_type='emergency.alert' and template<>'hello_world')) for share;
 update public.whatsapp_outbox set status=case when dest is null then 'failed' else 'processing' end,
  error_code=case when dest is null then 'INELIGIBLE' end,updated_at=now() where id=job_id;
 return dest;
end $$;
revoke all on function public.emergency_alert_manage(uuid,text,jsonb),
 public.emergency_submit_alert(uuid,text,integer,text,text,text,text,text),
 public.emergency_alert_claim(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.emergency_alert_manage(uuid,text,jsonb),
 public.emergency_submit_alert(uuid,text,integer,text,text,text,text,text),
 public.emergency_alert_claim(uuid,text,text,text) to service_role;
commit;
