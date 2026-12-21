# Appointment and lab report requests

See [WhatsApp communication](whatsapp.md) for the communication history migration, role checks and messaging tests. Apply both migrations before using manual messaging.

## Release checklist

Code and isolated tests were prepared on 21 December 2026. No migration or seed was run against the configured project. A read-only check of Supabase REST metadata showed the old required doctor, department and preference fields. The project had no rows in departments, doctors or patient_bookings. The API did not list lab_report_requests. The check did not read patient records or inspect database internals.

1. Use a separate staging project. Retain the existing public admin schema, Auth and service-role setup. New installations need `supabase/admin_schema.sql` and `supabase/admin_grants.sql` first. Check the deployment target and take a backup. Review existing status constraints, triggers, delivery procedures and staff roles.
2. Apply `supabase/20261221_requests.sql` in a transaction on staging. It extends patient_bookings in place, keeps old references and free-form preferences, replaces its status check, and allows null preferences, department and doctor. It creates lab_report_requests and diagnostic_visibility, indexes, RLS, grants, permissions and change triggers. Only the service role accesses request rows through the Data API. No anonymous or authenticated client policies grant access. Do not run the application against an unmigrated project.
3. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and server-only `SUPABASE_SERVICE_ROLE_KEY`. Continue using the existing private HMS storage configuration in [supabase.md](supabase.md). Local SQLite handles CMS and legacy portal records. The request tables always use the Supabase Data API. Public-only installations use bundled content for catalog candidates. Local review mode simulates requests unless HMS_REQUEST_MODE=supabase enables direct local intake. Team preview requests always stay simulated in development. There is no simulated success, offline queue or SQLite patient-request mirror.
4. Review `node scripts/seed-supabase.mjs --booking-catalog --dry-run`. On an approved target, `node scripts/seed-supabase.mjs --booking-catalog` inserts missing department and doctor IDs only. It skips existing IDs and excludes blogs and careers. Reconcile staff-approved CMS edits, existing inactive rows, department changes and online eligibility separately. Never run the unrestricted seed to repair one doctor. Verify eligibility with GET /api/enquiry.
5. Review grants. Only the existing super_admin role gets new permissions automatically. Assign appropriate combinations through Access Management. Check with real staging staff roles including assigned-only users. Test a synthetic submission through to delivery and inspect the audit trail.
6. Obtain hospital approval for clinical names, Hindi copy, diagnostic availability, emergency details, patient consent, privacy and terms, retention, staff procedures for identity and report ownership checks, communication channels and delivery records. The bundled legal text is draft guidance. Check any published CMS overrides, especially old lab sign-in instructions. Use HTTPS, configure trusted proxy limits and restrict access to request data and backups.
7. Run the checks below and deploy only with explicit authorization. If rollback is needed, pause intake, preserve all request records, and reconcile new nullable rows and statuses before using old code. Never force historical preferences or invent problem descriptions.

## Entry points

| Entry | Result |
| --- | --- |
| Navbar desktop, narrow layout, mobile drawer and mega-menu | General OPD request |
| Home hero primary button, OPD quick action and pre-hydration #open-appointment | General request |
| PageHero variants and About AppointmentCta without a profile | General request |
| Contact quick action and inline link for OPD questions | General request. Submitting the question itself remains an enquiry |
| Home DoctorsDirectory, DoctorsPageClient and BlogDetailClient reviewer | Eligible doctor plus associated department |
| Home CentresOfExcellence and /specialities panel | Active service ID. Enquiry-only centres retain Contact hospital |
| Home HealthPackages | Selected package ID |
| Published HospitalContent and IvfEducation consultation buttons | IVF request. Private preview stays non-submitting |
| Signed-in patient appointments panel | Same public appointment modal. Direct legacy patient creation is blocked |
| Navbar, utility bar, homepage and Contact lab links | Links open the shared popup in place. Anonymous /patient?tab=reports also opens it. A signed-in legacy patient retains the protected report view |
| /admin?tab=bookings | Booking queue and separately permissioned front-desk entry |
| /admin?tab=lab-reports | Lab queue and diagnostic suggestion controls |

Admissions, callbacks, general questions, feedback, insurance and campaign enquiries stay on their existing paths. Published Ayushman and IVF callback topics remain gated. An appointment submission never inserts an enquiry. The public report form never authenticates a patient, retrieves records, uploads reports or provides download links. Existing /api/report/[id] ownership checks remain in place.

## Catalog evidence

The adapter in `src/lib/requests.ts` uses the published CMS output. GET intersects departments and doctors with active, bookable Supabase records. POST rechecks eligibility on the server. An unknown or unpublished ID is rejected. Labels in the browser have no authority. The following is a candidate inventory from the bundled content. Availability depends on publication and the target database.

