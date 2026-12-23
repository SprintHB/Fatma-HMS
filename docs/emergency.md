# Emergency Bookings

Emergency Bookings appears immediately below Dashboard. Role administrators without `emergency.view` see Setup and a link to Roles & Permissions. Setup does not load requests, counters or alerts. If emergency permissions are absent, check the database catalog and migration status before assigning roles. An HTTP HEAD response alone cannot confirm table availability.

## Review and rollout

### Staff alerts

The red-bordered sidebar item, Dashboard welcome action and mobile menu indicator share the authorized summary. A positive new-request count switches the sidebar between red and navy once a second. Reduced motion keeps it solid red. The welcome action stays red. Opening the desk or dismissing the temporary notice leaves requests pending. Only the existing backend workflow changes the queue.

Sound is on by default for authorized staff. The 2.4-second Web Audio siren repeats every 30 seconds until the server confirms no unacknowledged requests remain. Opening the desk does not silence it. The browser may require a click or keypress in the workspace. If prompted, select **Allow emergency sound in this tab**. Expand **Emergency sound** to test the device, set volume from 1% to 100% or choose a 15, 30 or 60 second interval. Legacy mute, disabled, zero volume and play-once preferences are ignored. The separate routing reminder in minutes controls the overdue label.

Preferences and the last played timestamp are local to the staff member and browser. Web Locks serialize automatic playback across same-origin tabs with shared storage. Without locks or storage, deduplication across tabs is best effort. Separate devices can sound independently. Browser suspension, offline periods and audio policies may delay or prevent playback. No background worker or guaranteed delivery is provided.

