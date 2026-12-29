# Emergency Bookings

## Live emergency desk activation

Open **Emergency Bookings → Manage Alert Contacts** to check the current server. “Configured” checks local settings and eligible contacts only. Confirm Meta approval and delivery separately. Continue monitoring the desk and using direct calls independently of WhatsApp.

1. Register a hospital-controlled sender in WhatsApp Manager, verify ownership and obtain a server-side production token with messaging access to that account. Replace the developer sender ID, business account ID and token on the production host. Never paste credentials into the editor.
2. Submit a parameter-free template for approval in the intended language. Suggested wording for hospital staff is “Fatma Hospital received a new emergency booking. Please check the secure emergency dashboard immediately.” Set WHATSAPP_EMERGENCY_TEMPLATE and WHATSAPP_EMERGENCY_LANGUAGE to the approved name and language. The current production path does not use custom test text.
3. Review every enabled contact for hospital authorization and consent. Remove test recipients from live routing. Configure META_APP_SECRET and META_WEBHOOK_VERIFY_TOKEN on the host and subscribe the HTTPS webhook to messages.
4. Only after approval, use a production build with WHATSAPP_PROVIDER=meta, WHATSAPP_ENABLED=true, WHATSAPP_TEST_MODE=false, WHATSAPP_EMERGENCY_TEST_AUTO_SEND=false and WHATSAPP_AUTO_SEND=true. Redeploy with the production environment. Verify the app displays the expected routing state and check the receipt in Review. Do not replay prior bookings.

The main localhost form saves ordinary submissions to the configured Supabase project when development writes are enabled. It needs no separate HMS_REQUEST_MODE variable. A successful save returns an EMG reference. For ordinary localhost submissions, apply [the development form alert function](../supabase/20261231_emergency_form_test.sql) once after the emergency contact and text migrations. With WHATSAPP_EMERGENCY_TEST_AUTO_SEND=true, WHATSAPP_TEST_MODE=true and WHATSAPP_AUTO_SEND=false, the server queues one parameter-free hello_world template per new booking for the enabled, consenting contact matching WHATSAPP_TEST_RECIPIENT. It never sends to the form number. Without the function, intake still works but no normal developer alert is queued. Team preview stays simulated. The separate Admin test uses custom text.

## WhatsApp alerts from the existing booking form

