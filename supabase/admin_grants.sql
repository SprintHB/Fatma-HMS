-- Apply once to an existing Fatma Hospital Supabase project when the admin
-- service-role client receives "permission denied for table staff_users".
-- This does not grant access to anon or authenticated roles.
grant usage on schema public to service_role;
grant all privileges on table
  public.roles,
  public.permissions,
  public.role_permissions,
  public.staff_users,
  public.activity_logs,
  public.departments,
  public.doctors,
  public.patient_bookings,
  public.enquiry_messages,
  public.career_openings,
  public.career_applications,
  public.events,
  public.blogs,
  public.v_admin_dashboard_stats
to service_role;

select has_table_privilege(
  'service_role',
  'public.staff_users',
  'select'
) as service_role_can_read_staff_users;