- Department IDs are general-surgery-urology, obstetrics-gynaecology, neurosurgery, general-internal-medicine, nephrology, orthopaedics, paediatrics, dentistry-critical-care, anaesthesiology-critical-care, oral-maxillofacial-surgery, emergency-general-medicine-rmo and general-specialist-care.
- The bundled online roster has 11 eligible doctors. Run the portal suite for the exact IDs. Ophthalmology, cardiology, blood bank, dialysis and HDU centre listings are enquiry-only. Existing profile eligibility is separate from centre names.
- Packages use `package:basic`, `package:women` and `package:senior`. The homepage package publication gate applies. IVF uses `ivf` only after CMS publication and validation. Ayushman is a campaign, with no automatic clinical booking.
- Named package features supply `test:blood-picture` (complete blood picture), `test:sugar` (blood sugar), `test:lipids` (lipid profile), `test:organ-function` (liver and kidney function), `test:ultrasound` (ultrasound support), `test:cardiac` (cardiac risk assessment) and `test:screening` (diabetes and kidney screening). These are routing labels, without a promise that a standalone test or report exists. Authorized staff can hide suggestions in both forms. Visibility flags cannot introduce tests missing from published content.
- `other` covers uncertainty. A lab request needs a test description. Booking patients describe the service in the problem field. Gallery images, filenames and job listings supply no test names. Missing Hindi translations retain the English label and a review marker.

## HTTP contracts

### Public

GET /api/enquiry returns services, tests, eligible doctors and the published emergency phone. POST /api/enquiry accepts same-origin form data up to 20,000 declared bytes. Responses are private and non-cacheable under next.config.ts.

- Shared fields include `source` (Appointment or LabReport), `name` (1–120), `phone` (Indian mobile normalized to ten digits), `language` (en or hi), `consent=on`, `submission` (UUID v4 retained for retries), `department` (catalog option ID), and an empty `website` honeypot.
- Appointment requires `problem` (1–1000 after trimming, maximum 1000 raw), `context` (general or selected), optional `page` and `section` attribution and a matching `doctor` ID where applicable. General requests require `date` today or later in Asia/Kolkata and an exact `time` option from the shared slots. A doctor is required when the department has eligible doctors. Selected context omits the date and slot. Staff can assign a doctor to a service request later.
- LabReport requires `date` of test through today and a diagnostic ID. `department=other` requires a custom `other` name up to 150 characters in the same editable picker. Catalog IDs reject custom names. Optional `reference` is limited to 100. New lab submissions omit `problem`. Both forms use one mandatory contact consent checkbox.
- Success is 201 with `{id}` after the insert returns its reference. Public references begin FH-OPD- or FH-LAB-YYYYMMDD-. Lab references reuse the booking_ref column name in the separate lab table. They cannot retrieve records. Errors include 400 invalid input, 403 origin, 409 duplicate key, 413 oversized, 429 throttled and 503 unavailable. There is no auto-confirmation. The per-process throttle supplements a PostgreSQL phone limit of six public submissions per minute across both tables.

### Staff

POST /api/admin/requests accepts same-origin JSON with `queue` set to bookings or labs. All actions recheck the authenticated active staff actor. Assigned-only reads, counts, histories and writes are scoped to the staff UUID.

| Action | Input and result |
| --- | --- |
| metrics | Queue-wide or assigned counts. Today uses confirmed date in IST including rescheduled visits |
| list | Optional search, status, date (preferred or test), service and page. Returns items, total, staff, options and eligible doctors. Page size 15 |
| history | id. Returns audit events for a visible record |
| update | id, numeric revision, optional status, staff, notes, doctor, date and time, verify or delivered. Returns saved id. Stale versions, invalid transitions and slot conflicts return 409 |
| catalog | labs only. service and boolean visible update one published diagnostic suggestion |

The legacy staff API retains booking.create and the full-view list. The old unrestricted booking.update path has been removed. Staff submissions use JSON bodies so search text and notes stay out of navigation URLs. Phone actions require a valid number. WhatsApp uses the consent-gated manual preview and communication history. Automated delivery is disabled.

## Permissions and transitions

| Queue | Read | Change |
| --- | --- | --- |
| Bookings | bookings.view or bookings.assigned | bookings.create for desk entry, bookings.assign for staff and doctor, bookings.update for contact and notes, bookings.confirm for confirmation and rescheduling, bookings.cancel for cancellation, completion and no-show |
| Lab | labs.view or labs.assigned | labs.assign for staff, labs.update for notes and status, labs.verify for identity and ownership attestation, labs.release for actual delivery, labs.catalog for suggestion visibility |
| Dashboard | dashboard.view | Request counts and activity require relevant queue access. Assigned-only users receive scoped counts |

