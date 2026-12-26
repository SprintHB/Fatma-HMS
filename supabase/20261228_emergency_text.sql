-- Apply after 20261227_emergency_alert_contacts.sql. No changes to existing contact grants.
begin;
alter table public.emergency_settings
 add column if not exists test_alert_wording text check(length(btrim(test_alert_wording)) between 1 and 2000);
grant update(test_alert_wording) on public.emergency_settings to service_role;

-- Revalidate the synthetic record and lock the same job as the template worker.
-- Only server-side booking metadata can populate a text message.
create or replace function public.emergency_text_claim(job_id uuid,verified text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare job public.whatsapp_outbox; ref text; booked timestamptz; wording text;
begin
 select * into job from public.whatsapp_outbox where id=job_id and status='pending'
   and alert_mode='test' and event_type='emergency.alert' for update skip locked;
 if not found then return null; end if;
 select b.reference_number,b.created_at into ref,booked
 from public.emergency_requests b join public.emergency_alert_contacts c on c.id=job.contact_id
 where b.id=job.source_id and b.status='new'
  and (b.patient_name,b.age,b.mobile_number,b.problem_description)=
   ('Demo Emergency',30,'9000000000','TEST ONLY - DO NOT CALL')
  and c.enabled and c.consent_at is not null and c.removed_at is null
  and c.phone=verified and c.revision=job.contact_revision for share;
 if not found then
  update public.whatsapp_outbox set status='failed',error_code='INELIGIBLE',updated_at=now() where id=job.id;
  return null;
 end if;
 select test_alert_wording into wording from public.emergency_settings where singleton;
 update public.whatsapp_outbox set status='processing',template_name=null,updated_at=now() where id=job.id;
 return jsonb_build_object('reference',ref,'created',booked,'wording',wording);
end $$;
revoke all on function public.emergency_text_claim(uuid,text) from public,anon,authenticated;
grant execute on function public.emergency_text_claim(uuid,text) to service_role;
commit;