The public form is available from the homepage and footer, and from [Emergency & General Medicine](/specialities#emergency-general-medicine-rmo). Staff use `/admin?tab=emergency`. The direct call target comes from the public hospital configuration. Verify the number, staffing coverage, handoff procedures, consent wording in both languages, retention policy, access roles, local time and reminder policy with hospital management before release. A form receipt documents intake only. The browser dashboard requires a signed-in operator, connectivity and a visible monitoring process. It cannot guarantee a response or replace calling.

### Apply the migration

1. Use a fresh **isolated staging Supabase project** with the hospital's existing base schema and grants. For a new database, apply the project's `supabase/admin_schema.sql`, `supabase/admin_grants.sql`, `supabase/20261221_requests.sql` and `supabase/20261221_whatsapp.sql` in that order. On an existing database check the prerequisites instead of replaying bootstrap files. Verify that `public.staff_users.auth_user_id` maps to the Supabase Auth user and that `public.set_updated_at()`, `auth.uid()`, roles, permissions and role_permissions exist. Confirm that no publication exposes all tables.
2. Confirm the target project in the Supabase SQL Editor. Open a new query, paste the complete contents of [20261222_emergency.sql](../supabase/20261222_emergency.sql) including BEGIN and COMMIT, then run once as the migration owner. Alternatively, from the checkout use the following PowerShell command with a private staging connection configured in the environment.

   ```powershell
   psql "$env:STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f .\supabase\20261222_emergency.sql
   ```

3. Check the resulting access and publication with these read-only queries.

   ```sql
   select relname, relrowsecurity from pg_class
   where relnamespace='public'::regnamespace and relkind='r' and relname like 'emergency_%';
   select pubname,tablename from pg_publication_tables
   where schemaname='public' and tablename like 'emergency_%';
   select code from public.permissions where code like 'emergency.%';
   ```

   Expect five tables with RLS, only `emergency_signal` in `supabase_realtime`, and three permission codes. If that publication is absent, enable Supabase Realtime in staging and add only the signal table to its publication. Keep requests, activity, routing and the outbox private. Never use a publication for all tables. The dashboard polls while Realtime is unavailable.
4. In **Access Management → Roles & Permissions**, give authorized staff `emergency.view` for hospital-wide queue access. Add `emergency.manage` for responders and eligible assignees. Add `emergency.settings` with view for approved routing administrators. No existing role is automatically elevated. Refresh the staff session. Confirm that a separate unauthorized account cannot load the queue or subscribe to the signal.
5. Verify the actual staging Realtime service with two authorized sessions. Check one new request, reconnection, competing acknowledgements and loss of permissions. Use approved synthetic data only. Confirm the configured telephone number and check alerts with audio both muted and enabled. No live migration or production deployment is authorized by this document.

No new production environment variables are required. Keep existing public Supabase configuration and the server-only service key separate. The existing request mode can make localhost a live writer. Never enter test records there. The restricted team proxy rejects both emergency and enquiry submissions with HTTP 503 before forwarding. Run the following only with the project's existing disposable PostgreSQL and Playwright test tools available via NODE_PATH or local dependencies.

```powershell
$env:FH_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:FATMA_LOCAL_REVIEW='1'
$env:FH_EMERGENCY='1'
$env:FH_SEO='1'
$env:FH_EMERGENCY_SHOTS="$PWD\.verification-screenshots\emergency"
node scripts/check-portals.mjs
node scripts/check-request-schema.cjs
node scripts/check-communication.mjs
```

## Boundaries and workflow

- `POST /api/emergency` accepts same-origin JSON with name, age in completed years (0–120), phone, problem and a client-generated UUID retry key. The key is metadata. Age is sent as a decimal string. The existing Indian mobile validator accepts the supported +91 variants. The form limits descriptions to 1,000 characters. On a confirmed insert or identical retry the API returns success and the server-generated EMG reference. A changed payload with the same key conflicts. An unchanged retry works within the open modal. No patient draft is stored in browser storage or the URL. Closing or reloading discards the key. Call directly when confirmation is uncertain.
- The transactional submission RPC creates one request, one initial audit entry and one disabled outbox event. A per-mobile limit allows five new requests per ten minutes. The per-process limiter allows 30 attempts per minute where ingress supplies an address. Configure the deployment edge to sanitize forwarding headers, enforce request size and apply shared abuse controls across instances. Review limits with the hospital.
- `POST /api/admin/emergency` uses the existing staff session and permission model. The actions are summary, list, review, change and settings. Searches stay in POST bodies. Pages contain 20 rows. Search covers patient name, local mobile digits and reference. Date boundaries use India Standard Time. New requests appear oldest first with no clinical scoring. Assignment can occur before acknowledgement. Every management action uses a revision, a row lock and a transactional activity record. On conflict reload the details and verify current status before retrying.
- Only an explicit acknowledgement moves a new request forward. Staff can record repeated contact attempts, contact, awaiting arrival or arrival as applicable. Dialling never records an outcome. Arrivals may skip contact steps. Resolution and cancellation require operational remarks and are terminal. Do not repeat sensitive details in remarks.
- Authenticated Realtime reads only a counter via an active staff permission policy. Changes trigger server-authorized reads. Focus, visibility return, network return, subscription and 15-second polling reconcile summaries. The newest pending submission timestamp detects arrivals even when the total stays unchanged. Stale versions are ignored. During a temporary outage, reminders continue for the last known pending requests. Access denial and logout stop playback.
- Emergency creation writes a unique disabled WhatsApp event with a request link in the database, without a patient payload. Notification settings can save eligible management, desk and backup staff IDs, a future template name and a reminder threshold. There is no enable switch. Production adapters reject emergency delivery. A future approved worker must check current permissions, deduplicate by event and recipient, enforce retry limits, use an approved template with reference and authenticated dashboard link only, and verify provider events. Do not replay disabled events or assume a provider receipt from a browser action.

## Implementation files

- Database and APIs include `supabase/20261222_emergency.sql`, `src/app/api/emergency/route.ts`, `src/app/api/admin/emergency/route.ts`, `src/lib/emergency.ts` and `src/lib/emergencyApi.ts`.
- Public UI includes `src/components/home/HeroSection.tsx`, `src/app/specialities/page.tsx`, `src/components/modals/HmsModals.tsx` and `src/components/modals/EmergencyForm.tsx`.
- Staff UI and permissions include `src/components/admin/AdminWorkspace.tsx`, `src/components/admin/EmergencyDesk.tsx` and `src/lib/permissionLabels.ts`. Provider readiness uses `src/lib/communicationProviders.ts`.
- Verification and preview use `scripts/share.mjs`, `scripts/portal-fixture.mjs`, `scripts/check-portals.mjs`, `scripts/check-communication.mjs`, `scripts/emergency-fixture.mjs` and `scripts/check-emergency.mjs`. Documentation is in `docs/emergency.md` and `memory.md`.