- Pending → contacted, confirmed or cancelled. Contacted → confirmed or cancelled. Confirmed or rescheduled → rescheduled, completed, cancelled or no_show. Remaining states are terminal. Confirmation uses a future date and HH:mm IST. Rescheduling preserves original preferences. Exact doctor/date/time collisions are serialized. No appointment duration or overlap model exists.
- New → under_verification or rejected. Under verification → not_ready, ready, patient_not_found or rejected. Not ready → under_verification, ready or rejected. Patient not found → under_verification or closed. Ready → delivered, under_verification or rejected. Delivered or rejected → closed. Closed is terminal. Returning to verification or patient not found resets verification.
- Before release, save identity and ownership verification as a separate action. Only a ready, previously verified record with explicit delivery confirmation can be marked delivered. Opening WhatsApp has no database effect. Delivery is a staff attestation. The application does not transport the report.
- Database triggers write the actor, action, target and time during the same transaction. Status history omits medical details and notes. Public origin is recorded as website.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm run build` and `node scripts/check-portals.mjs`. The portal suite creates a temporary Next build, loopback Supabase fixture and isolated SQLite database. Next requires access to its configured Google fonts on a cold build. Run lint separately from the Windows temporary build. Set FH_SEO=1 to include the SEO check. For browser checks, make playwright-core available to Node, set FH_BROWSER to the Chromium executable and optionally FH_SHOTS to a private screenshot directory. Run `node scripts/check-request-schema.cjs` with @electric-sql/pglite available to Node for an in-memory PostgreSQL check. Optional test tools can be supplied via NODE_PATH without adding runtime dependencies.

The fixture tests HTTP behavior and role scoping. PGlite exercises the SQL separately. Neither proves the target Supabase deployment, live grants, staff procedures, clinical availability or end-to-end delivery. The release checklist still applies.

### Results on 21 December 2026

| Check | Outcome |
| --- | --- |
| TypeScript, ESLint, Next production build | Passed |
| Portal suite, isolated SQLite, mock Supabase HTTP | Passed. Includes failed writes, duplicate UUIDs, invalid catalog and schedule input, Hindi descriptions, callback/contact regressions, legacy ownership, CMS publication and IVF gating |
| Staff HTTP tests | Passed. Includes unauthorized access, dashboard redaction, assigned scope, filters and paging, diagnostic visibility, staff assignment, stale revisions, rescheduling, verification and delivery rejection |
| Chromium | Passed public form overflow checks at 320, 390, 768, 1024 and 1440 px, keyboard selection, language retention, synthetic public submissions and desktop staff dialogs |
| CTA checks | Passed desktop navbar, homepage hash and quick action, centre, package, doctor cards, doctor directory, blog reviewer, speciality, About and Contact samples. Other variants were traced in source. Mobile drawer and every individual profile were not separately clicked |
| SEO | Passed all 15 sitemap entries in the isolated fixture |
| Disposable PostgreSQL | Passed base schema plus migration twice, legacy preferences, Unicode, anonymous denial, duplicate and conflict rejection, verification constraints, staff audit, visibility and cross-table throttling |
| Production Supabase | Metadata and counts only. Migration, grants in the target environment and real writes remain unverified |

Local screenshots under `.verification-screenshots/requests/` are ignored by Git. The four files are appointment.png, lab-mobile.png, bookings.png and lab-reports.png. The browser fixture blocked external requests and images. Screenshots document the forms and synthetic staff dialogs only.

## Files changed

### Added

- `docs/patient-requests.md`
- `scripts/check-request-schema.cjs`
- `scripts/check-requests.mjs`
- `src/app/api/admin/requests/route.ts`
- `src/components/admin/RequestQueue.tsx`
- `src/components/modals/RequestForm.tsx`
- `src/lib/requestIntake.ts`
- `src/lib/requestRepository.ts`
- `src/lib/requests.ts`
- `supabase/20261221_requests.sql`

### Modified

- `docs/supabase.md`
- `memory.md`
- `scripts/check-portals.mjs`
- `scripts/check-seo.mjs`
- `scripts/portal-fixture.mjs`
- `scripts/seed-supabase.mjs`
- `src/app/api/admin/route.ts`
- `src/app/api/enquiry/route.ts`
- `src/app/api/portal/route.ts`
- `src/app/privacy/page.tsx`
- `src/app/specialities/page.tsx`
- `src/app/terms/page.tsx`
- `src/components/Portal.tsx`
- `src/components/admin/AdminWorkspace.tsx`
- `src/components/contact/ContactPageClient.tsx`
- `src/components/home/CentresOfExcellence.tsx`
- `src/components/home/HealthPackages.tsx`
- `src/components/home/HeroSection.tsx`
- `src/components/layout/Navbar.tsx`
- `src/components/modals/HmsModals.tsx`
- `src/components/modals/ModalForms.tsx`
- `src/components/ui/PageHero.tsx`
- `src/data/hospitalData.ts`
- `src/lib/adminRepository.ts`
- `src/types/adminSchema.ts`
