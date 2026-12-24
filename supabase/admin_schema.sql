create extension if not exists pgcrypto;

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  module text not null,
  description text not null default ''
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.staff_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid,
  role_id uuid not null references public.roles(id),
  staff_code text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  designation text not null,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id text not null,
  module text not null,
  action text not null,
  target_table text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.departments (
  id text primary key,
  slug text not null unique,
  name text not null,
  is_bookable boolean not null default true,
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.doctors (
  id text primary key,
  slug text not null unique,
  department_id text not null references public.departments(id),
  full_name text not null,
  qualifications text not null,
  specialty_label text not null,
  role_badge text not null default '',
  opd_schedule text not null default '',
  portrait_url text,
  online_booking_enabled boolean not null default false,
  is_active boolean not null default true,
  display_order integer not null default 0,
  team_group text not null default 'consultant' check (team_group in ('consultant', 'rmo', 'intensivist')),
  highlight text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.patient_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null unique,
  patient_name text not null,
  patient_phone text not null,
  patient_email text not null default '',
  patient_age integer,
  patient_gender text not null default '',
  department_id text not null references public.departments(id),
  doctor_id text not null references public.doctors(id),
  preferred_date text not null,
  preferred_slot text not null,
  confirmed_date text,
  confirmed_slot text,
  booking_source text not null check (booking_source in ('website','front_desk','phone','whatsapp')),
  status text not null check (status in ('pending','confirmed','rescheduled','completed','cancelled','no_show')),
  patient_notes text not null default '',
  staff_remarks text not null default '',
  dpdp_consent boolean not null default false,
  consent_at timestamptz,
  created_by_staff_id uuid references public.staff_users(id),
  confirmed_by_staff_id uuid references public.staff_users(id),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_revision bigint not null default 0
);

create table if not exists public.enquiry_messages (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  enquiry_type text not null check (enquiry_type in ('general','opd_appointment','admission','health_package','insurance_tpa','feedback','hr_careers','callback','others')),
  sender_name text not null,
  sender_phone text not null,
  sender_email text not null default '',
  preferred_callback_time text not null default '',
  department_id text references public.departments(id),
  message text not null,
  dpdp_consent boolean not null default false,
  status text not null check (status in ('new','contacted','in_progress','resolved','spam')),
  assigned_to_staff_id uuid references public.staff_users(id),
  internal_notes text not null default '',
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partner_enquiries (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  institute_name text not null,
  contact_person_name text not null,
  contact_designation text not null,
  official_phone text not null,
  official_email text not null,
  institute_address text not null,
  official_website text,
  placement_cell_phone text not null,
  tpo_name text not null,
  dpdp_consent boolean not null default false,
  status text not null default 'new' check (status in ('new','contacted','in_progress','partnered','closed','spam')),
  assigned_to_staff_id uuid references public.staff_users(id),
  internal_notes text not null default '',
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.career_openings (
  id text primary key,
  slug text not null unique,
  title text not null,
  category text not null,
  department_name text not null,
  qualification text not null,
  experience_range text not null,
  shift_type text not null,
  location text not null,
  summary text not null,
  responsibilities jsonb not null default '[]'::jsonb,
  status text not null check (status in ('draft','open','closed','archived')),
  eligibility text not null default '',
  application_start_date date,
  application_deadline timestamptz,
  application_url text,
  show_in_ticker boolean not null default true,
  created_by_staff_id uuid references public.staff_users(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.career_applications (
  id uuid primary key default gen_random_uuid(),
  application_ref text not null unique,
  opening_id text references public.career_openings(id),
  is_talent_pool boolean not null default false,
  applicant_name text not null,
  applicant_phone text not null,
  applicant_email text not null default '',
  "current_role" text not null default '',
  experience_years integer,
  resume_url text not null default '',
  cover_note text not null default '',
  status text not null check (status in ('received','shortlisted','interviewed','hired','rejected')),
  reviewed_by_staff_id uuid references public.staff_users(id),
  hr_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id text primary key,
  slug text not null unique,
  title text not null,
  event_type text not null check (event_type in ('health_camp','eye_camp','awareness','announcement','award')),
  summary text not null,
  description text not null,
  banner_image_url text not null default '',
  venue text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_featured boolean not null default false,
  show_in_ticker boolean not null default true,
  is_pinned boolean not null default false,
  cta_label text not null default '',
  cta_url text not null default '',
  status text not null check (status in ('draft','published','completed','archived')),
  created_by_staff_id uuid references public.staff_users(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  section_group text not null default 'updates' check (section_group in ('updates','events')),
  category text not null default 'hospital_updates' check (category in (
    'public_notices','important_alerts','doctor_availability','hospital_updates','health_packages','government_schemes',
    'events','health_camps','awards_recognition'
  )),
  summary text not null default '',
  body text not null default '',
  image_url text,
  attachment_url text,
  venue text,
  cta_label text not null default '',
  cta_url text not null default '',
  is_pinned boolean not null default false,
  show_in_ticker boolean not null default true,
  priority integer not null default 0,
  status text not null default 'draft' check (status in ('draft','scheduled','published','archived')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_by_staff_id uuid references public.staff_users(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.blogs (
  id text primary key,
  slug text not null unique,
  title text not null,
  category text not null,
  summary text not null,
  read_time text not null,
  cover_image_url text not null,
  author_doctor_id text not null references public.doctors(id),
  key_takeaways jsonb not null default '[]'::jsonb,
  content_sections jsonb not null default '[]'::jsonb,
  status text not null check (status in ('draft','scheduled','published','archived')),
  created_by_staff_id uuid references public.staff_users(id),
  updated_by_staff_id uuid references public.staff_users(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_patient_bookings_status on public.patient_bookings(status);
create index if not exists idx_patient_bookings_date on public.patient_bookings(preferred_date);
create index if not exists idx_patient_bookings_department on public.patient_bookings(department_id);
create index if not exists idx_enquiry_status on public.enquiry_messages(status);
create index if not exists idx_enquiry_created on public.enquiry_messages(created_at desc);
create index if not exists idx_partner_enquiry_status on public.partner_enquiries(status);
create index if not exists idx_partner_enquiry_created on public.partner_enquiries(created_at desc);
create index if not exists idx_activity_created on public.activity_logs(created_at desc);
create index if not exists idx_career_status on public.career_openings(status);
create index if not exists idx_announcements_status on public.announcements(status);
create index if not exists idx_announcements_section_group on public.announcements(section_group);
create index if not exists idx_events_status on public.events(status);
create index if not exists idx_blogs_status on public.blogs(status);
create index if not exists idx_blogs_slug on public.blogs(slug);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_roles_updated_at on public.roles;
create trigger set_roles_updated_at before update on public.roles for each row execute function public.set_updated_at();
drop trigger if exists set_staff_updated_at on public.staff_users;
create trigger set_staff_updated_at before update on public.staff_users for each row execute function public.set_updated_at();
drop trigger if exists set_bookings_updated_at on public.patient_bookings;
create trigger set_bookings_updated_at before update on public.patient_bookings for each row execute function public.set_updated_at();
drop trigger if exists set_enquiries_updated_at on public.enquiry_messages;
create trigger set_enquiries_updated_at before update on public.enquiry_messages for each row execute function public.set_updated_at();
drop trigger if exists set_partner_enquiries_updated_at on public.partner_enquiries;
create trigger set_partner_enquiries_updated_at before update on public.partner_enquiries for each row execute function public.set_updated_at();
drop trigger if exists set_careers_updated_at on public.career_openings;
create trigger set_careers_updated_at before update on public.career_openings for each row execute function public.set_updated_at();
drop trigger if exists set_applications_updated_at on public.career_applications;
create trigger set_applications_updated_at before update on public.career_applications for each row execute function public.set_updated_at();
drop trigger if exists set_events_updated_at on public.events;
create trigger set_events_updated_at before update on public.events for each row execute function public.set_updated_at();
drop trigger if exists set_announcements_updated_at on public.announcements;
create trigger set_announcements_updated_at before update on public.announcements for each row execute function public.set_updated_at();
drop trigger if exists set_blogs_updated_at on public.blogs;
create trigger set_blogs_updated_at before update on public.blogs for each row execute function public.set_updated_at();

insert into public.permissions(code,module,description) values
('dashboard.view','Dashboard','View dashboard statistics'),
('enquiries.view','Enquiry Messages','View enquiry messages'),
('enquiries.manage','Enquiry Messages','Manage and assign enquiry messages'),
('partner_enquiries.view','Partner Enquiries','View college and institute placement partnership submissions'),
('partner_enquiries.manage','Partner Enquiries','Update status, assign staff, add internal notes, and delete partner enquiries'),
('bookings.view','Patient Bookings','View patient bookings'),
('bookings.create','Patient Bookings','Create desk bookings'),
('bookings.confirm','Patient Bookings','Confirm or reschedule bookings'),
('bookings.cancel','Patient Bookings','Cancel or complete bookings'),
('doctors.view','Doctors','View doctors roster'),
('doctors.manage','Doctors','Add, edit, and delete doctor profiles and portraits'),
('careers.manage','Announcements','Manage career openings'),
('applications.view','Announcements','View career applications'),
('events.manage','Announcements','Manage events'),
('events.publish','Announcements','Publish events'),
('cms.ivf','CMS','Edit and preview fertility consultation content'),
('cms.publish','CMS','Publish approved CMS content'),
('blogs.manage','Blogs','Manage blog articles'),
('blogs.publish','Blogs','Publish blog articles'),
('users.manage','Access Management','Manage staff users'),
('roles.manage','Access Management','Manage roles and permissions')
on conflict(code) do nothing;

create or replace view public.v_admin_dashboard_stats as
select
  (select count(*) from public.patient_bookings where created_at::date = current_date) as todays_bookings,
  (select count(*) from public.patient_bookings where status = 'pending') as pending_confirmations,
  (select count(*) from public.enquiry_messages where status = 'new') as unread_enquiries,
  (select count(*) from public.career_openings where status = 'open') +
  (select count(*) from public.events where status = 'published' and ends_at >= now()) as open_careers_upcoming_events,
  (select count(*) from public.blogs where status = 'published') as published_blogs;

-- Explicit grants for server-side Supabase service_role access and RLS lockdown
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
  public.partner_enquiries,
  public.career_openings,
  public.career_applications,
  public.announcements,
  public.events,
  public.blogs,
  public.v_admin_dashboard_stats
to service_role;

revoke all on
  public.roles,
  public.permissions,
  public.role_permissions,
  public.staff_users,
  public.activity_logs,
  public.departments,
  public.doctors,
  public.patient_bookings,
  public.enquiry_messages,
  public.partner_enquiries,
  public.career_openings,
  public.career_applications,
  public.announcements,
  public.events,
  public.blogs,
  public.v_admin_dashboard_stats
from anon, authenticated;

alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.staff_users enable row level security;
alter table public.activity_logs enable row level security;
alter table public.departments enable row level security;
alter table public.doctors enable row level security;
alter table public.patient_bookings enable row level security;
alter table public.enquiry_messages enable row level security;
alter table public.partner_enquiries enable row level security;
alter table public.career_openings enable row level security;
alter table public.career_applications enable row level security;
alter table public.events enable row level security;
alter table public.announcements enable row level security;
alter table public.blogs enable row level security;

