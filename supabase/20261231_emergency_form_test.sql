-- Local developer template dispatch. No changes to production or webhook functions.
begin;
create or replace function public.emergency_submit_form_test(
 k uuid,n text,a integer,m text,d text,verified text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare ref text; source uuid; repeated boolean;
begin
 perform pg_advisory_xact_lock(hashtext(k::text));
 repeated:=exists(select from public.emergency_requests where idempotency_key=k);
 ref:=public.emergency_submit(k,n,a,m,d);
 select id into source from public.emergency_requests where idempotency_key=k;
 if not repeated then
  begin
   insert into public.whatsapp_outbox(event_type,source_id,contact_id,contact_revision,
     recipient_name,phone_suffix,alert_mode,status,template_name,idempotency_key)
   select 'emergency.alert',source,c.id,c.revision,c.name,right(c.phone,4),
     'test','pending','hello_world','form-test:'||source
   from public.emergency_alert_contacts c
   where c.phone=verified and c.enabled and c.consent_at is not null and c.removed_at is null
   on conflict(idempotency_key) do nothing;
  exception when others then
   raise warning 'Developer alert unavailable (%)', SQLSTATE;
  end;
 end if;
 return jsonb_build_object('reference',ref,'source',source);
end $$;

-- Choose the format from the stored job, including on authorized manual retries.
create or replace function public.emergency_developer_claim(job_id uuid,verified text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare dest text;
begin
 if exists(select from public.whatsapp_outbox where id=job_id
    and event_type='emergency.alert' and idempotency_key='form-test:'||source_id) then
  dest:=public.emergency_alert_claim(job_id,'test',verified,'hello_world');
  if dest is null then return null; end if;
  return jsonb_build_object('template','hello_world','phone',dest);
 end if;
 return public.emergency_text_claim(job_id,verified);
end $$;
revoke all on function public.emergency_submit_form_test(uuid,text,integer,text,text,text),
 public.emergency_developer_claim(uuid,text) from public,anon,authenticated;
grant execute on function public.emergency_submit_form_test(uuid,text,integer,text,text,text),
 public.emergency_developer_claim(uuid,text) to service_role;
commit;
