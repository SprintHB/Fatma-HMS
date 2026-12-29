# WhatsApp communication demo

## Local Meta developer test

Use the WhatsApp block in `.env.example` in an ignored server env file. Set `WHATSAPP_PROVIDER=meta` (also accepts `meta-cloud`), enable WhatsApp and test mode, and keep automatic sends false. Use the numeric phone and business account IDs, a Graph version including the v prefix, a temporary token and a Meta-verified international test number. The four older META credential names remain fallbacks. Restart with `npm run dev`.

Open [Communication](http://localhost:3000/admin?tab=communication) as a staff administrator with Communication access and `roles.manage`. Select **WhatsApp Settings**. Test Connection reads the sender display number. Send Test Message submits hello_world in en_US. All six simulation previews are synthetic and use the same generic template when sent. A returned message ID confirms acceptance only. Check the test handset for receipt. After a timeout check Meta before retrying.

The latest 100 checks and sends, rate limits and duplicate keys are process-local and reset on restart. Allow 15 seconds between sends and at most six Meta calls per minute. Run `node --conditions=react-server scripts/check-meta.mjs` for offline tests.

The individual hello_world test needs no database change. [Emergency booking alerts](emergency.md) use the shared outbox, contact migration, [text migration](../supabase/20261228_emergency_text.sql) and a separate emergency test switch. Their history persists in Supabase. Other automatic notifications remain disabled. The signed Supabase hook contract in `src/lib/whatsappAuth.ts` is disconnected and disabled.

### Emergency booking text

WhatsApp Settings administrators can change the shared wording, preview it with a synthetic example, and save or restore the default. Only `{booking_reference}`, `{date}`, `{time}` and `{status}` are supported. Use neutral wording without patient information or credentials. The server formats the saved booking timestamp in Asia/Kolkata. Only new synthetic bookings awaiting acknowledgement qualify, including retries. Individual tests and Communication simulations still use hello_world.

Meta evaluates the [24-hour messaging window](https://business.whatsapp.com/policy). A closed window reported by the send API or signed webhook is recorded as WINDOW_CLOSED. Without a public webhook, a later delivery failure may remain unobserved. Check the test handset. No template fallback is sent automatically.

## Set up the manual demo

1. Follow [the request setup](patient-requests.md) on an authorized isolated Supabase project. Use synthetic patients. Apply [20261221_whatsapp.sql](../supabase/20261221_whatsapp.sql) **after** the request migration and before enabling the new forms. The migration adds a private history table. Its nullable channel timestamps are unused. Manual messaging uses recorded request contact consent, including on existing records. No migration or seed ran on a remote project during development.
2. Use the existing staff login and server-side Supabase settings. Leave WHATSAPP_PROVIDER unset or set it to click-to-chat. Restart after environment changes. No Meta account, token or paid provider is needed. Clipboard access requires HTTPS or localhost.
3. Submit a synthetic booking or report request with the required contact checkbox checked. Use only a controlled test number for an actual chat. The browser tests intercept the link locally. Never send to invented numbers, which could belong to someone.
4. A staff user needs bookings.update plus bookings.view or bookings.assigned, or labs.update plus labs.view or labs.assigned. Assigned visibility follows current request assignment. Open Patient Bookings or Lab Report Requests, choose Review, then Send WhatsApp. Without recorded consent the queue shows an explanation. Verify the number before proceeding.
5. For bookings, staff with bookings.confirm can set an exact date and time in IST using Confirm appointment for pending or contacted requests. For confirmed or rescheduled visits, change the date or time and choose Reschedule appointment. Save any other edits in Review before starting this workflow. Saving the appointment updates the booking immediately, preserves the original preference and reloads the matching message. Cancelling a message does not undo a schedule change. Select an eligible template, English or Hindi, optional patient name and an optional listed closing. Wording edits are limited to safe phrases to avoid medical text in links. Save draft to enable Copy Message and Open WhatsApp. The link discloses the recipient and encoded text to WhatsApp and may remain in browser history. Use a managed browser. No automatic send occurs.
6. Return to the preview to confirm manual sending or cancel. Opening records an attempted browser handoff only. Confirmation is a staff attestation. Cancellation cannot recall a message. Closing the dialog leaves its last saved state. The history screen can start a fresh draft using current request values. It does not reconstruct old message text.
7. Open /admin?tab=communication for provider status, rules, template names and latest 100 records per permitted queue. The request reference identifies the recipient through the linked record. No message body, full number or OTP is stored in history. Review consent wording, retention, opt-out procedures and authorized staff roles before production. Withdrawn consent must be cleared in the source record by an authorized operator.

## Opening a manual chat

After Save draft, choose **Open WhatsApp**. The preview stays open in the portal. On a fine-pointer desktop with at least 900 CSS pixels of page width and sufficient screen space, this requests a resizable, scrollable WhatsApp Web window up to 760 × 820 pixels. The browser controls placement and may use a tab. Sign in to WhatsApp if prompted. Check the recipient and text in WhatsApp before manually pressing Send.

On smaller or touch-first devices the same button requests a normal browsing context using wa.me. **Open in New Tab** always requests this fallback. WhatsApp and device settings determine whether an app or website opens. If nothing appears, check popup permissions, use the fallback or choose **Copy Message**. Clipboard access can require browser permission. The portal never retries automatically.

Every launch reserves a blank window on the staff click and clears its opener before navigation. A fresh server preview checks access, consent, provider, phone, template and revision. The generated message must still match exactly. A failed check closes the blank window. Reopen the preview to review changed details. Copy also checks the current preview. The existing Indian mobile validator preserves country code +91. Other calling codes are outside the current request contract.

**Open WhatsApp Again** reuses the current draft and rechecks it. History records one launch attempt per draft as `opened`. That state cannot establish whether WhatsApp loaded. A missing browser handle triggers guidance and leaves the current state intact. **Not Yet** dismisses the question without changing history. Use **Review send status** to return to it. Only **Confirm Message Sent** records `manually_sent`. A copied message, closed popup or focus change cannot confirm a send.

The manual launcher is separate from the disabled Meta transport. A future Cloud integration needs approved templates, server credentials, provider IDs and verified status webhooks. Keep provider delivery events separate from staff attestations.

## API and rules

POST /api/admin/requests uses the same origin and session checks as the request queues. Send JSON with queue set to bookings or labs. All message operations require queue read and update rights. The server derives the recipient and initiating staff identity.

- messagePreview takes id and returns a limited projection, revision, language, provider and eligible template IDs. Pending or contacted requests allow acknowledgement. Confirmation, rescheduling and reminders require a confirmed schedule. A cancelled booking allows cancellation. Lab availability requires ready. Verification follow-ups are generic. Report ownership and delivery remain separate staff actions.
- messageDraft takes id, revision, language, template and provider. The server rejects stale records and invalid templates. In manual mode the result is a draft. Mock processing records simulated. Meta mode is disabled even with credentials.
- messageStatus takes id, messageId and status. Only the initiating staff member can change a visible draft to opened, opened to manually_sent, or either ongoing state to cancelled. Manual delivery and read claims are rejected. No request status change dispatches a message.
- messageHistory uses the parent request join for queue and assignment scope. The database grants the service role select, insert and update of status and updated_at. Direct anonymous and authenticated access is revoked.

## Development testing

WHATSAPP_PROVIDER=mock enables simulated processing only outside production. With ENABLE_LOCAL_OTP_DEMO=true run npm run dev on loopback and open /dev/otp on localhost or 127.0.0.1. Use synthetic data. The browser displays a generated test code, waits 30 seconds before resend and verifies only in component state. No network OTP, session, access grant or persistent code exists. Production returns 404. Keep the flag off on hosted installations.

Run npm run typecheck, npm run lint, npm run build and node scripts/check-communication.mjs with Node 24. Use the optional tooling in [request verification](patient-requests.md) for node scripts/check-request-schema.cjs and node scripts/check-portals.mjs with FH_BROWSER and FH_SEO=1. Use the same FH_BROWSER and playwright-core for node scripts/check-otp-demo.mjs with the local dev server stopped.

On 22 December 2026 the isolated Edge run intercepted WhatsApp navigation at the browser context. Desktop routing passed at 1024 and 1440 pixels. Click-to-chat passed at 320, 390 and 768 pixels and on explicit new-tab selection. The suite checked the recipient, exact Hindi preview, opener isolation, preserved dialog, repeated attempts, Not Yet, cancellation and explicit manual confirmation in history. Clipboard and missing-window behavior were simulated. Unit checks covered English and Hindi encoding, popup features, phone validation and failed authorization. Physical window placement, app handoff, WhatsApp login, live delivery and Meta remain unverified.

On 21 December 2026 the isolated suite passed HTTP permissions, consent, assigned history, template eligibility, revision and status checks, browser previews for both queues, intercepted link generation, cancellation, manual confirmation, dashboard history, a production OTP 404, five public viewports and 15 SEO entries. Disposable PostgreSQL passed repeat migration, role grants and manual delivery rejection. Dev OTP and provider unit checks passed. Real device handoff, real delivery, live Supabase and Meta were not tested.

## Future production integration

The Cloud adapter is a disabled boundary. Environment variables alone cannot activate sending. Review [Meta WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) and the [Supabase Send SMS Hook](https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook) before implementation.

1. Obtain hospital approval, a verified sender, business account, official contacts, privacy terms, HTTPS endpoints and approved authentication and utility templates. Store META_ACCESS_TOKEN, META_PHONE_NUMBER_ID, META_WABA_ID, META_API_VERSION, META_WEBHOOK_VERIFY_TOKEN, META_APP_SECRET and SUPABASE_SEND_SMS_HOOK_SECRET in a server secret store. Never prefix these with NEXT_PUBLIC_.
2. Map the keys in communication.ts plus authentication to approved names in META_TEMPLATES_JSON. Map en and hi to approved language codes in META_LANGUAGES_JSON. Both values are JSON objects. approvedTemplate validates the selected mapping. Bind parameters in the approved order using only the permitted projection.
3. Implement CloudTransport in communicationProviders.ts with an authenticated server transport and durable outbox. Schedule opted-in appointment and lab events and reminders with unique event keys. Re-read consent, assignment policy, status and schedule before dispatch. Discard stale reminders. Retry transient failures with bounded backoff. Add provider message IDs and a deduplicated event store in a reviewed migration.
4. Verify the webhook challenge and raw-body signatures using the app secret, validate the sender, deduplicate events and correlate provider IDs. Only verified events can advance sent, delivered, read or failed. Queue and API acceptance are separate. Keep report delivery independent.
5. Implement a signed Supabase Send SMS Auth Hook with replay checks. Use authentication templates only. Keep OTP values ephemeral and out of logs, utility queues, links and history. Supabase Auth should verify codes. Preserve staff authentication and validate abuse limits and provider failures in staging before enabling automation.

## Files

- Configuration and migration include .env.example and supabase/20261221_whatsapp.sql.
- Service code includes src/lib/communication.ts, communicationProviders.ts, communicationService.ts, requestRepository.ts and requestIntake.ts.
- Admin changes include src/components/admin/AdminWorkspace.tsx, Communication.tsx, RequestQueue.tsx and requestApi.ts.
- Patient changes include src/components/modals/RequestForm.tsx and src/app/dev/otp/{page,Demo}.tsx.
- Tests include scripts/check-communication.mjs, check-otp-demo.mjs, check-portals.mjs, check-request-schema.cjs, check-requests.mjs and portal-fixture.mjs.
- Documentation includes docs/whatsapp.md, docs/patient-requests.md and memory.md.

## Local Meta webhook

Follow the [emergency setup](emergency.md) for the outbox, both receipt migrations and temporary HTTPS tunnel. Subscribe to messages at `/api/webhooks/whatsapp`. Local authorized staff can use Communication ? WhatsApp Settings ? Refresh Status to see configuration, the latest unique event and the most recently updated emergency notification. Local configuration does not prove Meta subscription.

Signed events matching the business and sender are deduplicated by hashed message ID and event kind in the same transaction as the outbox update. Inbound processing records receipt only. It discards text, attachments and sender numbers and never replies. Only matching emergency outbox IDs advance delivery state. No manual history changes. A missing event migration causes signed event storage to return 503 for retry.