1. Check that the approved development Supabase project already has the request, WhatsApp history and [emergency schema](../supabase/20261222_emergency.sql). Apply [the shared outbox](../supabase/20261226_whatsapp_outbox.sql) and [contacts and routing](../supabase/20261227_emergency_alert_contacts.sql) in order if missing, then [the text settings and claim migration](../supabase/20261228_emergency_text.sql). No backfill or replay is needed.
2. Keep the server credentials and verified recipient in the ignored env file. Use `WHATSAPP_PROVIDER=meta`, `WHATSAPP_ENABLED=true`, `WHATSAPP_TEST_MODE=true`, `WHATSAPP_AUTO_SEND=false`, and `WHATSAPP_EMERGENCY_TEST_AUTO_SEND=true`. Restart with `npm run dev`. Keep the general request mode unchanged.
3. Sign in at [Emergency Bookings](http://localhost:3000/admin?tab=emergency) with emergency.view and emergency.settings. Select **Manage Alert Contacts**. Enter a consenting recipient's international number and name, confirm consent, enable alerts and save. Check for “Matches test number”. Editing the phone requires fresh consent. Delete archives the contact. An individual test sends a real hello_world and does not create a booking.
4. From the verified WhatsApp account, message the Meta sender to open the 24-hour window. An outbound hello_world alone does not open it. Edit the text in **Communication → WhatsApp Settings → Emergency booking text** if needed. Saving does not send a message.
5. Coordinate with desk staff first. **Admin test creates a real queue entry and triggers the usual dashboard siren and blinking.** In the same signed-in browser on localhost, open the existing Emergency Booking form on the homepage. Select **Admin test** and submit the fixed synthetic details. The route validates the host, session, permissions, test flag and exact fields. Ordinary submissions never use custom text. The test works with the dashboard closed. The application server must remain running.
6. Open **Review → WhatsApp notifications → Refresh alerts**. Check the masked recipient and timestamp. Accepted by Meta means the API returned a message ID. Only a signed delivered or read event confirms receipt. If Meta returns 131047, send a fresh inbound message and retry while the booking is still awaiting acknowledgement. After testing, close the training request using the existing desk workflow and turn the emergency test flag off. Do not call the synthetic number.

### Operations

The original intake RPC and signal remain authoritative. A wrapper queues one job per eligible contact in the same transaction. Queue failure is isolated. An after-response task claims jobs and rechecks consent, revision and mode before sending. A failed send does not undo the booking. Retry is available to settings operators for eligible failed or pending jobs, up to five times. A timeout or interruption after dispatch requires reconciliation with Meta before resending. There is no independent scheduler for process outages. No patient fields enter the template or WhatsApp notification log.

For delivery receipts configure the Meta messages subscription at the deployed HTTPS path `/api/webhooks/whatsapp` with server-only `META_APP_SECRET` and `META_WEBHOOK_VERIFY_TOKEN`. Keep callback query strings out of proxy logs. The restricted public team preview does not expose this endpoint. The old /api/whatsapp/webhook route remains available directly on the app.

For temporary Meta verification, apply `supabase/20261229_whatsapp_receipts.sql` then `supabase/20261230_whatsapp_events.sql` to the intended Supabase project before receiving receipts. Set both server secrets and check the existing business and phone IDs. Restart `npm run dev`, run `npm run webhook:dev` separately, then run `npm run webhook:tunnel` (runs `cloudflared tunnel --url http://127.0.0.1:3001`). Append `/api/webhooks/whatsapp` to the generated HTTPS origin. Use the verify token in Meta and subscribe to messages. Keep debug logging off. Stop cloudflared after testing and update Meta when the temporary hostname changes. The proxy only forwards exact GET and POST callbacks. Receipt handling never sends a message.

Keep production disabled pending approval. The future production path requires the production runtime, test mode false, automatic sends true, an approved parameter-free `WHATSAPP_EMERGENCY_TEMPLATE` other than hello_world, matching `WHATSAPP_EMERGENCY_LANGUAGE`, a production sender and authorized credentials. It routes to all enabled, consented contacts. Review every contact and remove developer numbers first. The proposed alert should direct staff to the authenticated dashboard without any patient details.

With the existing disposable PGlite test dependency available, run `node --conditions=react-server scripts/check-emergency-alerts.mjs` for the offline route, database and webhook regression.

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

Keep existing public Supabase configuration and the server-only service key separate. Use the authorized Admin test flow above for controlled synthetic intake. The restricted team proxy rejects both emergency and enquiry submissions with HTTP 503 before forwarding. Run the following only with the project's existing disposable PostgreSQL and Playwright test tools available via NODE_PATH or local dependencies.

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
- The original disabled event and staff routing settings remain separate from contact-based dispatch. Only the per-contact emergency jobs described above qualify. Never replay disabled events.

## Implementation files

- Database and APIs include `supabase/20261222_emergency.sql`, `src/app/api/emergency/route.ts`, `src/app/api/admin/emergency/route.ts`, `src/lib/emergency.ts` and `src/lib/emergencyApi.ts`.
- Public UI includes `src/components/home/HeroSection.tsx`, `src/app/specialities/page.tsx`, `src/components/modals/HmsModals.tsx` and `src/components/modals/EmergencyForm.tsx`.
- Staff UI and permissions include `src/components/admin/AdminWorkspace.tsx`, `src/components/admin/EmergencyDesk.tsx` and `src/lib/permissionLabels.ts`. Provider readiness uses `src/lib/communicationProviders.ts`.
- Verification and preview use `scripts/share.mjs`, `scripts/portal-fixture.mjs`, `scripts/check-portals.mjs`, `scripts/check-communication.mjs`, `scripts/emergency-fixture.mjs` and `scripts/check-emergency.mjs`. Documentation is in `docs/emergency.md` and `memory.md`.
