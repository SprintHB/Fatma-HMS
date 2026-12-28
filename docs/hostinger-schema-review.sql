-- For the owner to review on the approved project. Metadata only.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '10s';
WITH required(name) AS (
  SELECT unnest(ARRAY[
    'hms.users','hms.roles','hms.sessions','hms.attempts','hms.bootstrap',
    'hms.audit','hms.settings','hms.revisions','hms.records','hms.media',
    'hms.doctor_registration','public.staff_users','public.roles','public.permissions',
    'public.role_permissions','public.activity_logs','public.departments','public.doctors',
    'public.patient_bookings','public.lab_report_requests','public.diagnostic_visibility',
    'public.enquiry_messages','public.partner_enquiries','public.announcements','public.events',
    'public.career_openings','public.career_applications','public.blogs','public.communication_history',
    'public.emergency_settings','public.emergency_alert_contacts','public.whatsapp_outbox',
    'public.emergency_signal','public.v_admin_dashboard_stats'
  ])
)
SELECT name, c.oid IS NOT NULL AS present, c.relrowsecurity AS rls,
       has_table_privilege('anon',c.oid,'SELECT') AS anon_read,
       has_table_privilege('authenticated',c.oid,'SELECT') AS signed_in_read
FROM required LEFT JOIN pg_class c ON c.oid=to_regclass(name) ORDER BY name;

SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema='public' AND table_name='doctors'
ORDER BY ordinal_position;

SELECT nspname, has_schema_privilege('anon',oid,'USAGE') AS anon_usage,
       has_schema_privilege('authenticated',oid,'USAGE') AS signed_in_usage
FROM pg_namespace WHERE nspname='hms';
ROLLBACK;
