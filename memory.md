# Fatma Hospital Project Memory

## GitHub Actions image concurrency & CI isolation fix · 30 December 2026 IST

- **Root cause:** On Linux CI (`HMS_MEDIA_STORAGE=supabase`), `scripts/check-hostinger.mjs` ran 3 concurrent `saveDoctorPortraitWebp` calls via `Promise.all(...)`. `src/lib/doctorImageStorage.ts` entered the Supabase shared-media branch, calling `optimizeMedia` in `src/lib/sharedMedia.ts`, which intentionally caps simultaneous Sharp operations at `2` (`processing >= 2` throws `Error: Invalid size or image processor busy.`). The fixture images (`240×320` PNG/JPEG) were valid and well under the 5 MiB / 24 MP / 8192 px limits. Additionally, even after making the calls sequential, `HMS_MEDIA_STORAGE=supabase` in the CI job caused `scripts/check-hostinger.mjs` to fail on `uploadVerified()` (`Private media storage unavailable.`) instead of testing the local Hostinger filesystem portrait store (`test-<uuid>.webp`, `240×320`, `DOCTOR_IMAGES_DIR` safeguards).
- **Fixes (zero production code or resource-limit changes):**
  - `scripts/check-hostinger.mjs`: kept the 3 portrait saves sequential and explicitly set `HMS_MEDIA_STORAGE: ""` inside the fixture environment so the local Hostinger filesystem portrait path is always tested deterministically even when CI sets `HMS_MEDIA_STORAGE=supabase`.
  - `scripts/check-shared-media.mjs`: added deterministic tests covering sequential processing (`png`, `jpeg`, portrait/non-portrait WebP), 2 concurrent `optimizeMedia` calls within the limit, rejection of a 3rd simultaneous call (`Invalid size or image processor busy.`), counter recovery after both success and 2 concurrent in-flight validation failures (`finally { processing--; }`), invalid input rejections (empty buffer, >5 MiB, MIME mismatch, truncated bytes, `8193×1` px), and 2 concurrent `saveDoctorPortraitWebp` calls producing unique `shared-dr-fixture-<uuid>.webp` keys in Supabase mode.
  - `.github/workflows/ci.yml`: added `id: install` on `Install locked dependencies` and `if: ${{ !cancelled() && steps.install.outcome == 'success' }}` to each independent verification step so a failure in one fixture does not hide other independent failures, while the overall CI job still fails if any required check fails.
- **Verification (macOS arm64, exact CI env vars with `HMS_MEDIA_STORAGE=supabase`):**
  - Under Node `v26.12.1`: `npm run lint`, `npm run typecheck`, `ruby -ryaml` workflow YAML check, `NODE_ENV=production npm run build` (17/17 static pages), `node --conditions=react-server scripts/check-hostinger.mjs`, `node --conditions=react-server scripts/check-shared-media.mjs`, `node --conditions=react-server scripts/check-portrait-release.mjs`, and `FH_SEO=1 FH_EMERGENCY=1 node scripts/check-portals.mjs` all passed.
  - **Clean committed snapshot under Node `v24.24.0` (npm `11.21.3`, `git archive HEAD` exported to scratch):** `npm ci --include=dev --include=optional` (`498` packages, `0` vulnerabilities) and all 7 independent CI checks passed (`OVERALL EXIT: 0`): ESLint, TypeScript, Production build (`17/17`), Hostinger offline fixture, Shared media offline regression, Portrait release offline regression, and Portal/CMS fixture suite (all 12 sub-checks including emergency PGlite migration/RLS, footfall XLSX/PDF, requests, announcements, partner consent, 19-entry SEO, appointment/enquiry HTTP, feedback, IVF, CMS/doctors).
  - **OS limitation:** Docker is unavailable on this macOS arm64 host, so Linux `ubuntu-latest` execution remains to be confirmed by GitHub Actions after pushing to `fix/ci-module-resolution`.
- Production `src/lib/sharedMedia.ts`, `src/lib/doctorImageStorage.ts`, concurrency limits, memory/CPU limits, Supabase, Hostinger, Netlify, and production data were untouched.

## GitHub Actions module-resolution correction · 30 December 2026 IST

- GitHub Actions Linux Node 24.24.0 failed the Hostinger fixture at `scripts/check-hostinger.mjs:41` when `src/lib/doctorImageStorage.ts` imported `./sharedMedia` without an extension. The failure was in custom `registerHooks` test resolution, not in Next.js application bundling.
- Added a test-only `scripts/resolve-test-module.mjs` resolver for aliased `@/*` imports and extensionless relative imports from TypeScript fixture modules. It is used by the Hostinger, shared-media and portrait-release runner hooks. Application import syntax and `package.json` package type are unchanged.
- macOS verification passed at bundled Node `v24.24.0` and Node `v26.12.1`: Hostinger portrait/export fixtures passed, including synthetic XLSX/PDF generation. Linux Docker was unavailable on this macOS host, so Linux runner behavior remains to be confirmed by GitHub Actions. The exact Linux runner command remains `npm ci --include=dev --include=optional`, then the existing server-only offline fixture commands.

## Approved local media and CI release integration · 30 December 2026 IST

- Preserved the approved Supabase team publication and shared-media implementation from release commit `c51eb89`. This integration must retain the remote patient registry and emergency implementation while the media/CMS code is validated together.
- The approved nine-profile publication remains unchanged. Retain existing revisions and public Storage objects; do not rerun team initialization, migration, publication or bucket setup.
- The `.github/workflows/ci.yml` preparation must run only on isolated fixtures or dummy configuration. It must use tracked PGlite fixtures/dependencies and never production credentials or patient data.
- Hostinger deployment remains manually approved. Production configuration and DNS are unchanged.

## Patient registry and duplicate-safe intake · 29 December 2026

- Added server-only patient matching and Indian phone normalization; linked appointment, lab, enquiry and emergency submissions to `public.patients` with idempotency and duplicate metadata. Retry requests return their original reference, active same-doctor/date bookings receive the calm 409 response, and urgent emergency repeats are retained and flagged. Admin queues now have patient-view filters, repeat/duplicate badges and permission-scoped history with UHID.
- **Verification passed:** `npm run typecheck`, `npm run lint`, `npm run build`, and the isolated portal regression suite with `FH_EMERGENCY=1`. A PGlite legacy-schema regression applied the corrected migration twice, retained the three supplied patient FKs, added the `emergency_requests` FK, checked the legacy patient indexes, and verified two names may share one normalized phone. Dependency manifests were unchanged.
- **Corrected migration not applied to live Supabase.** The prior production attempt rolled back as reported. Re-run `supabase/20261231_patient_registry.sql` after confirming its index-definition guards match the live indexes; no live records, submissions, CMS content or approvals were changed.
- `emergency_submit_form_test` is retained only for the localhost developer-test path (`localReview` plus `WHATSAPP_EMERGENCY_TEST_AUTO_SEND`). Production sends use `emergency_submit_alert`. Remove the test RPC and its gated application branch before production release if that developer path is retired.
- `npm run check:dev` and fresh local/team browser checks were not run; no development server was started. Admin UI visual behavior and team preview remain unverified.

## Hostinger deployment preparation · 30 December 2026 IST

- Release checkout has 46 modified tracked files and 18 untracked implementation/test/SQL files. Preserved existing work; no commit, push, deployment, DNS change or remote write was made. `.env`, `.env.*`, `.hms/`, build directories, SQLite files, ZIPs and verification artifacts remain ignored or excluded.
- Latest source includes Supabase shared media in `src/lib/sharedMedia.ts`, private/public media APIs, doctor and team upload paths, CMS cache policy and the Supabase public-image host in `next.config.mjs`. `HMS_MEDIA_STORAGE=supabase` is now included in `.env.example`, the Hostinger staging environment template and `scripts/hostinger-preflight.mjs`.
- Validation passed: `npm run lint`, `npm run typecheck`, `npm run build` (17 routes/pages, including `/api/admin/media`), and `node --conditions=react-server scripts/check-hostinger.mjs`. Bare direct Node runs of `check-shared-media.mjs` and `check-portrait-release.mjs` encountered the existing `server-only` guard; the repository's controlled media regressions remain the authoritative local evidence. Final direct script rerun is pending the existing runner/hook setup.
- Required production release environment retains the Supabase URL, publishable key, service-role key, DB URL/CA, `HMS_DATABASE=supabase`, `HMS_MEDIA_STORAGE=supabase`, canonical HTTPS `SITE_URL`, `DOCTOR_IMAGES_DIR`, and messaging settings. Store server secrets only in Hostinger's secret store.

## Lightweight GitHub CI preparation · 30 December 2026 IST

- `.github/workflows/ci.yml` is prepared for Node 24, npm cache, `npm ci`, lint,
  TypeScript, production build and isolated Hostinger/CMS/media/portal fixtures.
  It uses placeholders only, permits read-only contents, cancels superseded runs
  and has a 20-minute job timeout. It does not use production credentials or run
  remote SQL.
- **GitHub Actions failure corrected:** run #2 failed with `sh: 1: eslint: not found`
  after the merged workflow applied `NODE_ENV=production` to the entire job,
  causing npm to omit development dependencies during `npm ci`. The workflow now
  installs with `npm ci --include=dev --include=optional`, keeps `NODE_ENV`
  job-wide unset, and sets `NODE_ENV=production` only for the production build.
  ESLint, TypeScript and PGlite are therefore installed from the tracked lockfile.
- CI verification passed locally: lint, TypeScript, dummy production build,
  Hostinger fixture, shared-media fixture, portrait-release fixture and the
  PGlite portal/CMS suite. The workflow YAML parses successfully.
- Repository branch strategy: feature → `development` → owner-approved `main`.
  Keep direct production writes and auto-deploy disabled until branch protection
  or rulesets are confirmed by an authenticated repository owner.
- The public repository API did not expose branch protection without admin
  authentication. Enforce the owner review and CI check in GitHub settings; if
  unavailable on the account plan, use manual reviewed Hostinger releases.

## Management pair published and verified · 30 December 2026 IST

This entry supersedes earlier holds for these two profiles. Management draft 19 matches live 16 except for the two private portrait references. Both anonymous draft requests returned 404 with private, no-store. The signed-in Team action requires the reviewed revision, private WebP checks and publication permission. Use the existing private files without re-encoding. Never repeat a submission until checking the live revision and Storage inventory.

| Order | Permanent ID | Approved profile | WebP SHA-256 |
| --- | --- | --- | --- |
| 7 | md-anwarul | Md. Anwarul — Billing Executive | c6703d9e291ffe2090e12f58c32782fe82734a007221f82214a887c80d60775c |
| 8 | priti-mehta | Priti Mehta — OPD Assistant | 3090adac62925c3944be7f2993895d9f57cb3a651535d9c8d0239a2013d7a185 |

**Live** The signed-in reviewer confirmed both private previews matched and submitted once. Supabase management revision 20 publishes eight profiles. Clinical support remains at 17 with Md. Talha Salim. Drafts 18 and 19 remain private. The prior seven public portraits match their prepared hashes. Doctor fingerprint unchanged with 23 active, 12 bookable and 13 working images. The one-time release is closed by the revision guard.

**Storage** Both new 800×800 WebPs match the private checksums above. The public bucket fatma-public-media uses portraits/{permanent-id}/{SHA-256}.webp. Anwarul adds 39,276 bytes and Priti adds 60,488 bytes, totaling 99,764 new bytes. Nine public and nine retained private portraits each total 383,638 bytes per bucket, or 767,276 combined. All nine private application URLs returned anonymous 404 with private, no-store. Public GETs returned public, max-age=86400. Local 384px quality 75 variants showed two misses and seven hits on first pass, then nine hits.

**Checks** Anonymous localhost /about/leadership showed all nine lazy images. Fresh Chrome at 1440, 820 and 390px showed four, two and one management columns respectively with uniform 276×384px cards, 20px gaps and no overflow. TypeScript, ESLint, isolated production build, portal, media, stale release, reconciliation and check:dev passed. Restricted team preview and hosted rendering/cache remain unverified.

**Rollback** With authorization, compare the current roster against revision 16. Restore just these two entries from 16 through a new reviewed CMS revision, preserving intervening edits and retaining drafts 18 and 19. Verify anonymous visibility again. Unpublishing leaves public object URLs and cached copies accessible. Handle withdrawal separately with reference review and cache expiry. No deployment or DNS changes.

## Historical · Seven approved portraits published and verified · 30 December 2026 IST

- **Authoritative state.** Supabase project whzibkbpqdzjtxnykpeq has live management revision 16 and clinicalStaff revision 17. Exactly Mr. Abhinaba Chanda, Mr. Ajay Prasad Rai, Gopal Kumar Mishra, Raman Kumar Jha, Umesh Kumar, Shobha Topno and Md. Talha Salim are visible. IDs, names, roles, qualifications and display order match the saved baselines. Talha has no department or designation. All 11 prior revisions matched their pre-migration aggregate fingerprint. Do not rerun migrations, bucket setup or release actions.
- **Workflow.** The signed-in staff Team workflow was extended under approval with scoped preparation, existing role checks plus cms.publish, validation, audit and revision guards. The owner confirmed the pilot private preview and publication action. Draft 12 denied anonymous access and pilot 13 was verified live before the remaining stage. The owner confirmed six matching private previews. Read-back then found drafts 14 and 15 and signed-in workflow audit records for live revisions 16 and 17. No additional publish action was issued. The actor for the final publish was not independently established.
- **Important boundary.** Anwarul and Priti remain unchanged in live revision 16 relative to 10. Separate later management drafts 18 and 19 changed their private photo references only. Neither profile was approved or published. Left both drafts intact. Do not use the latest revision as a substitute for the live revision. No doctor edits. Full doctor fingerprint matched, with 23 active, 12 bookable and all 13 existing portrait references working.
- **Media.** Seven 800×800 WebPs served anonymously from fatma-public-media/portraits/{profile-id}/{SHA-256}.webp match the prepared bytes. The management originals matched the CSV. Talha was absent from the CSV and was reconciled by stable ID, local filename mapping, reproducible Sharp conversion and owner review. See hostinger-deployment-steps.md for links, sizes, checksums and rollback. Public payload 283,874 bytes plus the same private historical versions equals 567,748 release bytes. The two additional drafts bring combined private and public inventory to 667,512 bytes. Original files and historical records retained.
- **Checks.** All seven public GETs returned public max-age 86400. Next 384px quality 75 variants showed seven cold misses then seven warm hits, consistent with seven then zero origin reads. Development optimizer revalidates with max-age 0. All nine private application URLs returned 404 private, no-store anonymously. Fresh anonymous Chrome at 1440 and 390 pixels decoded all seven lazy images with no overflow. TypeScript, lint, production build with dummy settings (17/17), check:dev, Hostinger offline fixture, media and release fixtures, team reconciliation, portal permissions, CMS, SEO and emergency regression checks passed. No hosted cache, external team preview or provider billing verification. No deployment, commit, push or DNS change.

## Sprint-logo cleanup verified complete · 29 December 2026

- After the signed-in admin action, both exact fatma-private-media/gallery keys (8e1b469c… and 93c7c749…) returned 404 from Storage. The private bucket went from exactly two test objects to zero. Both application URLs returned 404. Both hms.media rows are gone, with one Retire media audit entry for each distinct key. No other library entries existed before or after cleanup.
- Before removal, each sprint-logo.jpg upload matched its object UUID, pointer, 28,192-byte WebP and SHA-256 digest. Both had zero references in all retained CMS revisions, doctors, blogs, announcements and events. Afterward the full doctor fingerprint matched with 23 active doctors. All 11 revision fingerprints collectively matched, including separate exact matches for the eight management profiles in revision 10 and the clinical support profile in revision 11. Both sections remain unpublished.
- Removed the temporary /admin/retire-pilot page, its stale generated development type and the one-time physical deletion branch. Normal admin retirement retains Storage objects. Source and development route manifests no longer list the pilot. Shared media regression fixtures, ESLint, TypeScript, git diff --check and npm run check:dev passed. No new upload, publication, patient write or deployment during verification. This supersedes the cleanup hold below.

## Connected pilot passed · Doctor and team portrait integration · 29 December 2026

- **Connected status supersedes Phase 3 holds below.** Owner confirmed both buckets, exclusive super_admin assignment of cms.media, local HMS_MEDIA_STORAGE=supabase, sprint-logo.jpg upload, 27.53 KiB private gallery WebP, authenticated preview and Incognito 404. Read-only checks confirmed the local flag and super_admin permissions for media, doctor management and user management. Do not repeat bucket creation, permission migration or team initialization.
- **Cleanup held.** Storage and hms.media contained two matching sprint-logo.jpg uploads, 8e1b469c… and 93c7c749…, each 28,192 bytes with identical recorded hashes. Zero references in retained revisions, doctors, blogs, announcements or events. Fresh anonymous requests to both local application URLs returned 404 with private, no-store. No library entry or object was removed. Owner approval and a fresh reference check are required before cleanup. See hostinger-deployment-steps.md for authorized retirement and separate physical deletion.
- **Profiles unchanged.** Read-only metadata confirmed 23 active doctors, 12 bookable. All 13 non-null doctor image URLs matched lazy-loaded local directory images. Management revision 10 contains eight members and clinicalStaff revision 11 contains one. Both have null live times. All nine profiles are unapproved and unpublished without attached photos. Seven matching original and prepared 800×800 WebP pairs were verified offline. No real portrait has approval. No connected upload, publication, revision write, patient change, deployment or DNS change.
- **Local integration.** Doctor and Team controls select saved versions by stable profile ID, preview, replace and detach. The private staff team editor saves an audited draft against the current revision, rejects stale edits and leaves public content unchanged. Active doctor saves can immediately affect public pages. New unused library retirement controls preserve Storage objects. No staff-entered profile IDs or copied URLs for portrait selection.
- **Verification.** TypeScript, ESLint, 17/17 production build with dummy connection settings, Hostinger tests, isolated shared media and team reconciliation fixtures, full portal regression with emergency and SEO, fresh Chrome localhost homepage and npm run check:dev passed. Synthetic tests exercised private preview, cross-profile rejection, versioning, cache gates, withdrawal, draft removal and retained revision refusal. Chrome fixture measured seven then zero upstream reads across two sessions. Connected authenticated editor writes, real portrait pilot, external team preview and hosted parity remain unverified. Keep the seven originals private until approval.

## Phase 3 · Storage security and private portrait pilot · 29 December 2026

- Read-only HTTPS GET verified both manually created buckets in whzibkbpqdzjtxnykpeq. fatma-public-media is public and fatma-private-media is private. Both allow WebP, JPEG and PNG up to 5,242,880 bytes. These results supersede the earlier missing-bucket inventory. Corrected the private bucket name and added a pre-upload privacy check. No bucket recreation or public write.
- Owner reports zero Storage policies and disabled versioning. The Data API returned PGRST205 for pg_policies. No remote SQL executed. Owner verification queries and activation instructions are in hostinger-deployment-steps.md. No additional Storage policies recommended for authorized server-only writes. GET confirmed the system super_admin role and missing cms.media. Prepared supabase/20261229_cms_media_permission.sql for that role alone, pending membership review and approval. No changes to .env, live roles, CMS records, doctors, patients or publications.
- Local PGlite passed migration, idempotence, missing-role and unexpected-assignment cases. The isolated pilot passed for one synthetic profile and replacement, private WebP previews, role and origin denial, password-change restrictions, rejection of a public target bucket, audit, cache reuse and withdrawal. TypeScript, ESLint, Hostinger fixture, npm run check:dev and the full isolated portal suite with SEO and emergency coverage passed. No team preview, hosted upload, actual policy catalog verification or deployment. Keep shared writes disabled pending approval.

## Shared media preparation and approval hold · 29 December 2026

- **Read-only inventory supersedes earlier initialization notes.** The connected project has 23 distinct active doctors, 12 bookable, 13 non-null portraits (nine static, four API, all present locally), management revision 10 with eight entries and clinicalStaff revision 11 with one. Both drafts have null live timestamps. No initialization, publication, remote writes, access changes, messaging, commit, push or deployment. No rows found for the two target buckets, their objects, storage.objects policies, hms.media or the public.permissions code cms.media. Do not initialize teams again. Verify ignored doctor assets on a release filesystem.
- **Private preparation.** Moved seven Git-ignored WebPs from public/images/management and public/images/clinical-staff to ignored .hms/media-preparation as original-* and prepared ID-named 800×800 versions. Ajay's original has the -no-logo suffix. Original total 430,822 bytes, prepared 283,874 bytes, mean 40,553 bytes. Anwarul, Priti, the static site assets and doctor files were left intact. No new approval inferred. Review all identities and visual quality before transfer.
- **Implementation.** HMS_MEDIA_STORAGE=supabase opts new writes into verified versioned private Storage. It remains unset here. PostgreSQL controls exposure, including dates, team flags and active doctors. Private previews bypass the shared image cache. New public API images have a 24-hour browser TTL and a gated per-worker 32 MiB LRU. Next 15.5.29 restricts local optimization to static assets with a 128 MiB disk budget. Existing approved remote portrait prefix retained. Library retirement checks revisions and active content. Physical deletion and optional permanent public-bucket publication require separate manual review. See hostinger-deployment-steps.md for permissions, RLS, variable names, migration, rollback, quota models and limits.
- **Verification on Node 26.12.1.** TypeScript, ESLint, git diff --check, production build with dummy settings (17/17), Hostinger synthetic portrait and export checks, isolated shared-media and browser fixtures, npm run check:dev and fresh Chrome homepage passed. Local gallery returned 200, two sampled pending public paths and a missing media ID returned 404, and Next rejected API optimization with 400. Read-only synthetic-ID SQL checks succeeded. Two fresh synthetic Chrome sessions transferred 10,654 bytes each across seven requests per visitor, with seven then zero Storage fixture reads. Dynamic cache disk writes were zero. Existing .next-dev/cache/images was about 15 MiB. These are not hosted metrics.
- **Regression note.** FH_SEO=1 FH_EMERGENCY=1 node scripts/check-portals.mjs passed initially and on the final standalone clean fixture run, including 19 sitemap entries, CMS and patient isolation, requests, appointments, enquiry, events and staff permission coverage. One intermediate concurrent-build run returned 401 instead of 409 on bookings messageStatus. Cause unresolved. No assertion or authentication changes made to suppress it.
- **Pending.** Obtain owner approval before creating private Storage, provisioning cms.media for staff, migrating objects or changing publication. Verify live RLS, authorized staff uploads, retained versions, CDN behavior, paid-feature independence, Node 24 on Hostinger, cache survival, mobile layouts, restricted team preview, real browser traffic, actual usage and rollback on approved staging. No public tunnel started. Legacy static files remain directly accessible independently of CMS flags. Patient storage remains separate.

## Cross-environment leadership and content synchronization audit · 29 December 2026

- **Root cause.** Public team rendering was machine-dependent: `teamDefaults.ts` derived `published` and portrait paths from `localPortrait()`, and `canDisplay()` admitted exact local defaults even when CMS `approved`/`published` was false. `scripts/dev.mjs` sets `FATMA_LOCAL_REVIEW=1`, `HMS_DATABASE=supabase`; direct teammates or production builds can have different local files or omit the flag. Anwarul and Priti appeared locally because their WebP files are tracked and the CMS/local fixture could satisfy the exact-default exception; the six ignored management portraits and Talha portrait did not exist consistently. Live Supabase read-only inspection found active Tanweer and Nikhat doctor records, but no live `management` or `clinicalStaff` CMS revisions. Workspace SQLite had no team revisions. The live public announcements also had local-review-only FERTIVISION fallback behavior, while the Supabase project had no live award announcement or event. These were the exact environment-dependent public branches.
- **Fix in progress.** Removed local portrait availability and exact-local-default approval bypass from public team rendering. Team profiles now render only when both CMS `approved` and CMS `published` are true; missing portraits do not hide approved text profiles. Removed local portrait overrides from the doctor catalog and removed public local-review fallback injection for awards and IVF. Supabase-publications and public doctor tables remain authoritative. No public route now depends on staff login or SQLite.
- **Media state.** Eleven expected profiles need shared assets: Tanweer, Nikhat, eight management names and Talha. Tanweer/Nikhat PNGs are tracked; Tanweer/Nikhat WebPs are ignored. Tracked: Anwarul and Priti WebPs. Ignored/untracked for release: Abhinaba, Ajay, Gopal, Raman, Umesh, Shobha and Talha WebPs. FERTIVISION 10-image set is tracked. No facial identity was changed. Missing image references will not remove approved CMS profiles after the code change.
- **CMS state and approval gate.** Read-only SQL found no live `management`, `clinicalStaff`, or award/announcement records to reconcile. `supabase/20261229_team_content_reconciliation.sql` is prepared but not executed. It is append-only, idempotent, creates draft revisions only, preserves existing record fields, and refuses execution without `fh.team_content_reconciliation_approved=true`. It must not be run until hospital identity, names, designations, portraits, active status, display order and publication/approval dates are explicitly authorized. No remote database write or publication was performed.
- **Verification.** `node --check next.config.mjs`, `npm run typecheck`, `npm run lint`, `git diff --check`, `npm run build`, and `npm run check:dev` passed. The build generated all 16 static pages and compiled `/about/leadership`, `/announcements`, and all public routes successfully. `npm run check:dev` passed the consolidated local review. `FH_SEO=1 FH_EMERGENCY=1 node scripts/check-portals.mjs` reached the emergency fixture but stopped with `MODULE_NOT_FOUND` for optional `@electric-sql/pglite`; no dependency or unrelated code was changed. Live public website verification could not be completed against the configured `fatmahospitalpurnea.com` hostname because its current HTTP response is not the Next.js site; it returned a WordPress page or 404 for Next routes. This is a DNS/hosting/deployment blocker, not evidence of the application build.

## Final shared-content synchronization preparation · 29 December 2026

- **Reconciliation review.** `supabase/20261229_team_content_reconciliation.sql` is transactionally guarded and append-only for missing stable IDs. It rejects duplicate IDs in an existing latest revision, preserves every existing profile object, adds only missing prepared records with `approved=false` and `published=false`, inserts no `live` timestamp, and does not change existing records or history. Execution is blocked unless `fh.team_content_reconciliation_approved=true` is set for the transaction. Roll back the transaction for an unsuccessful review. After approval, review each inserted draft and publish only through the existing CMS publish action. The exact execution pattern is:
  - `BEGIN; SET LOCAL fh.team_content_reconciliation_approved='true'; \i supabase/20261229_team_content_reconciliation.sql`
  - Review `SELECT id,section,content,live FROM hms.revisions WHERE section IN ('management','clinicalStaff') ORDER BY id DESC`.
  - Confirm one row per stable profile ID and `live IS NULL` before staging.
  - `ROLLBACK;` to reject, or `COMMIT;` only to retain the draft revisions. COMMIT does not approve or publish.
- **Subsequent CMS publication procedure.** For each of `management` and `clinicalStaff`, open the CMS latest draft, verify names/IDs/designation/order/qualifications/photos, set `approved=true` and `published=true` only after explicit hospital approval, schedule or publish through the CMS. No direct SQL live update is required or prepared. Retain existing revisions. Remove or archive a conflicting historical profile only after identity/order review.
- **Media storage.** The existing doctor implementation uses a protected persistent `DOCTOR_IMAGES_DIR`, public `/api/doctor-images/<filename>` references, and an optional legacy Supabase Storage bucket through `HMS_PORTRAIT_BUCKET`. Staff/team and award media currently use static paths or `hms.media`; neither is a reliable cross-machine source when files are Git-ignored. Preferred state: one public, dedicated Supabase Storage bucket containing only approved staff portraits and award assets, plus a database reference in the CMS or public doctor record. Keep patient documents in private buckets or `hms.records`; never mix them. Upload/replacement/deletion requires `cms.media` or `doctors.manage` server authorization, 5 MiB maximum, JPEG/PNG/WebP validation, 800 px portrait normalization, MIME/size checks and no public list access.
- **Required Storage configuration, no remote change performed.** Create a public bucket only after approval, for example `fatma-public-media`, with a stable object prefix `portraits/{profile-id}/` and public read only for approved objects. Configure storage RLS to deny anonymous insert/update/delete and allow `INSERT/UPDATE/DELETE` only to the reviewed CMS admin role/server. Do not grant public bucket listing or broad authenticated write. Keep existing private buckets/policies and patient data unchanged. `HMS_PORTRAIT_BUCKET` remains an optional legacy fallback; production references should be canonical public CMS paths or the existing doctor-image API. No bucket, policy or upload was created.
- **Media manifest.** Shared candidates: Abhinaba `public/images/management/mr-abhinaba-chanda.webp` (81394 bytes, 800x800, SHA-256 `5dcc0760d02d400cb9981a19baa534882ea4394461839b37542e2aee0907e7d9`), Ajay `ajay-prasad-rai-no-logo.webp` (79784 bytes, 800x800, SHA-256 `8b46a68faa8c2c1e4f34ea50852e5953a2755b3a7dada77eaff5fab76c24f033`), Gopal `gopal-kumar-mishra.webp` (56320 bytes, 800x800, SHA-256 `28da6dafa7ddcbf9f486ba967420ef6aa07d454cece897b006f8823a3fa0ec11`), Raman `raman-kumar-jha.webp` (50848 bytes, 800x800, SHA-256 `5bbc9d64a43f199bf1d546f704a3c06d0f816121e9a98e95ed843e17b16a87c5`), Umesh `umesh-kumar.webp` (69682 bytes, 800x800, SHA-256 `f786f0619a07b587aa6380bddd839dc3277bc7d72b445502f6b686968561606c`), Shobha `shobha-topno.webp` (43446 bytes, 800x800, SHA-256 `d1129a43a8285f195d8d6dc6df03439f70f30f7bf362182221f61539b8c629bb`), and Talha `md-talha-salim.webp` (49348 bytes, 800x800, SHA-256 `50bab16da996c78cf38c8b3d3c5f0b2a9a57d652838450fe14d28007590aed42`). Anwarul (40762 bytes, 800x800, SHA-256 `4813d1bdeaf434f65641e035714eb0272bff16cfd508faa55097206ac2d05033`) and Priti (62654 bytes, 800x800, SHA-256 `78376701f4d0e3a3a09cdcc77d612f881362a44abb510082830045cabcc01c57`) are preserved. Tanweer and Nikhat remain PNGs; their public identity should use approved Supabase `doctors.portrait_url` references, not ignored local WebP variants. Do not transfer or publish until identity, dimensions, encoding and hospital approval are confirmed. Recheck all upload hashes at the final transfer.
- **Final CMS configuration awaiting approval.** Medical leadership: Tanweer Alam and Nikhat Fatma, active in `public.doctors`, display orders 0/1, existing names/qualifications/portrait URLs. Management: the eight stable IDs in `hostinger-team-drafts.json`, display order 1-8, approved=false/published=false until approved. Clinical: `md-talha-salim`, DMLT/DMRT/BEMS, display order 1, approved=false/published=false. FERTIVISION: draft slug `dr-nikhat-fatma-fertivision-2026-award`, recipient Nikhat Fatma, award name IFS-Meyer Appreciation Award, event FERTIVISION 2026, gallery/featured assets in `public/images/fertivision-2026`, approved=false/published=false. IVF: preserve the existing CMS draft/live state and education approval separately; do not alter it in team reconciliation.
- **Regression verification.** PGlite was installed as a dev-only dependency and resolved the earlier missing fixture package. `npm run typecheck`, `npm run lint`, `npm run build`, `npm run check:dev`, and `FH_SEO=1 FH_EMERGENCY=1 node scripts/check-portals.mjs` pass. The portal suite now proves text-only approved profiles, hidden unpublished profiles, private portrait denial and CMS controls. `TeamSection` provides an initials fallback for missing or failed portrait images. A clean detached worktree passed `npm ci --include=optional` and `npm run build`; it loaded ExcelJS externalization and generated all 16 static pages. No remote storage, SQL, publish, deployment or DNS action was performed.

## Controlled Supabase SQL Editor preparation · 29 December 2026

- Added `supabase/20261229_team_content_reconciliation_rehearsal.sql` as a rollback-only Dashboard script and `supabase/20261229_team_content_reconciliation_persistence.sql` as a separate explicit-persistence script. Neither executes a remote database change by itself.
- The rehearsal begins a transaction, verifies the approved project reference `whzibkbpqdzjtxnykpeq`, locks `hms.revisions`, builds an in-memory plan, reports the exact management and clinical arrays, leaves IVF/awards untouched, and ends with `ROLLBACK`.
- The persistence script requires separate session GUCs for project and persistence approval. It rejects duplicates, preserves existing profile objects and revision rows, inserts only missing profiles into a new `live=NULL` revision, is idempotent, and never touches IVF or award revision sections.
- Added approved public-media host allowlisting for `whzibkbpqdzjtxnykpeq.supabase.co/storage/v1/object/public/fatma-public-media/portraits/**` in Next image configuration and CMS/team validation. Prepared storage policy and bucket procedure in `supabase/20261229_public_portrait_storage_preparation.sql`; no bucket or policy was created.

## Corrected Supabase reconciliation SQL · 29 December 2026

- Replaced the earlier reconciliation drafts with a rollback-only rehearsal at `supabase/20261229_team_content_reconciliation_rehearsal.sql` and a separate explicit-persistence script at `supabase/20261229_team_content_reconciliation_persistence.sql`.
- The project-ref GUC is operator confirmation only; it is not claimed to prove database identity. The SQL scripts print database-role context and require independent Dashboard URL/project confirmation before execution.
- Rehearsal uses `BEGIN ISOLATION LEVEL REPEATABLE READ`, has no permanent-table lock, and requires only `SELECT` on `hms.revisions`. It ends with `ROLLBACK` and makes no permanent changes.
- Both scripts validate JSON array structure, stable profile IDs, duplicate IDs/names, duplicate display orders, malformed fields, draft/live name conflicts and historical ID conflicts. They report expected, missing, additional draft, additional live and identity-conflict values separately in the rehearsal.
- Latest CMS draft semantics use highest revision ID; public effective live semantics use `live<=now` ordered by `live DESC,id DESC`. The persistence script preserves existing objects, inserts only missing prepared profiles, and uses `live=NULL`.
- Explicit persistence approval is now a separate session GUC set by the operator; the persistence script does not set it automatically. Persistence requires SELECT/INSERT access and advisory transaction locking.
- IVF and award revisions are read-only in rehearsal and are never selected as reconciliation targets or modified by persistence.
- Isolated PGlite fixtures passed for empty sections, existing profiles, duplicate IDs/names/orders, conflicting identities, malformed JSON, idempotency, rollback and revision preservation. IVF and award rows remained unchanged. No Supabase project, bucket, policy, upload or publication action was performed.

## One-time production team initialization · 29 December 2026

- Prepared `supabase/20261229_team_sections_one_time_initialization.sql` for the confirmed empty `management` and `clinicalStaff` sections. The script uses a five-second `lock_timeout`, an explicit transaction GUC, table locking, pre/post empty checks, exact array validation and an excluded-revision snapshot.
- It inserts exactly one unpublished management revision and one unpublished clinicalStaff revision, both with `live=NULL`. IVF and `announcement:*`/`awards` revisions are snapshotted and verified unchanged before COMMIT.
- Isolated PGlite fixture verification passed for successful initialization, existing management abort, existing clinical abort, rerun abort and IVF/FERTIVISION revision preservation. No remote SQL was executed.
>>>>>>> c51eb89 (feat: integrate Supabase media storage and CMS publication)

## Hostinger plain-object Next.js config · 28 December 2026

- Replaced the phase-function TypeScript config with plain-object ESM `next.config.mjs`. Preserved all 12 private header rules, legacy JPEG headers, four redirects, ExcelJS externalization, tracing, image settings, strict mode, lucide optimization and production review-asset rejection. Development still uses `.next-dev`; production output remains Next's default `.next` for Hostinger and Netlify. The build log reports `[next.config.mjs] loaded` and the external-package list. No AWS SDK, package or lockfile changes.
- Updated the portal fixture's config copy and expanded the Hostinger smoke test to assert the plain-object shape, external package, headers, redirects and no standalone output. Documentation references now use `next.config.mjs`. The footfall display route does not import ExcelJS; workbook generation remains a server-only dynamic import.
- Validation passed: `npm run typecheck`, `npm run lint`, `node --conditions=react-server scripts/check-hostinger.mjs`, and `FH_SEO=1 node scripts/check-portals.mjs`. A clean tracked-source production build with safe fixture values passed on Node 24.24.0/npm 11.21.3; its output included the config-loaded line and compiled both report routes. The synthetic XLSX/PDF suite also passed on Node 24. The development config probe selected `.next-dev`; a disposable `public/test-only` fixture was rejected by the production guard. No Linux build was possible because Docker's daemon is unavailable. The existing localhost server was not restarted or stopped.
- Hostinger environment review used source/docs only; `.env` was not opened. Set `HMS_DATABASE=supabase` (preflight requires it); `HMS_REQUEST_MODE=supabase` is documentary only. Keep the four WhatsApp flags false, `WHATSAPP_PROVIDER=click-to-chat`, and omit sender/SMS secrets for staging. The DB CA parser accepts PEM with escaped `\\n` and keeps TLS verification on. The host still needs the required storage path and private staging-origin/project guard variables. Direct IPv6 is conditional; use the Supabase session pooler on 5432 only if Hostinger cannot reach direct PostgreSQL. A service-role credential appeared in the user-provided IDE selection; its value was not repeated, opened from disk or used. Rotate it through the project owner before staging if this conversation is not an approved secret-handling channel; no rotation was performed.
- `fh_runtime` proposal still ends in `ROLLBACK` and is NOLOGIN; no remote SQL was executed. It is separate from the server-only Supabase service-role key, which bypasses Data API RLS and remains used by the admin client. Role activation, project verification, staging isolation, Hostinger connectivity and write-capable acceptance remain owner-approved blockers. The active dev server regenerated `next-env.d.ts` to reference `.next-dev`; retained that generated file and did not stop the server.
## Approved bilingual public notices - 29 December 2026

- Hospital approval and effective date confirmed for Privacy Policy, Terms and Conditions and Data Deletion Instructions in both languages on 29 December 2026. No notice approvals outstanding. Preserved section copy, updated status and metadata, enabled indexing and verified sitemap entries. Legacy CMS overrides unchanged.
- Created netlify-public-notices/ and fatma-public-notices-netlify.zip with seven matching files. See docs/public-notices.md for regeneration and public contact snapshot details. No deployment or hosting changes. Permanent production URLs remain unverified.
- Fresh signed-out Edge checks passed for direct navigation, English and Hindi copy, switching, section anchors, policy footer links and horizontal fit at 320, 768 and 1440 px on localhost, restricted loopback, temporary HTTPS team preview (after slow loading retries) and standalone static pages including the index. Checked 17 local site destinations and four static destinations. Closed temporary preview.
- Production build, TypeScript, ESLint, portal suite, notice label scan and ZIP comparison passed. Both check:dev runs (local and with team URL) stopped at the existing leadership content assertion in scripts/check-development.mjs line 34. Later checks in that script remain unverified.

## Public bilingual website notices - 28 December 2026

- Added /privacy-policy, /terms-and-conditions and /data-deletion with shared navigation, public hospital contact settings, footer links and the existing language preference. Older legal routes keep CMS text when present. Drafts are public without login and marked noindex pending hospital approval. See docs/public-notices.md. No Hostinger release, messaging configuration, auth or schema changes.
- Lint, typecheck, production build and diff check passed. Fresh Edge passed all three routes in English and Hindi locally (320, 768, 1440 px) and through the restricted loopback preview. Both temporary Cloudflare preview hosts failed DNS lookup. Closed both review tunnels. Public HTTPS verification pending. Emergency form and isolated dispatch regression passed.
- check:dev stopped on the pre-existing leadership page content assertion. Portal request checks passed before the existing announcement save JSON error in check-announcements.mjs:32. Remaining checks unverified.

## Normal emergency form developer alerts - 28 December 2026

- User confirmed both receipt migrations, Meta verification and messages subscription complete. No webhook setup changes. Normal localhost form now requests one hello_world per new booking through the existing developer emergency flag and verified, enabled, consenting contact. Custom text remains restricted to admin dummy bookings. Production messaging remains off.
- Apply only supabase/20261231_emergency_form_test.sql for the new intake and claim functions. No SQL admin connection available. Read-only contact eligibility passed. Meta sender lookup returned HTTP 401 code 190. Refresh the developer access token before live testing. No actual emergency created or WhatsApp sent. Live delivery pending.
- Fresh Edge exercised the local form with submissions intercepted into isolated PGlite and mock Meta. Template-only payload, duplicate prevention, signed delivery update, consent, retry, revocation and admin text checks passed. Typecheck and lint passed. check:dev stopped at leadership content. Portal request checks passed then announcement save JSON parsing failed at check-announcements.mjs:32. Team preview simulation tested in fixture only. No CMS changes.

## Local WhatsApp webhook and admin settings - 28 December 2026

- Both server secrets, sender IDs, token and version present. Test mode on, general auto-send off. Existing development server uses Supabase. Added atomic event deduplication and emergency outbox updates, inbound receipt metadata only, local authorized settings and npm run webhook:tunnel. Apply 20261229_whatsapp_receipts.sql then 20261230_whatsapp_events.sql. Supabase zero-row check found the new table missing (PGRST205). No direct SQL connection configured. No remote writes, live messages, production approval, OTP or deployment changes.
- Passed typecheck, lint, production build, isolated emergency dispatch and PGlite signed callbacks including duplicate inbound and all four statuses. Local proxy challenge, invalid requests, signed empty batch and modified body passed. Existing Cloudflare callback rejected unauthenticated GET and returned 404 for admin, patient and portal. Fresh Edge loaded local admin and rendered settings with mocks. Authenticated live UI, Meta subscription, live delivery and team preview unverified. Team preview excludes admin.
- check:dev failed leadership page content assertion. Portal request checks passed then announcement save failed JSON parsing in check-announcements.mjs:32. Remaining checks unverified. CMS visibility and approvals unchanged.

## WhatsApp callback testing ? 28 December 2026

- Added /api/webhooks/whatsapp alongside /api/whatsapp/webhook and a loopback-only proxy on 3001. See docs/emergency.md. Existing dev script uses Supabase. No live database changes, tunnel, outbound messages or approval changes. META_APP_SECRET missing locally. Receipt migration 20261229_whatsapp_receipts.sql pending on Supabase. Live Meta and production approval remain pending.
- Typecheck, targeted ESLint, local challenge through proxy, route rejection and isolated PGlite emergency alerts including signed sent/delivered/read/failed passed. check:dev stopped at missing homepage IVF marker (publication gated). Portal request checks passed, suite later failed on JSON parsing (No number after minus sign at position 1). Remaining regressions unverified. No UI changes or team preview tests.


## Hostinger report export build failure · 28 December 2026

- **Root cause verified.** `unzipper@0.12.5` lists `@aws-sdk/client-s3` under development dependencies, not runtime dependencies. Its S3 adapter requires that package only when the S3-specific API is called; ExcelJS reads and writes local workbook buffers. Next/Webpack fails resolving that dormant import when it bundles ExcelJS. The existing `next.config.mjs` already correctly sets `serverExternalPackages: ["exceljs"]`. In an isolated clean checkout, Node 24/npm 11 built successfully with this setting; removing the config reproduced the exact `Can't resolve '@aws-sdk/client-s3'` failure. The deployed Hostinger source revision/configuration was not available to inspect, so verify it includes this file.
- **Fix and scope.** No AWS SDK, infrastructure, or report runtime changes. Kept ExcelJS external as a server package and expanded `scripts/check-hostinger.mjs` to generate populated synthetic XLSX/PDF output and assert workbook sheets, values, and PDF content. Clarified the deploy prerequisite in `hostinger-deployment-steps.md`. Changed files this pass: those two files and this memory entry; `package.json`, `package-lock.json`, and `next.config.mjs` are unchanged.
- **Verification passed.** Fresh `npm ci` and `npm install` builds with Node 24.12.0 and npm 11.21.3; TypeScript, ESLint, full `npm audit` (0 vulnerabilities); synthetic XLSX round-trip (all four sheets and fixture values) and PDF byte/content checks; isolated portal regression suite including permission-scoped report periods/exports, CMS publication, request permissions, emergency fixture, production visibility and 16 sitemap entries. Tracked release-source scan found no `.env` secrets, local databases, `node_modules`, review/build artifacts, or patient datasets. The optional PGlite test helper stayed outside the checkout and did not alter manifests. No remote database activity, live notifications, commit, push, deployment, or redeployment.
- **Limit.** Docker was installed but its daemon was unavailable, so the clean install/build ran on macOS arm64, not Linux. Hostinger itself and its selected source revision remain unverified. The corrected checkout is ready for an owner-approved redeployment; confirm the host builds the revision containing the existing ExcelJS externalization.

## Controlled implementation and staging hold · 28 December 2026

- **Local media finalized.** [Manifest](docs/hostinger-portraits.csv) records eight lossless WebPs in the ignored, owner-only .hms/hostinger-ready/doctors directory. Source and output hashes and dimensions checked. Zero decoded RGBA differences, 15,496,955 to 10,018,554 bytes. Dr. Rajeev Kumar’s separate .jpg copy is byte-identical. The historical .png URL now serves image/jpeg with nosniff. Local HTTP 200 and production fixture byte comparison passed. Originals, database URLs and publication states are unchanged. All 19 replacements remain held for identity and release approval. Management and clinical payloads remain unapproved and unpublished.
- **No remote SQL or login changes.** The [review script](docs/hostinger-runtime-role.sql) ends in ROLLBACK. See the [owner procedure and hashes](hostinger-deployment-steps.md#sql-change-control-for-a-named-isolated-staging-project) for separate rehearsal, NOLOGIN commit, credential activation, verification and rollback approvals. No migration replay. The proposed role has scoped operations and role-specific RLS policies across ten private tables, no direct sequence access or DDL. It still trusts the server across patients and for CMS publication. The server-only service key separately bypasses RLS for Data API operations and supports Auth Admin. Keep migration credentials off the web host.
- **Local checks passed.** Disposable PGlite rehearsal, simulated activation, privilege probe, private workflow SQL and 18 denial checks passed. Ten isolated configuration checks covered staging guards. These tests cannot certify Supabase ACLs, provider pooling or host resources. Node 24 typecheck, lint, production fixture build and extended portal checks passed including permissions, submissions, patient separation, CMS, reports and exports, emergency, legacy JPEG and 16 SEO pages. Git diff whitespace check passed. Skipped connected check:dev this pass to avoid remote SQL. No live staff or patient sessions, synthetic remote writes, notifications, publishing, deployment, DNS or Git history changes.
- **Staging remains blocked.** Owner deferred actual Hostinger plan verification. Follow the [private staging checklist and manual session matrix](hostinger-deployment-steps.md#staging-acceptance-and-recovery). Require independent synthetic data, blocked notification delivery, reviewed credentials and explicit write scope. Login, some admin visits and exports can write. OPD can queue delivery. Verify real host limits, storage, network, backup restore, runtime grants and pool behavior before approval. Keep Netlify and DNS unchanged.

## Final technical preparation · 28 December 2026

- **Hold at staging approval.** No remote SQL commands or migrations were issued for this pass. The existing localhost site read Supabase during check:dev. No remote writes, real notifications, clinical record edits, Git history changes, deployment or DNS changes. Live staff login and isolated patient account checks on an approved host remain pending. Use the [updated runbook](hostinger-deployment-steps.md) for approvals, configuration, backup, restore and rollback.
- Prepared nine ignored, owner-only outputs in .hms/hostinger-ready/doctors. The updated [manifest](docs/hostinger-portraits.csv) separates these from the 19 held replacements. Eight current PNGs converted to lossless WebP with Sharp effort 6, 15,496,955 to 10,018,554 bytes, unchanged dimensions and zero decoded RGBA differences. Dr. Rajeev Kumar’s JPEG copy uses .jpg with identical bytes and hash. Original paths, served MIME, database URLs and source hashes are unchanged. All releases require approval.
- Development-only teamDefaults/localPortraits explain local visibility without CMS records. The two medical leaders are active doctor records plus editorial introductions. Institution messages are separately gated. [Team drafts](docs/hostinger-team-drafts.json) include all eight management defaults to preserve the two other positions and one clinical support record. All have blank photo, approved=false, published=false. Validated both sections with application validation and confirmed rejection of attempted unapproved public display. Only disposable local inserts with live NULL were tested.
- Reconciled the seven unchanged dated SQL files using the previous live read-only comparison, without replaying them remotely. Expected structures present, no migration ledger, grant differences and stronger private RLS documented in the runbook. CMS role, revision and audit seed checksums matched. The existing connection owns hms, has BYPASSRLS, role/database creation, replication, global read and broad destructive privileges. Do not use that identity on Hostinger. [Role proposal](docs/hostinger-runtime-role.sql) remains NOLOGIN and ROLLBACK. Local PostgreSQL-compatible checks passed role creation and rollback, metadata preflight, permitted draft insertion and six prohibited operations. No remote changes.
- Extended host preflight with expected staging origins, disabled messaging and runtime role checks. Dummy storage checks passed, rejected the elevated username, wrong expected project and auto-send. Node 24 TypeScript, ESLint, diff checks, npm run check:dev and extended isolated portal production build with emergency and 16-entry SEO suite passed. Added authenticated report tests for today, rolling seven days, month-to-date and custom ranges, lab-only visibility, denial, XLSX totals, PDF signature and audit events in the loopback fixture. Real exports create audit records. No live staff or patient session was used.
- Prior connected checks found no Ayushman publication, management or clinical team revisions, or published announcement/event backing the review award. Keep approvals separate. OPD insert queues WhatsApp, so the conditional notification-free approval does not cover it. No connected lab submission, publishing, export or test message. Pending approvals include isolated staging and database role rollout, test accounts and writes, approved media and publication. Host Linux, load, persistence, redirects, full-volume totals, actual sound playback and disaster recovery still require staging verification.

## Final portrait reconciliation · 28 December 2026

- **Approval hold on all 19.** Updated [manifest](docs/hostinger-portraits.csv) and [Hostinger procedure, step 5](hostinger-deployment-steps.md). No image or database changes, uploads, publication, Git history changes or deployment. Next dev was restarted on loopback. Refresh the inventory before any transfer.
- Read-only Supabase snapshot showed 23 active doctors, 13 with working images and ten with no URL, plus one inactive doctor with a URL. Verified all 23 rendered cards and all 13 raw image responses against existing SHA-256 values. All nine static image optimizer URLs returned decodable WebP. No broken active references. Initials confirmed for Drs. Bageshwar Kumar, Abhishek Anand, Amarlok Kumar, Abhishek Kumar, Juhi Parag, Naveen Kumar Singh, Naved Rafique Memon, Santosh Kumar, Amar Kumar Amrit and Kumar Sumit. None of the excluded images fills these gaps.
- Matched 13 doctor and six management files using profile IDs, localPortraits, teamDefaults, Git b3f5725 and 0beb8dc, earlier memory and backup hashes. No Git history for the excluded binaries. Rechecked all 19 WebP hashes, decodes and original backup hashes. No doctor URL or private CMS revision references those filenames, no matching WebP media name or bytes and no team revisions. Six management names, review URLs and served hashes verified on /about/leadership. No independent hospital identity or release confirmation. Check spelling variants in the manifest, especially Amitabh Chakravarti vs Amitabha Chakraborty, Pradeep Kumar vs Pradeep Kumar Das, and the nursing title.
- Four active API WebPs and nine .png paths are distinct from review assets. Eight real PNGs measured 15,496,955 bytes. In-memory lossless WebP totaled 10,018,554 bytes (35.35% smaller), identical decoded RGBA at original size. Rajeev Kumar’s dr_rajeev_kumar.png is JPEG served as image/png (Git 8c3a8fe PNG, 4e4fae9 JPEG). Lossless WebP grew from 217,138 to 703,756 bytes with identical decoded pixels. Keep current references pending approval. Management proposed paths require generated CMS IDs. No candidate was saved or deployed.

## Verified Supabase TLS and localhost recovery · 28 December 2026

- Verified the user-supplied prod-ca-2021.crt as a self-signed Supabase Root 2021 CA with valid signature, CA flag and validity from 28 April 2021 to 26 April 2031. Appended only SUPABASE_DB_CA as single-line PEM with literal escaped newlines in the ignored .env. Confirmed the prior file bytes, including SUPABASE_DB_URL, were unchanged and Next decoded the same PEM through the connection.mjs conversion. No credentials or certificate contents recorded.
- The existing pg driver keeps rejectUnauthorized enabled. Actual direct PostgreSQL authentication passed with TLS 1.3, authorized chain and explicit hostname check against the project endpoint. Two BEGIN READ ONLY checks rolled back. All 34 expected relations/views exist. All 11 private hms tables allow runtime SELECT, INSERT and UPDATE by privilege inspection. No writes attempted. Neither anon nor authenticated has hms USAGE or direct private table CRUD grants. Runtime also has hms CREATE, so review least privilege before hosting. Six public CMS tables have RLS and service-role SELECT and UPDATE. Two private CMS revisions, one with a live timestamp. No patient data inspected.
- No supabase_migrations.schema_migrations relation exists. Observed markers for all seven dated scripts include request_change, both WhatsApp consent columns, communication_history, doctor_registration, emergency_desk, emergency_listener policy, outbox trigger function, alert contacts/claim and emergency_text_claim with test_alert_wording update grant. Five checked emergency RPCs allow service_role and deny anon/authenticated execution. Signal SELECT is granted to authenticated under RLS and denied to anon. These markers cannot establish exact migration history or full parity. Do not replay scripts based on missing ledger.
- Reproduced HTTP 500 on / and /admin/login with SELF_SIGNED_CERT_IN_CHAIN even after Next hot-reloaded .env. Restarted only the verified checkout listener with npm run dev on 127.0.0.1:3000 to refresh the cached pool. Both pages returned 200. Fresh Chrome confirmed five slide controls, 17 centre tabs and the admin email/password form. /admin redirected to login (307), anonymous doctor, announcement and footfall admin endpoints returned 401 and unauthorized report access returned 404. No live staff sign-in or form submission.
- npm run check:dev passed. Node 24 TypeScript, ESLint, production build with isolated dummy settings, synthetic portrait and export checks, request schema, communication, emergency alerts and full isolated portal suite with FH_SEO=1 and FH_EMERGENCY=1 passed, including CMS, patient isolation, permissions and 16 sitemap entries. No remote migrations, data modifications, publication, messages, commits, pushes, deployment or DNS changes. Hosted TLS, storage, team preview, live role sessions and exact migration history remain unverified.

## Supabase and Hostinger verification · 28 December 2026

- **Secrets kept private.** Next's environment loader found `SUPABASE_DB_URL` in the existing `.env`; no URL, username, password, CA data or patient data was printed. It points to the same Supabase project as the public API and is a direct PostgreSQL connection on port 5432.
- **Network/TLS result.** DNS resolved the direct endpoint to AAAA only; this macOS host opened an IPv6 TCP connection. PostgreSQL TLS verification then failed with `SELF_SIGNED_CERT_IN_CHAIN`. `SUPABASE_DB_CA` is not configured, and the existing driver correctly requires certificate verification. No PostgreSQL authentication or SQL query succeeded; no catalog, private `hms`, CMS grants, migration ledger or remote workflow state was read. Do not disable verification. Obtain the trusted project CA through the Supabase dashboard/owner and configure `SUPABASE_DB_CA`, then repeat read-only checks.
- **Runtime and hosting.** `scripts/dev.mjs` explicitly selects Supabase; SQLite is gated to isolated test fixtures, not a production fallback. The app uses a persistent Node `pg.Pool` (up to four connections) and transaction-scoped advisory locks. Direct IPv6 reachability is proven only on this Mac; Hostinger egress, Node version, storage and database access remain unverified. If Hostinger cannot reach IPv6, use Supabase **Session Pooler** with verified TLS; it better matches the persistent pool and transaction semantics than Transaction Pooler. Local Node was v26.12.1, while the runbook targets Node 24.x.
- **Migrations.** Read the seven dated SQL files in dependency order: `20261221_requests`, `20261221_whatsapp`, `20261222_cms_access`, `20261222_emergency`, `20261226_whatsapp_outbox`, `20261227_emergency_alert_contacts`, `20261228_emergency_text`. None were executed. Since the remote ledger could not be queried, applied/pending status is unknown; do not infer pending status from local files. The CMS access file contains project-specific data/approval seed statements and requires owner review before any application.
- **Verification.** `npm run typecheck`, `npm run lint`, and `npm run build` passed. `node --conditions=react-server scripts/check-hostinger.mjs` passed its synthetic storage, date-window, XLSX and PDF checks. The isolated portal suite (`FH_SEO=1 node scripts/check-portals.mjs`) passed synthetic request/API permissions, CMS publication/archive, partner consent, careers, patient isolation, and SEO checks using its disposable local SQLite database and loopback Supabase fixture; no live staff identity or Supabase data was used. Writes occurred only in disposable local fixtures; no remote database or migration writes were made.
- **Blockers and limits.** `npm run check:dev` failed because the already-running `127.0.0.1:3000` checkout returned HTTP 500 for `/`; its process was left untouched and the precise cause was not isolated. The production build and dev server shared the checkout while validation ran, so recheck local dev after an approved restart. Live PostgreSQL TLS/authentication, private schema/table/grant verification, migration ledger, CMS sync, authenticated remote E2E, Hostinger network/storage acceptance and production restoration remain unverified. No commits, pushes, deployments, DNS changes or remote database changes.

## Hostinger local preparation · 28 December 2026

- **Deployment held.** See [runbook and audit](hostinger-deployment-steps.md) and [metadata review SQL](docs/hostinger-schema-review.sql). No prior Hostinger steps file found. main at 867fee5 with pre-existing next-env.d.ts retained. No commits, pushes, DNS changes, Netlify changes, live messages, remote SQL, data migration or publication. No UI redesign.
- Normal launcher already uses Supabase. Historical SQLite untouched. Private DB URL absent. Production catalog now fails closed for missing private DB and unavailable doctor data. Removed career failure samples and gated FERTIVISION fallback to local review. Verify the approved production award row before release. Request-scoped feed reuse and smaller doctor queries. Mocked publicAnnouncements query starts fell from 10 to 3. Patient login remains private HMS password/session based, staff admin uses Supabase Auth. No account conversion.
- Doctor WebPs now use validated, bounded, orientation-aware Sharp processing, unique atomic no-overwrite writes and no automatic deletion. Production requires external storage with owner-only permissions. Added publication/staff checks, private response headers, bundled and managed bucket read compatibility and a host preflight. Git excludes 13 of 27 doctor files and six management files. Reconcile URLs and obtain release approvals before transfer. Never publish review directories.
- Targeted npm updates took audit from 4 to 0. ExcelJS external and lazy for exports. Node 24.24.0 macOS ARM64 TypeScript, ESLint, dummy-config production build (23.27 s, about 792 MiB max RSS), diff check, npm run check:dev, fresh Chrome home (5 slides, 17 tabs), portrait and empty XLSX/PDF smoke tests passed. Preflight storage and missing-config checks passed locally. Updated stale heading and JSON announcement fixtures, retained legacy multipart helper. Extended isolated portal with temporary PGlite, emergency and SEO passed including 16 sitemap entries, events, partner consent, careers, patient permissions, CMS and portrait denial. Offline request schema, communication and emergency alert checks passed. Metadata SQL tested only on an empty fixture.
- Pending owner approval and host access for private PostgreSQL TLS/schema/grants, identity and data parity, reviewed migration differences including emergency text, Linux Sharp, upload survival and restore, full-volume report totals, live dashboard sync, mobile and team preview, playback and notification audio, production sender and webhook readiness. No real send tests. Do not deploy the local dummy build. Keep Netlify until separate cutover approval.

## Live WhatsApp activation blocked · 26 December 2026

- The user confirmed only a developer sender is available. Read-only Meta checks found one sender matching the developer number. No production emergency template or webhook credentials are configured here. The current localhost server uses real Supabase intake but runs in development. No deployment, credential changes, live messages or new patient entries.
- Updated Manage Alert Contacts and Review on main to display live routing readiness separately from developer tests. Production template validation no longer depends on hello_world test variables. See docs/emergency.md for sender registration, approved wording, recipient review and host configuration. TypeScript and targeted lint passed. No demo, isolated or live delivery tests for this change. Production activation and verification remain pending.

## Direct emergency demo action · 26 December 2026

- Read-only diagnosis found two accepted individual hello_world tests with Meta IDs and no per-contact alerts for the last two ordinary bookings. Active, consented contact matched. The read-only sender check passed and sender/recipient suffixes matched. META_APP_SECRET and META_WEBHOOK_VERIFY_TOKEN are absent, so final delivery and downstream failure reasons are unknown.
- Manage Alert Contacts now opens the existing emergency form directly in fixed dummy mode for eligible verified contacts. Explicit submission still requires server authorization. Individual tests distinguish API acceptance from receipt. No live submissions, messages, database writes or CMS changes.
- TypeScript, targeted ESLint and fresh Edge isolated shortcut through mocked submit passed. Anonymous local settings access returned 401. check:dev still stops at the existing missing Clinical Support Team. Live authenticated submission, handset delivery, team preview and full portal rerun unverified.

## Main emergency form Supabase save · 26 December 2026

- Replaced the emergency route's separate HMS_REQUEST_MODE check with developmentWritesEnabled. The main npm run dev form now saves to configured Supabase. Ordinary bookings do not trigger developer WhatsApp. The restricted team proxy remains read-only.
- Read-only live Supabase schema check returned 200 and confirmed emergency_requests, emergency_alert_contacts, emergency_submit, emergency_submit_alert, emergency_text_claim and emergency_desk. No live booking, patient lookup, message, migration or approval change. Main route returned 400 for empty input. Isolated PostgreSQL regression verified a normal save without HMS_REQUEST_MODE, matching stored EMG receipt, zero developer sends and team isolation. Typecheck and targeted lint passed. check:dev still stops on missing Clinical Support Team. No separate preview requested or started.

## Custom text for dummy emergency bookings · 26 December 2026

- Automatic Admin test bookings now send Meta text using the configured verified recipient. The protected WhatsApp Settings editor previews and saves shared wording for booking reference, date, time and status. IST comes from the saved booking timestamp. Individual tests and simulations still use hello_world. No env changes, live sends, live database changes, production activation, CMS changes or approvals.
- Apply supabase/20261228_emergency_text.sql after the shared outbox and contacts migrations on approved development Supabase. The text claim rejects ordinary bookings, changed contacts and requests no longer awaiting acknowledgement. Only the reference, timestamp and wording leave the claim. The verified account must message the Meta sender within 24 hours before sending. Error 131047 from the API or signed webhook records WINDOW_CLOSED. Reopen the window with an inbound message and retry. Without webhook connectivity, a late failure may remain at Accepted.
- Passed TypeScript, ESLint, communication and Meta tests. Disposable PostgreSQL plus mocked Graph passed exact custom payload, IST date rollover, editor save/read and permissions, unsupported placeholders, API and webhook window errors, deduplication, revocation and booking survival. Fresh Edge confirmed anonymous localhost wording access returns 401. Isolated Edge rendered the editor and passed preview, save, reload and validation with mocked network calls. Authenticated live UI, token validity, window and actual receipt remain unverified.
- The isolated production portal build and emergency, contact modal, sound, review, request permissions and bilingual browser regressions passed. Full suite stopped at the existing multipart/JSON mismatch in check-announcements.mjs. check:dev still stops at missing Clinical Support Team. Later assertions and team preview remain unverified. Cloudflared unavailable.

## Automatic emergency WhatsApp alerts · 26 December 2026

- Integrated Manage Alert Contacts and per-booking notification history into EmergencyDesk. Contact administration and retry require emergency.view and emergency.settings, with active staff authentication. Contacts are independent of staff accounts. International normalization, duplicate protection, recorded consent, audit records, revision checks and soft deletion are in the new migration.
- Existing /api/emergency uses the original submission transaction and dashboard signal. The wrapper queues eligible contact jobs. Next after dispatches after confirmation without an open dashboard. The existing emergency form has a localhost-only Admin test checkbox. It requires a fresh server authorization check and exact synthetic fields. This explicit test saves a real training entry and triggers the desk even when ordinary local submissions simulate. Coordinate with the desk, never call the dummy number and close the test booking afterwards.
- Added WHATSAPP_EMERGENCY_TEST_AUTO_SEND=true to the ignored .env. General auto-send remains false. Only the configured, enabled, consenting test number can receive hello_world en_US. No live messages, database changes, patient submissions, CMS changes or OTP changes made. Apply 20261226_whatsapp_outbox.sql if missing, then 20261227_emergency_alert_contacts.sql on approved development Supabase after the emergency schema. See docs/emergency.md. Production requires future approval, reviewed contacts, template, credentials and signed webhook setup. No scheduler for interrupted jobs. Reconcile uncertain outcomes with Meta.
- Passed TypeScript, lint, production build, check-communication, check-meta and check-emergency-alerts. Disposable PGlite and mocked Meta exercised the real route, unauthorized and altered test rejection, ordinary submission isolation, duplicate prevention, token failure, retry, consent revocation, signed receipt verification, multi-contact queueing and booking survival on forced queue failure. Fresh local Edge checked the public mobile form and login gate. Isolated Edge portal passed emergency intake, responsive contact add/disable/removal at 320/390/768/1440, review, signal/reconnect, sound, blinking, resolution, logout and request permissions. Full portal suite stops in check-announcements.mjs at multipart submission to the JSON endpoint. Later checks unverified.
- check:dev still stops at the previously missing Clinical Support Team section. No content or approvals changed. Team preview unavailable without cloudflared. Live authenticated test, Meta delivery and production webhook remain unverified.

## Local WhatsApp Cloud API testing · 26 December 2026

- With user approval started the existing Supabase-backed npm run dev launcher on loopback port 3000. Removed its forced click-to-chat provider. The real request composer stays manual. Ignored .env passes format validation. No .env.local present. No secrets printed, messages sent, live migrations, publishing, consent or CMS changes.
- Admin → Communication → WhatsApp Settings requires roles.manage and queue messaging access. The development-only status, test and history routes use staff auth. Connection checks read the sender. Only an explicit send submits hello_world in en_US to the server-configured recipient. Six synthetic simulations use this same payload. Acceptance is separate from delivery. History and throttling reset on restart. See docs/whatsapp.md.
- Optional 20261226_whatsapp_outbox.sql remains unapplied and untested. Disabled events only. No worker, delivery webhook or active Supabase Send SMS Hook. Production messaging and OTP require future approval and configuration.
- TypeScript, ESLint, production build, check-communication and mocked check-meta passed. All three local endpoints returned 401 anonymously. Fresh Edge showed login. Authenticated UI, live token validity, verified recipient and actual delivery remain unverified by design. Team preview unavailable because cloudflared was absent.
- Isolated check-portals passed request checks then failed a JSON parsing assertion in the announcements stage (No number after minus sign). Later portal checks remain unverified. check:dev stopped again at the missing Clinical Support Team on leadership. No visibility or approval changes.

## Local public site crawl · 24 December 2026

- Crawled server-rendered HTML on the existing loopback server at port 3000. All 21 public paths (14 main pages, six blog posts and one announcement detail) returned HTTP 200 with noindex, nofollow, one H1 and the Partner With Us (Colleges) footer text. Every rendered img had an alt attribute. Image loading and alt text quality were outside this check.
- `npm run check:dev` stopped at `scripts/check-development.mjs:34`. On `/about/leadership`, Medical Leadership and Leadership & Management Team render. Clinical Support Team is missing. The page still passes `clinicalStaff` to `TeamSection`, which skips empty lists. The catalog uses `visibleTeam` in `src/lib/teamDefaults.ts` to require published, unarchived profiles that pass `canDisplay`. The underlying CMS records and approval status remain unverified. No content or approvals changed.
- The checkout's `scripts/dev.mjs` forces Supabase despite the SQLite workspace instruction. No restart or database switch. Later check:dev assertions, browser interactions, authenticated flows, portal regressions and team preview parity remain unverified in this documentation pass.
## Dynamic Announcements, Events, Homepage Ticker & Careers · 24 December 2026

- **Schema, types & unified feed (`public.announcements`, `public.events`, `public.career_openings`):** Synced `supabase/admin_schema.sql` and `src/types/adminSchema.ts` with live Supabase `public.announcements` (`HospitalAnnouncement`, `section_group`, `category`, `priority` integer, `is_pinned`, `show_in_ticker`, `venue`, `cta_label`, `cta_url`), `public.events` (`show_in_ticker`, `is_pinned`, `cta_label`, `cta_url`), and `public.career_openings` (`eligibility`, `application_start_date`, `application_deadline`, `application_url`, `show_in_ticker`, `'archived'` status). Added shared category groupings, IST date/time helpers, and URL sanitizers in `src/lib/announcements.ts` plus server-only `src/lib/publicAnnouncements.ts` (`getPublicAnnouncementsFeed()`, `getPublicAnnouncementBySlug()`, `getPublicCareerOpenings()` using `noStore()` and `supabaseAdmin` with zero `hms` / `SUPABASE_DB_URL` dependency). Kept `fertivisionDraft.ts` (`dr-nikhat-fatma-fertivision-2026-award`) appearing under **Events → Awards & Recognition** until replaced or archived in Supabase, and updated `src/lib/announcementStore.ts` (`achievements()`, `doctorAwards()`) to read live feeds without failing on missing `hms` tables.
- **Admin `/admin?tab=announcements` upgrades:** Migrated `src/app/api/admin/announcements/route.ts` (`GET`, `POST`, `PATCH`, `DELETE`) and `src/components/admin/UpdatesEditor.tsx` onto Supabase `public.announcements` (fixing the stuck loading state, adding KPI counts, grouped filters, modal editor with auto-slug, automatic `section_group`, `show_in_ticker`, IST timestamps, and `View Live ↗` link). Created `src/components/admin/CareerEventsPanels.tsx` and wired it into `src/components/admin/AdminWorkspace.tsx`, `src/lib/adminRepository.ts`, and `src/app/api/admin/route.ts` — adding auto-slug/ID, line-by-line responsibilities, Google Form / Apply URL validation, Eligibility Criteria, Opening/Closing IST dates, `show_in_ticker`, and `Edit`/`Open`/`Close`/`Delete` actions on **Career**, plus auto-slug/ID, ticker/pin/CTA fields, and `Edit` on **Events**. Preserved all 12 `/admin` sidebar items and all 6 live `public.career_openings` rows.
- **Homepage ticker, `/announcements`, `/careers`, and `sitemap.xml`:** Consolidated all eligible open hiring openings (`status = 'open'`, `show_in_ticker = true`, within IST deadline) into at most **one** homepage ticker slide via `buildHomepageTickerItems()` / `getHomepageTickerItems()` in `src/lib/publicAnnouncements.ts` (`Hiring Alert` badge, `We are hiring — 1 open position available` or `We are hiring — N open positions available`, CTA `View Careers →` linking to `/careers`), while keeping individual `hiringItems` (`/careers#<slug>`) on `/announcements` and `/careers`. Upgraded `AnnouncementStrip` and `AnnouncementList` in `src/components/AnnouncementViews.tsx` (rotating ticker with Pause/Play, hover/focus pause, `prefers-reduced-motion` support, prev/next + `1 / N` counter shown only when `items.length > 1`, clickable badge and slide linking to `activeItem.href`, and `All` / `Updates` / `Events` / `Hiring` tabs + contextual Category dropdown on `/announcements`). Updated `src/app/page.tsx`, `src/app/announcements/page.tsx`, `src/app/announcements/[slug]/page.tsx`, `src/app/careers/page.tsx` + `src/components/careers/CareersPageClient.tsx`, and `src/app/sitemap.ts`.
- **Verification:** `npm run typecheck` (`tsc --noEmit`) and `npm run lint` (`eslint .`) passed with exit code `0` (0 errors, 0 warnings) after consolidating the homepage hiring ticker slide. Earlier `npm run build` and `next start` probe ran prior to the consolidated hiring slide refinement.

## Doctor portraits restored to local WebP storage · 24 December 2026

- **Root cause:** Commit `519dd63` added an `HMS_PORTRAIT_BUCKET` upload branch inside `saveDoctorPortraitWebp` (`src/lib/doctorImageStorage.ts`), throwing `"The private portrait bucket is not configured."` during `/admin?tab=doctors` uploads when `HMS_DATABASE=supabase` and `HMS_PORTRAIT_BUCKET` is unset.
- **Fix:** Removed the `HMS_PORTRAIT_BUCKET` upload branch from `saveDoctorPortraitWebp` in `src/lib/doctorImageStorage.ts` so all uploaded PNG/JPG/JPEG/WebP/AVIF/TIFF doctor portraits (`<= 5 MB`) always convert to `800×800` WebP and save locally under `DOCTOR_IMAGES_DIR` (default `public/images/assets/doctor/`), returning `/api/doctor-images/<filename>`. Kept `readDoctorPortraitFile` reading local files first with safe fallback for legacy `managed-*` paths when configured, and kept `deleteDoctorPortraitFile` skipping legacy bucket filenames cleanly without throwing while verifying zero `public.doctors` references before unlinking local files.
- **Verification:** Confirmed `GET /api/doctor-images/[filename]` streams local doctor assets with `Cache-Control: public, max-age=31536000, immutable`, `publicDoctors.ts` passes `/api/doctor-images/...` unchanged, and `DoctorsConsole.tsx`, `DoctorsPageClient.tsx`, `DoctorsDirectory.tsx`, `MedicalLeadership.tsx`, and `BlogDetailClient.tsx` render `/api/` portrait URLs unoptimized. `npm run typecheck`, `npm run lint`, and `npm run build` all exited `0`. Live authenticated edit of Dr. Satish Kumar (`dr_satish.webp`) in the browser remains unverified against the running admin session.

## College & Institute Placement Partnership flow · 24 December 2026

- **Schema, types & RBAC labels:** Synced `supabase/admin_schema.sql` and `src/types/adminSchema.ts` with `public.partner_enquiries`, `PartnerEnquiry`, `PartnerEnquiryStatus` (`'new' | 'contacted' | 'in_progress' | 'partnered' | 'closed' | 'spam'`), and `partner_enquiries.view` / `partner_enquiries.manage` permissions (RLS + `service_role` grants). Added `"Partner Enquiries"` right after `"Enquiry Messages"` in `src/lib/permissionLabels.ts` along with plain-English permission labels and `partner_enquiry.status_updated` / `partner_enquiry.updated` / `partner_enquiry.deleted` audit labels.
- **Validation & APIs:** Created shared validator/normalizer `src/lib/partnerEnquiries.ts` (9 institute/TPO/contact fields with 10–13 digit mobile/STD landline cleanup, `http`/`https` website normalization, optional blank website to `null`, and required consent). Added `POST /api/partner-enquiry` (`src/app/api/partner-enquiry/route.ts`) enforcing same-origin checks, rejecting preview mode (`503`), inserting `FH-PTR-YYYYMMDD-XXXX` into `public.partner_enquiries` via server-only `supabaseAdmin`, and added `/api/partner-enquiry` to `next.config.mjs` private/noindex headers. Added `GET`/`PATCH`/`DELETE` `src/app/api/admin/partner-enquiries/route.ts` gated by `getCurrentStaffActor()`, `mustChangePassword`, same-origin checks, and `partner_enquiries.*` permissions with non-PII `activity_logs` auditing.
- **Public modal, `/contact`, Footer & Admin console:** Built lazy-loaded `src/components/modals/PartnerEnquiryModal.tsx` and added `openPartnerEnquiry()` + `#open-partner-enquiry` hash support to `src/components/modals/HmsModals.tsx`. Added the **College & Institute Placement Partnerships** callout card (`Partner for Placement Drive`) to `src/components/contact/ContactPageClient.tsx` and **`Partner With Us (Colleges)`** to the Quick Links column of `src/components/layout/Footer.tsx`. Built `src/components/admin/PartnerEnquiriesConsole.tsx` and wired **`Partner Enquiries`** (`?tab=partner-enquiries`) right below `Enquiry Msg` in `src/components/admin/AdminWorkspace.tsx`.
- **Verification:** `npm run typecheck`, `npm run lint`, and `npm run build` all exited `0`; local `next start` probe confirmed `/api/admin/partner-enquiries` (`401` unauthenticated), `/api/partner-enquiry` bad-origin (`403`), and empty JSON (`400`) all return `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store, private`. Live Supabase modal submission + Admin `Partner Enquiries` browser workflow remain unverified against a live database session.

## Emergency audio on by default · 23 December 2026

- Removed mute, disable, play once and zero volume. Old preferences that silenced alerts are ignored. Authorized staff get automatic activation with a browser gesture fallback. The siren repeats every 30 seconds by default (15/30/60 available) until all pending requests are acknowledged, including during temporary summary failures. Logout and permission denial stop audio.
- Typecheck, targeted ESLint and the isolated FH_EMERGENCY Edge portal suite passed, including the fixture production build, legacy settings, repeat during outage, cross-tab coordination, acknowledgement, logout and CMS. The form regression now measures both fields in the same frame. Local check:dev still fails the leadership heading assertion. No live requests, live Realtime, physical speaker or team preview checks. Device volume and browser restrictions still apply. Hospital review of alert levels and timing remains pending.

## Staff emergency alerts · 23 December 2026

- AdminWorkspace sidebar, mobile menu and welcome action share the existing authorized EmergencyDesk summary. Pending requests switch the entire bordered sidebar item between red and navy at one-second intervals. Reduced motion uses solid red. Existing counter-only subscription and 15-second polling retained. No schema, permissions, public intake or CMS changes.
- Enable Emergency Sound in the desk to unlock this tab. A 2.4-second Web Audio siren repeats every 30 seconds by default. Per-user browser settings support mute, volume, testing, play once and 15/30/60-second repeats. Browser locks and shared storage coordinate playback. Review sound levels and reminder policy with hospital staff before operational use.
- Typecheck, lint, production build and FH_EMERGENCY=1 portal suite with Edge passed. Disposable database and simulated Realtime tested duplicate events, unchanged totals, polling, reconnect, shared tab preferences, oscillator starts, reminders, acknowledgement, logout and responsive layouts at 320/375/390/768/1024/1280/1440/1920. CMS checks passed despite legacy team_group warnings. No live submissions, live Realtime, physical speaker or team preview verification. Build warned private services need SUPABASE_DB_URL. Local check:dev still fails the existing leadership heading assertion.

## Responsive emergency controls · 23 December 2026

- Navbar and hero share solid red, white bold text and focus styling. Responsive CTA spacing, 44px header actions, narrow drawer stacking and reserved space for mobile hero copy. Quick contact uses 48px circles below 1024px and 54px above, with emergency, WhatsApp and phone in order. Emergency shadow breathes over 2.6 seconds and stays static with reduced motion. Modal dialogs hide floating actions.
- Fresh local Edge checks passed at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px. Checked header and CTA collisions, page overflow, floating controls, drawer/direct call, shared modal, 30:70 inputs, dismissal and short-screen receipt access. Intercepted responses only. Updated scripts/check-emergency.mjs.
- Typecheck, lint, build and git diff --check passed. Build warns private HMS services need SUPABASE_DB_URL. check:dev stopped on /about initially and the existing /about/leadership heading mismatch after restart. Team preview, full portal suite and live submission unverified. No backend, approval or CMS changes.

## Compact emergency modal · 23 December 2026

- Updated the shared bilingual form and emergency-only shell sizing. Four fields, 30:70 age/mobile row, short consent and final submit button. Confirmed receipts show the reference, urgent guidance, configured call and speciality links, and Close. No changes to API, database, admin access or alerts.
- Typecheck, lint and production build passed. Fresh local Edge verified the row ratio and horizontal fit at 320, 390 and 1440 px, validation focus, Hindi switching, retry with the same key, receipt links and closing using intercepted browser responses. No live submissions. Updated scripts/check-emergency.mjs. Full portal suite, team preview, persistence and Realtime unverified. Hospital approval of revised bilingual wording pending.
- check:dev initially stopped on /about. After restarting npm run dev it reached the existing /about/leadership heading mismatch. Build warned private HMS services need SUPABASE_DB_URL.

## Emergency migration verified in Supabase API · 23 December 2026

- User applied the migration. Read-only checks now show all five tables, five functions and three emergency permissions. Service-role zero-row reads returned 200 for requests, activity and settings, and expected 403 for signal and outbox.
- Neither super_admin nor front_desk_reception has emergency permissions. Super Admin sees setup until emergency.view is granted. Role grants await approval. No records changed during verification. Signed-in workflow, intake and Realtime remain unverified.

## Emergency sidebar · 23 December 2026

- Emergency Bookings follows Dashboard. Role administrators lacking emergency.view see setup instructions only. The queue, alerts and API still require emergency.view.
- Supabase read-only checks found zero emergency permission codes, no emergency API schema entries and HTTP 404 on all five limit-zero table queries. HEAD 204 was misleading. No remote writes or grants. Verify database catalog before applying the migration. Pending hospital authorization for migration and role scope, and a connected migration tool or SUPABASE_DB_URL.
- Typecheck and targeted ESLint produced no diagnostics. Sidebar ordering and five permission cases passed. Fresh Edge reached admin login. After network-enabled restart, check:dev failed on the Leadership & Management Team / Clinical Support Team assertion. Signed-in UI, team preview, portal suite, live intake and Realtime unverified. Supabase-only development requested. No CMS changes.

## Emergency booking keyboard focus · 22 December 2026

- Invalid submissions focus the first invalid field. Submission results retain feedback focus. The isolated browser regression checks name, age, phone and problem in sequence.
- Targeted ESLint and the isolated portal suite passed (legacy fixture warned about missing team_group). npm run check:dev failed with ECONNREFUSED on 127.0.0.1:3000. Local and team previews remain unverified because scripts/dev.mjs forces Supabase while workspace instructions require SQLite. No CMS or approval changes.

## Dashboard Website Footfall & Activity Register + Multi-Format Exports · 22 December 2026

- **Export dependencies:** Added `exceljs` (`^4.4.0`), `jspdf` (`^4.2.1`), and `jspdf-autotable` (`^5.0.9`) to `package.json` dependencies (`package-lock.json` updated) for server-side `.xlsx` and `.pdf` generation without native binaries or font-file issues.
- **Server footfall query & export builders (`src/lib/footfallReports.ts`):** Created server-only query and export helpers enforcing RBAC and row-level assignment scoping (`bookings.view` vs `bookings.assigned`, `enquiries.view` / `enquiries.manage`, `labs.view` vs `labs.assigned`), resolving department names, doctor names, and assigned/verified staff names (no raw UUIDs), evaluating IST (`+05:30`) date presets (`today`, `7d`, `month`, `30d`, `all`, `custom`) and search/status/department filters capped at `5000` rows per module, computing period KPIs and daily IST breakdown, and sanitizing CSV/Excel string cells against spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`). Added `generateFootfallXlsx` (multi-sheet workbook with styled headers, freeze panes, auto-filters, zebra striping), `generateFootfallPdf` (landscape A4 report with KPI strip, tables, and page numbers), `generateFootfallCsv` (UTF-8 BOM), and `generateFootfallJson`.
- **Authenticated report APIs & audit logging:** Created `GET /api/admin/reports/footfall` (`src/app/api/admin/reports/footfall/route.ts`) and `GET /api/admin/reports/export` (`src/app/api/admin/reports/export/route.ts`), gated by `getCurrentStaffActor()`, `mustChangePassword`, and permitted footfall permissions, returning `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow` (also covered by `/api/admin/:path*` in `next.config.mjs`). Logged `report.exported` in `public.activity_logs` with filter/format/rowCount metadata only (no PHI) and added `"report.exported": "Report Exported"` to `src/lib/permissionLabels.ts`.
- **Dashboard register UI (`src/components/admin/WebsiteFootfallPanel.tsx`):** Built and wired `<WebsiteFootfallPanel />` into the `/admin` **Dashboard** tab of `src/components/admin/AdminWorkspace.tsx` below the KPI cards, providing permission-scoped dataset tabs (`All`, `Bookings`, `Enquiries`, `Lab Requests`), IST date quick-pills and custom `From`/`To` pickers, search/department/status filters, 20-row pagination with `Open` shortcuts, and an **Export Report** dropdown for `.xlsx`, `.pdf`, `.csv`, and `.json`.
- **Verification:** `npm run typecheck`, `npm run lint`, and `npm run build` all exited `0`; `exceljs`/`jspdf-autotable` smoke generation produced valid buffers (`6397` and `3573` bytes); local `next start` probe verified `/api/admin/reports/footfall` and `/api/admin/reports/export?format=xlsx` reject unauthenticated requests with `401` and `X-Robots-Tag: noindex, nofollow` / `Cache-Control: no-store, private`. Live authenticated browser testing of interactive filters and downloaded `.xlsx`/`.pdf`/`.csv`/`.json` files against Supabase data remains unverified.

## Emergency booking navigation and floating actions · 22 December 2026

- Removed Packages from desktop and mobile navigation; the footer package action follows the published homepage section and non-empty package list. Emergency and standard booking actions remain in the footer, and the home hero places Emergency Booking before standard booking.
- The shared emergency form keeps validation focused on field errors, shows urgent-call guidance for failed/preview/success states, removes the post-submit services detour, and disables browser autofill on patient fields. Navbar actions read “Emergency Booking”; the safe-area-aware floating action is a 48px circular icon button with the same accessible name and tooltip, directly above WhatsApp. All reuse the existing emergency modal and preserve direct calling.
- `npm run typecheck`, `npm run lint`, and the isolated portal suite passed, including emergency UI/API, retries, authorization, CMS, request, and SEO checks. Fresh localhost browser checks confirmed the navbar fits at 320, 390, 640, 768, 1024, 1280, and 1440px; the 48px floating control stays above WhatsApp; and mobile drawer actions remain paired with direct calling available. `npm run dev` served localhost with HTTP 200 and the development noindex header.
- `npm run check:dev` still fails its existing public leadership-content assertion: the public team filter exposes only published, non-archived records and the management section is absent in the current CMS view. No CMS content, approval, database, or production state was changed. `npm run share` could not create a team URL because `cloudflared` is unavailable, so team-preview browser checks remain unverified. No live intake or deployment was performed; clinical contact, wording, staffing, and routing approvals remain pending.

## Admin workspace merge conflict · 22 December 2026

- Resolved the `AdminWorkspace.tsx` navigation conflict by retaining first-permitted-tab selection when no tab is explicitly requested, while deriving valid tab IDs from `nav` so Emergency and future navigation entries are recognized. Explicit inaccessible/unknown tabs still fall back to the first permitted tab and preserve the restricted-access notice. Removed the incoming unused `useRouter` declaration. The SQLite conflict and unrelated staged feature changes were left untouched.
- The resolved `src/components/admin/AdminWorkspace.tsx` is staged to mark the conflict complete. No conflict markers remain.
- `npm run typecheck`, targeted ESLint, `git diff --check`, and the isolated `node scripts/check-portals.mjs` suite passed. The optional `FH_EMERGENCY=1` portal-suite run could not start because `@electric-sql/pglite` is not installed; no dependency was added. No live Supabase writes were performed.

## Supabase runtime follow-up · 22 December 2026

- Safe environment-key check only: `.env` defines `HMS_REQUEST_MODE` as `supabase`; it has no active `HMS_DATABASE` or `SUPABASE_DB_URL`. No root `.env.local` or `.env.development` file defines either key. `.env.example` contains commented examples for `HMS_DATABASE` and `SUPABASE_DB_URL`. No environment values other than the requested mode/database classification were inspected or printed.
- `package.json` maps `dev` to `node scripts/dev.mjs`. Hardened the launcher to pin `HMS_DATABASE=supabase` before Next's dotenv loader runs and again in the child environment; `HMS_REQUEST_MODE` continues to be inherited from `.env`. Search found no runtime `HMS_DATABASE=sqlite` assignment in `package.json`, `scripts/dev.mjs`, `next.config.mjs` or `src/`. Remaining SQLite use is the gated `isolatedFixture` in `src/lib/localReview.ts` and isolated regression setup; the guard in `src/lib/database.ts` remains intact.
- With a synthetic isolated environment (`HMS_DATABASE=supabase`, no `SUPABASE_DB_URL`), importing `database.ts` succeeded, `publicOnly` was true, and no pool was created. A separate local harness mocked failed Supabase reads and confirmed `store.site()` resolves with bundled departments. Source paths skip private revisions in public-only mode; the public admin page uses Supabase Auth/Data API, while private legacy portal/media/report operations return unavailable responses and CMS APIs report storage unavailable. Authorized staff access and live endpoint behavior with a fresh process were not validated.
- Before hardening, the listener on `127.0.0.1:3000` returned HTTP 500 for `/`, `/doctors` and `/api/enquiry` with the exact SQLite guard error; `/admin` redirected (307). Stopped that specific listener and restarted with the hardened `npm run dev`. The new server returned `/` 200, `/doctors` 200, `/api/enquiry` GET 200, all without the guard error; `/admin` redirected to login (307). No `.next-dev` or `.hms` files were deleted.
- `npm run typecheck` and `npm run lint` passed after Next finished generating `.next-dev/types`. `npm run check:dev` failed its About leadership content assertion (`Leadership & Management Team` through `Clinical Support Team`); this unrelated content regression was not changed. Checks were read-only: no request POST, authenticated admin write, or live Supabase write was performed. The working tree contained pre-existing admin/auth changes; they were preserved. Authenticated admin retrieval, private-database operations and local/team parity remain unverified.

# Fatma Hospital Project Memory

## Staff portal onboarding, /staff redirects & Auth enforcement · 22 December 2026

- **Routing & Headers (`/staff`, `/staff/login`, `/staff/dashboard`):** Added `permanent: false` (HTTP `307`) redirects in `next.config.mjs` (`/staff/login` → `/admin/login`, `/staff/dashboard` → `/admin`) and added `"/staff/:path*"` to `headers()` alongside `"/staff"` and `"/admin/:path*"`. Updated `src/lib/supabase/middleware.ts` so both `/admin/*` and `/staff/*` refresh Supabase cookies and enforce `X-Robots-Tag: noindex, nofollow` + `Cache-Control: private, no-store`, and added `must_change_password` routing checks for `/admin/change-password`. Kept `src/app/staff/page.tsx` redirecting authenticated staff to `/admin` and unauthenticated users to `/admin/login`.
- **Autofill Prevention in Admin Modals & Login Polish:** Updated `src/components/admin/InviteUserModal.tsx` and `ResetPasswordModal` in `src/components/admin/StaffDirectoryConsole.tsx` to replace `<input type="password">` with `<input type="text">` masked via CSS (`WebkitTextSecurity`), removed hidden decoy password fields, added `autoComplete="off"`, `data-lpignore="true"`, `data-1p-ignore="true"`, `data-form-type="other"`, non-credential field names/IDs, and non-native `type="button"` / `noValidate` submission handlers. Updated `Staff Account Ready` and the new `Password Reset Ready` modal states to display and copy the full `${window.location.origin}/admin/login` URL with a first-login Incognito/own-browser note. Updated `src/components/admin/AdminLoginForm.tsx` to use `autoComplete="username"` on email and added the first-time staff password setup helper note.
- **First-Login Password Setup Flow:** Updated `createStaffUser` and `resetStaffPassword` in `src/lib/adminRepository.ts` to set `app_metadata: { must_change_password: true }`. Exposed `mustChangePassword` in `src/lib/adminAuth.ts` (also rejecting active `banned_until` sessions) and gated `src/app/admin/page.tsx`, `src/app/api/admin/route.ts`, `src/app/api/admin/doctors/route.ts`, `src/app/api/admin/announcements/route.ts`, `src/app/api/admin/ayushman/route.ts`, `src/app/api/admin/ivf/route.ts`, and `src/lib/requestRepository.ts` so `must_change_password: true` users are redirected/blocked from operations until completing password setup. Built `src/app/admin/change-password/page.tsx`, `src/components/admin/ChangePasswordForm.tsx`, and `POST /api/admin/complete-password-change` (`src/app/api/admin/complete-password-change/route.ts`), logging `'staff.password_changed'` to `activity_logs`.
- **Role-Scoped Workspace, Auth Banning & Fast Sign-Out:** Updated `src/components/admin/AdminWorkspace.tsx` to land users without `dashboard.view` cleanly on their first permitted sidebar tab when `?tab=` is omitted (suppressing false `Access Restricted` banners), show a `"No Modules Assigned — Contact Administrator"` screen with Sign Out if a role has zero permitted modules, render real staff initials/role name in the header chip, filter Dashboard KPI cards by permission, format activity action labels with `formatAuditAction`, and sign out via `Promise.allSettled([supabase.auth.signOut({ scope: "local" }), fetch("/api/admin/signout", { method: "POST" })])` followed by `window.location.replace("/admin/login")`. Updated `src/lib/adminRepository.ts` (`setStaffActive`, `updateStaffUser`, `getDashboardStats`) and `src/lib/permissionLabels.ts` to scope dashboard stats/activity by permission and log `'staff.deactivated'` / `'staff.reactivated'` alongside `ban_duration: '876000h'` / `'none'`.
- **Verification:** `npm run typecheck`, `npm run lint`, and `npm run build` (`BypassSandbox: true` for Google Fonts) all exited `0`. Local `next start` probe confirmed `/staff` (`307 -> /admin/login`), `/admin` (`307 -> /admin/login`), `/admin/change-password` (`307 -> /admin/login`), and `/admin/login` (`200`) return `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store`, while `/staff/login` (`307 -> /admin/login`) and `/staff/dashboard` (`307 -> /admin`) short-circuit at `next.config.mjs` `redirects()` before `headers()`/`middleware()`. Live interactive browser login, password-change submission, and Auth ban testing against Supabase remain unverified in a live browser session.
## Merge verification · 22 December 2026

Combined 18ef3d8 and 519dd63. Preserved both histories below, emergency tests and RPC fixtures, Kolkata dates, the legacy team_group fallback and asynchronous SEO checks. The restricted proxy now rejects both emergency and enquiry POSTs with 503 before forwarding. This supersedes earlier simulated team intake notes.

Typecheck, lint and script syntax passed. The first isolated browser run followed the lab link to /patient?tab=reports instead of keeping the homepage URL. The unchanged rerun passed the production build, emergency, request, browser, CMS, portal and 16 SEO checks. npm run check:dev returned HTTP 500 because the running process uses workspace SQLite and the incoming runtime restricts SQLite to isolated fixtures. The merged dev launcher selects Supabase. No development database switch, remote migration, team preview or live intake test was performed during conflict resolution. Existing approvals remain unchanged.

## Emergency Booking and management · 22 December 2026

Added a bilingual four-field emergency form to the hero and Emergency & General Medicine speciality. The public configuration supplies +919297933313 and the services link uses /specialities#emergency-general-medicine-rmo. Intake is independent of OPD, labs and WhatsApp. A confirmed database response shows the reference and calling guidance. Validation and uncertain failures retain input and offer calling. Identical retries within the same open modal reuse a UUID. Closing or refreshing loses the key. Existing local request mode may use live Supabase. Never send test patients there. Restricted preview requests are simulated.

POST /api/emergency and staff-only POST /api/admin/emergency use the new supabase/20261222_emergency.sql migration. See docs/emergency.md for the file inventory, setup and review commands. No remote migration ran. No role was elevated. Grant emergency.view for hospital-wide queue access and add emergency.manage for responders or emergency.settings for routing administrators. The migration enables RLS, transactional activity logging, explicit acknowledgement, revision checks, configurable visual reminders, a counter-only Realtime signal and a disabled outbox. No automatic WhatsApp or escalation worker runs. Staff polling reconciles every 15 seconds. Sound is optional and requires browser permission.

Passed typecheck, lint, diff checks, check-communication, check-request-schema, disposable PGlite migration replay including publication and signal policy checks, anonymous access restrictions, conflicting retries, competing revisions, cancellation and resolution. The isolated production check-portals run with FH_EMERGENCY=1, FH_BROWSER, FATMA_LOCAL_REVIEW=1 and FH_SEO=1 passed including emergency intake, offline/database failure, lost-response retry, duplicate prevention, authorization, queue search, alerts, assignment, contact outcomes, history, logout, OPD, labs, admission, manual communication, CMS, authentication and SEO. First browser run exercised polling without Realtime. Final run used a simulated WebSocket for duplicate signals and reconnect. Edge checked the form, success and review at 320/390/768/1024/1440. Synthetic screenshots are in .verification-screenshots/emergency/ (form.png, success.png, dashboard.png, review.png).

Read-only local and restricted team browser checks passed for both emergency entry points and initial form widths. Team admin routes were denied and the tunnel stopped. Final spacing and staff refinements were verified in the isolated build. npm run check:dev with team URL still stopped at the existing local missing IVF marker. The prior appointment suggestion implementation remains divergent as recorded below. No changes to those chips, doctor publication, CMS approvals, existing WhatsApp behavior or live records. No deployment. Live Supabase Realtime, physical phones, audible playback, retention, edge abuse controls, staffing coverage, emergency number and bilingual clinical/privacy wording require hospital or staging verification before release.

## Admin manual WhatsApp popup · 22 December 2026

The shared Compose dialog in src/components/admin/Communication.tsx now uses src/lib/whatsappPopup.ts and the validated src/lib/communication.ts URL builder. Save draft, then Open WhatsApp. The click reserves a blank isolated window before the fresh permission, consent, recipient, provider, template, exact text and revision checks. Desktop requests a resizable window up to 760 × 820. Smaller or touch-first browsers and Open in New Tab use wa.me. Copy rechecks the preview. Retries keep the draft. The existing opened status represents a launch attempt. Only Confirm Message Sent records a staff attestation. No automatic send, delivery claim, provider, database, CMS, public chat or appointment workflow change. See docs/whatsapp.md for limitations and future Meta integration.

Passed npm run typecheck, npm run lint, node scripts/check-communication.mjs and isolated production scripts/check-portals.mjs with FH_BROWSER (Edge), FH_SEO=1 and FATMA_LOCAL_REVIEW=1. scripts/check-requests.mjs intercepted external navigation at 320/390/768/1024/1440, checked opener isolation, exact synthetic Hindi message and recipient, preserved portal and draft, retries, fallback, Not Yet and confirmed history. Clipboard and missing handle were simulated. Permission, consent, scheduling, booking, lab, announcement, SEO and CMS regressions passed. Initial fixture failures exposed an incomplete dynamic roster projection and a synchronous SEO runner blocking the fixture. scripts/portal-fixture.mjs now explicitly simulates unavailable dynamic roster for the legacy CMS tests and scripts/check-portals.mjs awaits SEO asynchronously. Successful dynamic roster loading is outside that test coverage.

Restricted team browser check returned 200 for home and 404 for admin communication, bookings and private requests API. Tunnel stopped. npm run check:dev still fails on the previously missing IVF homepage marker. No live Supabase submissions or real WhatsApp traffic. Browser placement, real clipboard permissions, app handoff, login, delivery and read status remain unverified. Retain hospital approval requirements for wording, contact consent, access and retention. Meta remains disabled.

## Supabase runtime and editorial transfer · 22 December 2026

- Owner authorized API verification and a protected export instead of direct PostgreSQL checks for the 12 editorial records. The two destination tables were empty. Supabase now contains 6 open career openings and 6 published blog posts. Each inserted field was compared to its source. A second dry run showed no missing IDs or slug conflicts across the 6 openings, 6 posts, 24 doctor identities and 12 departments. No transactional data or staff role assignments were changed.
- npm run dev now selects Supabase. SQLite is restricted to explicit isolated loopback fixtures and migration utilities. The original database and prior files have not been deleted. The restarted port 3000 server had no SQLite file open. Local intake uses the connected Supabase API, the team proxy blocks POSTs. The public catalog returned 11 bookable doctors. The 23-profile doctor page and consolidated checks passed locally and on the team URL. TypeScript and lint passed. No live booking, lab or authorized staff test performed.
- Run supabase/20261222_cms_access.sql manually in the development project's SQL Editor after review. The single transaction includes private tables, two CMS permission definitions, an empty private registration table, legacy roles and their initialization marker, both CMS revisions and their audit entries. No users, sessions, role assignments, medical records, leads or storage buckets. Tested against disposable PostgreSQL 18 twice and with a deliberate conflict. The file does not touch the transferred blogs or jobs.
- Private hms is outside PostgREST (HTTP 406). The checkout still lacks SUPABASE_DB_URL. The direct connection is needed for the private CMS and legacy patient services after running SQL. Keep hms private. Until then prepared development review copy is visible, and private CMS operations are unavailable. No claim of end-to-end completion.

## Supabase cutover preparation · 22 December 2026

- The owner confirmed that the existing Supabase project is development-only. Reuse it. Approval covers the six missing bundled openings and six blog posts in their existing open/published states, creation of the private hms schema and base tables if missing, the private registration table and the two CMS permission definitions. Direct PostgreSQL verification and a protected destination backup must precede execution. No approval for assigning roles, migrating other records, transferring leads, creating buckets or changing storage policies. No remote writes or synthetic submissions were performed.
- Next.js loaded only .env on disk. SUPABASE_DB_URL remained unavailable after restart, including outside the sandbox. No live TLS, pooler, private catalog, effective privilege, trigger, RLS or destination conflict conclusions can be drawn. Never paste credentials into chat or logs. The protected backup in .hms/pre-supabase-430v95tc contains a consistent SQLite snapshot (integrity_check ok) and 20 private portraits. Preserve that directory outside version control.
- The REST catalog dry run matched all 12 department and 24 doctor IDs and slugs. Six openings and six blogs were absent with no identity collisions. scripts/seed-supabase.mjs defaults to comparison. scripts/supabase.mjs and the db:prepare and db:import npm commands default to reconciliation only. The source scan found 1 setting, 6 legacy roles, 2 revisions, 2 audit rows and no media. The operational lead, accounts, sessions, attempts and credential material are excluded. Legacy role names stay in hms.roles. Never run the content apply path without separate approval of the destination comparison.
- The interim npm run dev launcher retains workspace SQLite for existing review content and warns about disabled submissions. Neither preview can generate simulated success references. Until cutover, form POSTs return HTTP 503 with no reference. The team proxy discards submissions before forwarding. Both previews passed the four empty-form checks and public parity checks after restart. The localhost and tunnel refresh probes took median 103 ms and 113 ms across five requests during compilation. Visible-tab checks now run every 15 seconds and on return to the tab with interaction safeguards.
- Staged PostgreSQL paths use operational tables for blogs, jobs, events, doctors, requests and permission-scoped grouped metrics. Editorial visibility stays independent. Registration DDL and permissions in supabase/20261222_cms_access.sql remain unapplied. No registration data, role grants or storage buckets were created. New managed portraits have a private storage integration awaiting bucket configuration. Existing static photos and legacy report authorization remain intact. Archived and draft announcement files now require staff authorization.
- TypeScript, ESLint, production fixture build, portal, request, communication, announcement lifecycle and private attachment checks passed. SEO passed for 18 entries. Anonymous Chrome passed locally and through the restricted proxy. No live end-to-end references, authenticated admin retrieval, actual database restart persistence or zero-SQLite runtime verification yet. The new team URL is temporary. Repeat npm run check:dev -- <current-team-url> after switching. No commits, pushes or deployments.

## Supabase architecture audit and approval gate · 22 December 2026

- Supabase PostgreSQL is the intended authoritative backend after an approved migration and verified cutover. The preceding SQLite review configuration describes the current behaviour only. No runtime configuration, schemas, permissions, accounts or records were changed in this audit. Do not enable live intake on this project for testing. No real notifications.
- Both localhost:3000 and the restricted team URL returned simulated=true from GET /api/enquiry. scripts/dev.mjs pins SQLite and review. With HMS_REQUEST_MODE unset, requestIntake.intake returns FH-LOCAL-REVIEW before the booking or lab insert. The team header independently forces simulation. Other enquiry and career paths short circuit on localReview. Admin request queues read Supabase. Changing the request flag alone would leave those other forms simulated and risks sending real writes to a populated project.
- Supabase Auth settings and service-side public schema metadata and aggregate reads succeeded. Existing remote counts were 4 bookings, 1 lab request, 1 enquiry, 3 communication entries, 12 activity entries, 1 active linked staff row, 1 role, 27 permissions and 27 role links. Treat as potentially live. 24 doctors, 23 active, all 11 bookable local IDs and 12 department IDs matched. Zero openings, applications, blogs, events, diagnostic overrides and storage buckets. No cms.ivf or cms.publish permission codes. No write, authenticated staff or notification test. Private hms REST selection returned 406. SUPABASE_DB_URL and optional CA are absent. Direct access, live constraints, grants, RLS, triggers and pooler remain unverified.
- Workspace SQLite quick_check passed. 1 settings row, 6 legacy roles, 1 attempt, 2 audit entries, 2 revisions (published IVF and draft FERTIVISION), 1 lead. Other tables empty. Legacy roles collide by name with the admin schema and must remain separate. Preserve files, timestamps, IDs, historical references, approval flags and the original database. The existing supabase.mjs importer requires empty targets and takes exclusive locks. Do not use it against populated destinations.
- Proposed for review only. Isolate development inside the existing project with separate private schemas and restricted credentials, no production service key, dedicated test identities and disabled outbound delivery. Confirm direct read-only catalog access before DDL. Reconcile staging by stable ID, natural keys and hashes with conflicts held for review. Keep legacy CMS and patient records private. Consolidate operations through permission-scoped repositories and disable all simulated success paths at cutover. Explicit approval required before creating isolation, migrating records or switching runtime. Browser-to-database-to-admin evidence and restart persistence are still pending.
- npm run check:dev passed against local and restricted remote previews. Anonymous dashboard, doctor and announcement admin reads returned 401. These checks establish the current baseline only.

## Public content synchronization · 22 December 2026

- The clean main checkout at 6fb6dbc already served port 3000 from this workspace with .next-dev and .hms/hospital.sqlite. The anonymous local IVF journey and FERTIVISION page were present before changes. The same request with the team header lost the review award and returned 404 on its detail route. The sharing proxy also omitted the route and its chunk. The proxy was stopped at audit time. No evidence of stale production output or a second checkout serving 3000.
- The public doctor query could override SQLite and bundled content with a Supabase roster even during local review. The newer doctor, blog, opening and event editors also targeted Supabase. Review-mode edits now use per-item revisions in the same workspace SQLite database with the existing permissions, audit and public field mapping. Untouched bundled items follow source edits. Staff authentication and patient systems remain separate. Production roster and approval rules are unchanged.
- IVF education previously depended on the first database row having ID 1. Development now uses the prepared baseline when there is no live IVF and the prepared education when missing on a visible consultation page. Explicit withdrawals win. The simulated service picker follows that view. CMS status reads use the actual live state. Only review-enabled achievements and the prepared section fallbacks are eligible for anonymous development review. The existing IVF publication and unapproved FERTIVISION draft remain the only two workspace revisions.
- CMS writes invalidate the shared layout after commit. Visible public review tabs check an opaque version every three seconds and on return to the tab, including activation and expiry. Only development serves this signal. The proxy allows announcement details, public portrait paths and the signal while keeping staff, patient, arbitrary CMS media and admin APIs blocked. The confirmed FERTIVISION photographs use public WebPs.
- Start npm run dev at the repository root on localhost:3000. Reuse that process if already running. Start npm run share from the same root for the temporary public-only URL. No cookies, login or query flags are needed. Keep production builds in .next. After edits run npm run check:dev -- <current-team-url>, typecheck, lint and the relevant portal tests. The development check now covers award links, gallery, team header, refresh endpoint, proxy restrictions and Cloudflare zone hostnames. Review flagged visibility changes against intended CMS withdrawals before changing a test.
- After restart, anonymous Chrome and rendered HTML checks passed locally and through the active tunnel for the homepage, five slides, 17 centres, 23 doctors, leadership, contact, mobile footer and social links, contextual WhatsApp, About video, awards and gallery, Ayushman and complete IVF. Verified a reversible source marker in both open tabs and simulated a changed version response to confirm refresh requests. In-memory SQLite tests covered review edits, visibility, invalidation and IVF fallback/withdrawal. No live staff writes. TypeScript, ESLint and the portal production build and suite passed with the review flag set. The booking-only fixture now explicitly models a legacy schema without team_group for its SQLite roster tests. This suite does not test a live Supabase roster. No deployment or remote database changes.

## FERTIVISION 2026 · local review · 22 December 2026

- The announcement `dr-nikhat-fatma-fertivision-2026-award` is a single unapproved local SQLite draft in the existing revisions store with a local review flag. It has no expiry or live timestamp. Its initial display date is 20 December 2026, the last day of the conference. No other revision changed. The server-only default in fertivisionDraft.ts provides the same editable starting record in a fresh review environment. A saved record, including an archive, takes precedence. Never mirror this into the legacy awards table or publish it implicitly.
- Local preview at `/announcements/dr-nikhat-fatma-fertivision-2026-award`. Public placements use the same record on `/`, `/announcements`, `/ivf`, `/about#awards`, `/doctors#dr-nikhat-fatma` and `/about/leadership`. An explicitly marked draft is visible only on development loopback without the team preview header. It is excluded from the sitemap. Normal publication requires events.publish, explicit approval, a valid schedule and a future expiry. Unpublishing or archiving clears local review. Edit via `/admin?tab=announcements&sub=updates` with events.manage.
- All ten user-supplied WebPs in public/images/fertivision-2026 were inspected and their checksums remained unchanged. The featured portrait is featured-award. The gallery uses award-stage, award-with-colleague, conference-faculty and ifs-exhibition. The photo picker references these originals and the five other provided choices. Browser images use responsive delivery, the full-screen viewer uses the original on demand. These files are static public assets, independent of announcement approval.
- Reused the existing checkout's Next process on 127.0.0.1:3000. Stopped the project sharing proxy for local-only work. No remote preview, push, deployment, migration or live staff action. Checkout was six commits behind origin/main and left on its current base.
- Local Chrome checks passed for seven routes at 320, 390, 768, 1024 and 1440px, keyboard preview navigation, Escape and focus restoration, all selected photographs, featured-only homepage loading and the five hero controls. Staff controls tested with isolated mock authentication and disposable data. Typecheck, lint, production build, check:dev, production fixture portal, CMS, announcement and 16-entry SEO tests passed. The portal test's future-date fixture now calculates tomorrow in Asia/Kolkata to match request validation after midnight. Screenshots in `.verification-screenshots/fertivision-2026/`. Approval and expiry remain pending.

## Appointment booking QA and checkout status · 22 December 2026

**Current checkout at `1ba6a1f` differs from the version tested below.** The bilingual catalogue exists in `src/data/appointmentConcerns.ts`. At this documentation update, `ProblemSuggestions.tsx` still disabled selected chips and did not reference the catalogue. The previously tested `appointmentPending` and `appointmentInstance` guards and the offline/reset tests in `scripts/check-requests.mjs` were absent. Investigate the history before reconciling implementation changes. Recheck against the dynamic doctor roster before relying on the earlier counts. This update changed documentation only. No fresh application tests were run.

### Earlier QA evidence

- Reviewed 131 bilingual pairs and tested all 33 general choices. Rebalanced the first 12, clarified wording, increased chip targets to 44px and linked the textarea to its counter and validation feedback. Fixed duplicate requests from simultaneous clicks and stale booking context on reopening during the 200 ms close animation. Both fixes passed retesting in that version.
- Local Edge verified 17 homepage service tabs, eight speciality tabs, 12 eligible departments and all 11 eligible doctors on both the homepage and directory. Cardiology, ophthalmology, blood bank, dialysis and HDU remained enquiry-only. Checks covered optional recommendations, mixed concerns, keyboard focus, pressed states, Hindi switching, manual text preservation, the 1,000-character limit and the configured emergency link.
- Disposable fixtures verified offline failure, connection reset, manual retry, one stored record after rapid clicks and exact multiline `patient_notes` including surrounding spaces in staff review. Typecheck, lint, isolated production build, schema, portal, requests, labs, permissions, CMS, announcements and 16 SEO entries passed. No live submissions, deployment or approval changes were made during QA.
- Restricted `npm run share` preview passed general booking checks at 320, 390, 768, 1024 and 1440px with images and submissions blocked. Private routes returned 404 and noindex was present. The temporary tunnel was stopped before the final rapid-reopen fix, which was verified locally.
- Nine local screenshots remain in `.verification-screenshots/booking-qa/` covering general, expanded, speciality, doctor, multiple selection, recommendation, Hindi, mobile and synthetic staff review. They document the earlier tested version.

### Outstanding checks and approvals

`npm run check:dev` stopped at the missing IVF homepage marker. The workspace SQLite database had zero IVF revisions when checked. The catalogue defaults to unpublished and the homepage requires published IVF. The team IVF route returned 404. Preserve CMS safeguards and investigate the baseline separately. Hospital approval remains pending for bilingual wording, recommendations, emergency guidance and contact details, and any IVF publication. Real screen-reader and physical phone testing, patient comprehension and connection loss after a committed write remain unverified.

## Admin Doctors management, WebP portraits & dynamic public roster · 22 December 2026

- **Schema, types & RBAC labels:** Synced `supabase/admin_schema.sql` and `src/types/adminSchema.ts` with `team_group` (`'consultant' | 'rmo' | 'intensivist'`), `highlight`, `DoctorTeamGroup`, and `doctors.view` / `doctors.manage` permission codes. Added `"Doctors"` module order (`Dashboard` → `Enquiry Messages` → `Patient Bookings` → `Doctors` → `Lab Report Requests` → `Announcements` → `Blogs` → `Access Management`), human-readable permission labels, and audit action labels (`doctor.created`, `doctor.updated`, `doctor.deleted`) in `src/lib/permissionLabels.ts`.
- **WebP portrait storage & streaming route:** Moved `sharp` (`^0.35.6`) out of `overrides` into `dependencies` in `package.json` (`package-lock.json` updated) and created server-only `src/lib/doctorImageStorage.ts` (`saveDoctorPortraitWebp` validating `<= 5 MB` PNG/JPG/JPEG/WebP/AVIF metadata, auto-orienting, cropping to `800×800` WebP inside `DOCTOR_IMAGES_DIR` / `public/images/assets/doctor/`, returning `/api/doctor-images/<filename>`; `deleteDoctorPortraitFile` verifying strict path safety and zero remaining `public.doctors` references before unlinking). Added `GET /api/doctor-images/[filename]` in `src/app/api/doctor-images/[filename]/route.ts` with `Cache-Control: public, max-age=31536000, immutable`, plus `DOCTOR_IMAGES_DIR=` in `.env.example`.
- **Admin Doctors API, UI & Option A Archive Lock:** Built `src/app/api/admin/doctors/route.ts` (`GET`, `POST`, `PATCH`, `DELETE`) gated by `getCurrentStaffActor()` (`doctors.view` / `doctors.manage`), validating bookable departments, enforcing Option A archive protection (`403` on `PATCH` and `DELETE` for `dr-sumit-kumar` and excluding it from new slug generation), rolling back newly created WebP files on DB errors, returning `409` delete protection when linked to `patient_bookings` or `blogs`, writing `activity_logs`, and calling `revalidatePath` on `/`, `/doctors`, `/about`, `/about/leadership`, and `/blogs`. Built `src/components/admin/DoctorsConsole.tsx` with KPI summary cards, filters, add/edit modal with WebP preview/upload, single-line `whitespace-nowrap shrink-0` `Edit`/`Show`/`Hide`/`Delete` buttons (`min-w-[920px]` table, `min-w-[210px]` `Actions` column), and Option A lock UI (`Edit`, `Show`, `Delete` disabled on `dr-sumit-kumar` with tooltip and subtitle `"Archived legacy record — protected until hospital confirmation"`). Wired **`Doctors`** (`?tab=doctors`) directly below `Patient Bookings` in `src/components/admin/AdminWorkspace.tsx`.
- **Dynamic public doctors:** Created `src/lib/publicDoctors.ts` (`getDynamicPublicDoctors()` using `noStore()` and dynamic `supabaseAdmin` import with bundled `hospitalData.ts` fallback) wired through `published()` in `src/lib/store.ts` and `src/app/layout.tsx`. Widened `Doctor.role` to `string` in `src/data/hospitalData.ts` and enabled `unoptimized={doctor.image.startsWith("/api/")}` in `DoctorsPageClient.tsx`, `DoctorsDirectory.tsx`, `MedicalLeadership.tsx`, and `BlogDetailClient.tsx`.
- **Current working tree & verification:** Uncommitted edits cover `.env.example`, `memory.md`, `next-env.d.ts`, `package.json`, `package-lock.json`, `supabase/admin_schema.sql`, `src/types/adminSchema.ts`, `src/data/hospitalData.ts`, `src/lib/permissionLabels.ts`, `src/lib/store.ts`, `src/app/layout.tsx`, `src/components/admin/AdminWorkspace.tsx`, `DoctorsPageClient.tsx`, `DoctorsDirectory.tsx`, `MedicalLeadership.tsx`, `BlogDetailClient.tsx`, plus new files `src/lib/doctorImageStorage.ts`, `src/lib/publicDoctors.ts`, `src/app/api/doctor-images/[filename]/route.ts`, `src/app/api/admin/doctors/route.ts`, and `src/components/admin/DoctorsConsole.tsx`. After the final Option A & `Actions` button wrap edits, `npm run typecheck` and `npm run lint` both exited `0`; prior to those final two edits, `npm run build` exited `0` and `sharp` `800×800` WebP conversion passed on an existing portrait. Live browser verification, `npm run check:dev`, and live Supabase insert/update/delete tests against the 24 `public.doctors` rows have not yet been run.

## Repository-wide crawl and memory completion · 22 December 2026

Actual repository review: 303 tracked files are present (AGENTS/root: 15, docs: 4, public: 99, scripts: 14, src: 166, supabase: 5). `git status --short --branch` was clean on `main`, with no modified or untracked tracked-work changes. The ignored workspace runtime remains separate: `.hms/`, `.next-dev/`, `.next/`, `.env*`, screenshots and comparison archives are excluded and must not be treated as source or release content.

### Newly recorded implementation files

- Communication implementation: `src/lib/communication.ts`, `src/lib/communicationProviders.ts`, `src/lib/communicationService.ts`, `src/components/admin/Communication.tsx`, `src/components/admin/requestApi.ts`, and `src/lib/permissionLabels.ts`. The manual WhatsApp compose/preview flow is consent-gated and provider-specific; only click-to-chat is enabled, with no live Meta send.
- Request implementation: `src/lib/requestRepository.ts` complements the already recorded request intake, queue and catalog modules. `src/components/modals/ProblemSuggestions.tsx` provides bilingual contextual appointment reasons, and the draft text stays within the 1000-character/`patient_notes` contract.
- OTP/demo implementation: `src/app/dev/otp/page.tsx` and `src/app/dev/otp/Demo.tsx` are development-only. The demo creates no session or server OTP record.
- Verification scripts: `scripts/check-announcements.mjs`, `scripts/check-communication.mjs`, `scripts/check-development.mjs`, `scripts/check-otp-demo.mjs`, `scripts/check-request-schema.cjs`, and `scripts/check-requests.mjs` are covered by the existing portal/request/WhatsApp commands. These are disposable/in-isolation checks unless a running environment is explicitly supplied.

### Environment and startup verification inventory

- Root process: `scripts/dev.mjs` starts Next at `127.0.0.1:3000` with `FATMA_LOCAL_REVIEW=1`, `HMS_DATABASE=sqlite`, `HMS_DIR=.hms`, and the loopback `SITE_URL`.
- Restricted team proxy: `scripts/share.mjs` requires the review noindex on localhost:3000, allows only public route/page allowlists and public assets, rejects private/admin/API routes, and only carries public request-form submissions to the local preview. It watches source and image edits and refreshes team previews.
- Development baseline: `scripts/check-development.mjs` fetches real local/team HTML and confirms noindex/preview safeguards, route markers, public content, 23 doctor cards, SEO-visible pages and private-route denials. It does not seed or publish content.
- App configuration: `next.config.mjs` separates `.next-dev` from `.next`, sets private/noindex headers for staff/patient/private APIs, redirects legacy portal URLs, and rejects local review artifacts during production builds.
- Middleware: `src/middleware.ts` refreshes Supabase sessions and adds the development noindex header from `src/lib/localReview.ts`.
- Environment contract: `.env.example` documents Supabase Auth keys, server-only HMS/request keys, `HMS_REQUEST_MODE`, WhatsApp provider settings, local OTP demo and future Meta/SMS secret names. Secret values must stay server-only and out of logs.

### Current repository state

- There are no pending source edits in this checkout. This crawl added memory documentation only; no implementation, migration, publication, approval or database state was changed.
- No new runtime, browser or remote verification was run for this documentation update. Existing verification and pending-approval claims above remain as recorded and must not be represented as fresh evidence.

## Live appointment and lab intake · 21 December 2026

This checkout now sets HMS_REQUEST_MODE=supabase in the ignored .env. Direct localhost appointment and lab submissions persist to configured Supabase. Never submit test records on this server. Shared team preview requests and unrelated local forms still simulate. Previous simulated receipts have no database records. Dashboard and queues use separate permission-scoped status counts refreshed on focus and every 30 seconds while visible.

Verified local live banners with POST blocked, team header simulation via GET, read-only Supabase counts, TypeScript, lint, isolated production build, dashboard totals and filtering, request workflows, announcements and 16 SEO entries. No live insert or authenticated live browser check performed. check:dev still fails on missing IVF homepage content. Team tunnel and pending hospital approvals remain unverified.

## Appointment problem suggestions · 21 December 2026

The appointment form offers bilingual reasons based on the selected service and general symptoms from hospital content. Multiple choices append to the editable problem text. Language changes preserve the entered text. The existing 1000-character limit and patient_notes storage apply. Hospital wording review remains pending.

TypeScript, ESLint, local Edge at five widths, isolated production build, portal suite and 16 SEO entries passed. A synthetic mixed-language submission matched the booking reference and description in both the staff list and Review. Configured Supabase aggregate reads succeeded. No remote writes or live staff login were tested. Development review receipts are simulated. The local check:dev baseline still stops at the missing IVF homepage section. Team preview was not tested.

## Windows development startup · 21 December 2026

The dev command now uses scripts/dev.mjs to pass review settings directly to Next on all platforms. Windows npm.cmd run dev started on 127.0.0.1:3000, homepage HTTP 200 and review noindex passed. Launcher ESLint passed. npm.cmd run check:dev stopped at missing homepage IVF content. The workspace SQLite revisions table has zero IVF entries. No CMS data or approvals were changed. Team preview was not tested.

## Merge verification · 21 December 2026

Kept both branches’ history, Communication and Announcements → Updates in the admin workspace. Typecheck, targeted ESLint, isolated production build, portal and Chromium request flows, announcement lifecycle and 16 SEO entries passed. The existing localhost server lacked the required noindex header, so check:dev failed its review safeguard. Team preview remains unverified. Existing approval requirements are unchanged.

## WhatsApp communication and patient request updates · 21 December 2026

- See [WhatsApp setup and tests](docs/whatsapp.md). Apply supabase/20261221_whatsapp.sql after the request migration on an approved staging project before using messaging. No remote migration, seed, deployment or message was performed.
- Staff use Review → Send WhatsApp or /admin?tab=communication. The default click-to-chat adapter needs no Meta credentials. Queue read plus update permission, assignment scope, and a single required request contact consent apply. History records metadata only. Opening, staff-confirmed sending and report release remain distinct.
- WhatsApp preview now offers Confirm appointment or Reschedule appointment before drafting for staff with bookings.confirm. It saves changes via the existing revision-checked update action and reloads messagePreview. Dates and times use IST. No SQL changes are needed for this addition.
- Templates use confirmed schedules and exclude medical fields. Staff can select a language, add a name and edit the closing within listed phrases. The mock provider is disabled in production. Meta configuration and transport contracts exist but sending, webhook processing, queue workers and the Supabase SMS hook are pending. The loopback-only OTP demo requires development and ENABLE_LOCAL_OTP_DEMO=true and creates no session.
- The shared request dialog handles lab links and the anonymous legacy entry. Custom tests use other_test with service_id other, maximum 150. New lab requests omit patient_notes. Staff can filter custom tests and booking doctors.
- Passed typecheck, lint, production build, provider tests, disposable PostgreSQL migrations and grants, isolated portal/API and browser checks, 15 SEO entries and the sessionless OTP browser test. Synthetic WhatsApp navigation was intercepted. Live device handoff, real Supabase writes, recipient approvals and Meta integration remain unverified.

## Main branch integration — 21 December 2026

Merged the lab request changes from ca8192f with the announcement dashboard and unified review workflow in 17b954a. The lab form supports a custom test name with server validation, omits appointment notes and distinguishes a simulated receipt from a real submission. Both announcement and lab regression cases run in check-portals. TypeScript, ESLint, production fixture build, portal and SEO checks, local/team parity and both Chrome lab modals passed. Only localhost received a synthetic preview submission. Existing approval and release requirements remain unchanged.

## Unified development and regression checks — 21 December 2026

This entry supersedes all earlier startup, snapshot, temporary sync and preview instructions. Older entries remain as history.

### Current workflow

- Read this file and inspect tracked and untracked work before feature changes. Keep this checkout as the only development source. Use `npm run dev` at http://localhost:3000. The command pins 127.0.0.1, port 3000, FATMA_LOCAL_REVIEW=1, HMS_DATABASE=sqlite, HMS_DIR=.hms and the localhost SITE_URL. The existing workspace database is `.hms/hospital.sqlite`. Preserve it. No seeding, manual publishing, extra review port or query string is needed for the prepared public sections.
- Run `npm run share` in the same checkout to share the public review. It checks the review response and forwards the allowed routes to 127.0.0.1:3000. The proxy watches source and image edits for refresh. The HTTPS address is temporary and changes on tunnel restart. Never point a tunnel directly at Next. The old port 3187 server and three-file mirror were stopped. No source copy or secondary database participates in development.
- After feature changes use `npm run check:dev -- <team-url>` to test local and team HTML, the public service picker and remote denials. Without a URL the check runs locally. This is a baseline for the current review catalog. Investigate deliberate CMS changes before changing expectations. Also run targeted browser checks, typecheck and lint. For production isolation, use `FATMA_LOCAL_REVIEW=1 FH_SEO=1 node scripts/check-portals.mjs`. Its temporary production build, mock staff and databases are disposable tests only. Update these notes with evidence and pending items. See AGENTS.md.
- Public review request forms use simulated responses. Appointment and lab forms now use the local catalog, validate selections and return an explicit preview receipt without remote writes. Admin authentication and staff operations still use configured services. Do not enter real patient details. The proxy permits the public request form chunk and service picker, with no credential forwarding. Admin, patient and private APIs stay blocked.

### Cause and preservation

- Commit 8927608 changed the startup script to plain next dev. The old port 3000 process listened on all interfaces without the review flag. Its /ivf returned 200 with the published consultation and support cards only. The separate team source copy had zero revisions and returned 404 for IVF. Its watcher mirrored only three announcement files. No missing IVF component or stale build was found. Production and development output remain separate in .next and .next-dev.
- The workspace still has one revision, the local published IVF introduction (id 1) with no education approval. The existing guarded overlay supplies the prepared education against that baseline only. The award and Ayushman review copy have no live revisions. No CMS publication or approval was changed. Portrait defaults now follow the same development-only gate, including when SQLite is selected in a production build. Clinical education approval, Ayushman participation and copy, award evidence and attribution, unapproved team profiles, contact ownership, social destinations and actual request infrastructure remain pending as applicable.

### Verification

- Two main-server starts and fresh Chrome contexts on local and restricted HTTPS passed. Five hero images loaded, 17 centres, 23 doctor cards, management and clinical support, About video before the welcome text, Corona Warrior recognition, Ayushman, Contact and Patient Follow-up Desk were present. Checked mobile footer groups, Facebook, Instagram and LinkedIn links, visible pending YouTube icon, and general, doctor, speciality, IVF and Ayushman WhatsApp message destinations without sending messages. YouTube channel URL is still unset.
- /ivf showed the hero, two Book a Consultation buttons opening the selected IVF service, three support cards, What is IVF, the journey with four loaded illustrations, associated-centre notice, five operable FAQs and final consultation section. No horizontal overflow at 320, 390, 768, 1024 and 1440px.
- Announcements page empty state and automatically hidden strip are expected with zero notices. The local-only synthetic examples remain optional tests. Announcement dashboard and public UI files matched the previously browser-tested implementation. Staff path is /admin?tab=announcements&sub=updates. Anonymous login redirect, API denial and fixture-backed CMS lifecycle passed. No live staff login or remote database mutation.
- Local and HTTPS content comparison, simulated local IVF request, TypeScript, ESLint, production-mode fixture build, portal and request regressions, approval isolation and 16 production-fixture SEO entries passed. The final process audit showed one loopback Next dev server, the workspace proxy and Cloudflare tunnel. No deployment.

## Announcement interface refinement - 21 December 2026

- Homepage strip keeps its original placement, eligibility and manual controls. The teal label, two-line mobile title and View All link are in AnnouncementViews.tsx. Use `/?samples=1` on localhost to see examples.
- Admin → Announcements → Updates opens a dashboard in UpdatesEditor.tsx. Total includes archived and expired records. Counts use the full CMS response and IST schedule boundaries. Search, category and status filters affect the list only. New Announcement and Edit open the existing form. Preview and permission-aware publication actions are available per row. Removed the redundant mobile filter and added sticky-header clearance for focused controls.
- Chrome checks at 320, 390, 768, 1024 and 1440px showed no horizontal overflow or header/tab overlap. Sample strip height was 78px on narrow screens and 45px from 768px. Verified filters, preview, draft, scheduled and active publication, unpublish and archive using the local staff fixture. TypeScript and ESLint passed.
- Supersedes the previous temporary preview sync note for these three UI files. A session-only watcher at `/tmp/fh-announce-tools/sync.mjs` mirrors AnnouncementViews.tsx, AdminWorkspace.tsx and UpdatesEditor.tsx to the existing isolated port 3187 review copy. Verified the revised homepage bundle through the existing HTTPS tunnel. Admin remains private and samples stay local. No API, schema, permissions or dependency changes.

## Announcements & Updates - 21 December 2026

- Public listing at `/announcements` linked from About Us, footer and sitemap. The homepage shows up to three eligible homepage notices between navigation and hero. Review only on development loopback with `/?samples=1` and `/announcements?samples=1`. Samples are in memory, excluded from team preview and production.
- Admin → Announcements → Updates at `/admin?tab=announcements&sub=updates`. Staff need `events.manage` and additionally `events.publish` to publish or change a published item. The same-origin API at `/api/admin/announcements` appends revision-checked snapshots under announcement:<uuid> and audit entries. The latest record determines visibility independently of the legacy section live flag. Requires persistent HMS storage in addition to Supabase staff auth. Attachments use public HMS media URLs even after withdrawal. Use only public materials.
- Request-cached retrieval in announcementStore.ts reads the latest revision per notice. Published start inclusive, expiry exclusive in IST on the next page request. Pinned first, then priority, ascending display order and newest start. No polling or scheduled jobs. Images are converted to WebP on upload. PDFs download as attachments.
- TypeScript, lint, production build, check-portals including check-announcements and FH_SEO=1 (16 entries) passed. Chrome verified public layouts and controls at 320, 390, 768, 1024 and 1440px and the editor lifecycle against isolated local staff and SQLite fixtures. No live staff writes or remote database changes.
- Primary development remained on port 3000. No active tunnel was found. The replacement restricted share used a temporary source copy on loopback 3187 with isolated review data and simulated forms. Public routes returned 200 and admin routes 404. The temporary copy does not follow subsequent edits. The repository share script allowlists /announcements and expects a noindex review server on port 3000.

## Patient booking and lab report requests - 21 December 2026

This update supersedes the baseline scan below. See [patient request documentation](docs/patient-requests.md) for the CTA inventory, diagnostic evidence, API contract, permissions, transition rules, file list, verification and release procedure.

- Public appointments and lab requests use `src/components/modals/RequestForm.tsx`, the shared catalog in `src/lib/requests.ts`, and GET/POST `/api/enquiry`. Server validation and inserts are in `requestIntake.ts`. The authenticated legacy report view and protected download route remain separate. Anonymous `/patient?tab=reports` now shows the bilingual request form.
- General booking retains preferred date, original slots and eligible doctor selection. Selected services or profiles omit preferences. The required description is saved in patient_notes. The receipt is a request reference. Hospital staff assign and confirm a separate schedule.
- The staff queues live at `/admin?tab=bookings` and `/admin?tab=lab-reports`. RequestQueue and POST `/api/admin/requests` use requestRepository for scoped lists, metrics, history, catalog controls and revision-checked edits. Lab verification and delivery are separate staff actions. No provider sends messages or files.
- Release blocked pending authorization. Supabase metadata showed the old required fields, no lab request table, and empty doctor and department tables. Review and apply `supabase/20261221_requests.sql` on staging first. The booking-only dry run identified 12 departments and 24 doctor records including inactive profiles. Eleven doctors have bundled online eligibility. Confirm approved clinical content, privacy and consent, seed selection and assigned roles before live use.
- Local checks passed for typecheck, lint, production build, portal regressions, role isolation, CMS publication, five Chromium widths, 15 SEO entries and a disposable PostgreSQL migration. See `.verification-screenshots/requests/`. The HTTP fixture and PostgreSQL checks ran separately with synthetic data. No live patient submission, database mutation, push, deployment or notification.

## Repository snapshot before request implementation - 21 December 2026

This historical inventory describes the original tree and startup commands. Earlier entries below record previous implementations and test runs. The scan covered all 270 tracked files at commit `8927608`, including 145 under `src/` and 99 public assets. It did not exercise a running site or query live databases.

### Running the site

- Next.js 15.5.29 App Router, React 19, TypeScript and Tailwind CSS 3. Install from the lockfile with `npm ci`. Run `npm run dev -- --hostname 127.0.0.1 --port 3000` for loopback access. Plain `npm run dev` runs `next dev` without a host or port override.
- There is no `npm run review` script. The local review flag in `src/lib/localReview.ts` requires development mode, `FATMA_LOCAL_REVIEW=1`, `HMS_DATABASE=sqlite` and neither `NETLIFY` nor `SITE_ID` set.
- Run `npm run typecheck`, `npm run lint` and `npm run build` for code checks. Use `npm start` after building. Development writes to `.next-dev/` and production to `.next/`. Keep review screenshots and test assets outside `public/` because the build checks for them.

### Where to make changes

- Public pages share `src/app/layout.tsx` and `globals.css`. Start with `src/app/page.tsx` for homepage composition, `src/components/layout/` for navigation and footer, and `src/data/hospitalData.ts` for bundled content. Check `src/lib/store.ts` for CMS overrides. Search metadata spans `src/lib/seo.ts`, `StructuredData.tsx`, `robots.ts` and `sitemap.ts`.
- Trace enquiries from `ContactPageClient.tsx`, `CallbackBanner.tsx` and `ModalForms.tsx` through `/api/enquiry`, `contactEnquiries.ts` and `adminRepository.ts` to `EnquiriesConsole.tsx`.
- Staff use `/admin`. The `/staff` page checks the current actor and redirects to `/admin` or `/admin/login`. Follow `src/middleware.ts` for Supabase session refresh, `adminAuth.ts` for actor lookup, `AdminWorkspace.tsx` for tabs and `adminRepository.ts` for permissions and mutations. Compare `src/types/adminSchema.ts` with `supabase/admin_schema.sql` and `admin_grants.sql` when changing access.
- The patient page renders `src/components/Portal.tsx`. Temporary redirects in `next.config.mjs` map `/portal/patient` to `/patient` and `/portal/admin` to `/admin`.
- Check `src/lib/database.ts` separately from Supabase Auth. HMS storage uses PostgreSQL for `HMS_DATABASE=supabase` and supports local SQLite under `HMS_DIR` (default `.hms/`). Netlify functions enter public-only mode without the Supabase database selection and URL. See `docs/supabase.md` and `supabase/hms.sql` before running database scripts.

### 20 page patterns and 10 API handlers

`/about/leadership`, `/about`, `/admin/login`, `/admin`, `/admin/preview/[view]`, `/ayushman-bharat`, `/blogs/[slug]`, `/blogs`, `/careers`, `/contact`, `/doctors`, `/gallery`, `/ivf`, `/`, `/patient`, `/privacy`, `/specialities`, `/staff`, `/staff/preview/awards`, `/terms`

| Endpoint | Methods |
| --- | --- |
| `/api/admin/ayushman` | GET, POST |
| `/api/admin/ivf` | GET, POST |
| `/api/admin` | GET, POST |
| `/api/admin/session` | GET |
| `/api/admin/signout` | POST |
| `/api/enquiry` | POST |
| `/api/media/[id]` | GET |
| `/api/portal` | POST |
| `/api/portraits/[id]` | GET |
| `/api/report/[id]` | GET |

<details>
<summary>All tracked files grouped by directory</summary>

Counts include only files directly in each directory. Local secrets (`.env`), database state (`.hms/`), Git internals, installed packages and generated build directories are excluded.

```text
.  (14)  .env.example, .gitignore, README.md, eslint.config.mjs, global.d.ts, memory.md, netlify.toml, next-env.d.ts, next.config.mjs, package-lock.json, package.json, postcss.config.js, tailwind.config.ts, tsconfig.json
docs  (2)  fatma_hospital_master_project_development_specification.md, supabase.md
public/images  (9)  Fatma_Hospital.webp, fatma-consultation.png, fatma_hospital_front.png, fatma_hospital_front.webp, fatma_hospital_logo.png, fatma_hospital_logo.webp, fatma_logo.png, fatma_logo.webp, google-maps-attribution.svg
public/images/assets/cashless&tpa_empanelment  (12)  Medsave_health_Insurance_TPA.webp, aditya_birla_health_insurance.webp, ayushman_card.webp, care_health_insurance.webp, family_health_plan_tpa.webp, manipal_signa.webp, mdindia.webp, medi_assist_insurance.webp, nivabupa.webp, rakshatpa.webp, reliance_general_insurance.webp, sbi_genral.webp
public/images/assets/centres-of-excellence  (24)  Anesthesiology.webp, Compassionate Cardiology Care Team-2.png, Compassionate Care in the HDU-5.png, Modern Blood Bank Laboratory-3.png, Modern Dialysis Care in a Bright Clinic-4.png, Modern Ophthalmology Eye Examination-1.png, Nephrology.webp, Paediatric_and_neonatology.webp, blood-bank.webp, cardiology.webp, dentistry_and_critical_care.webp, diagnostic_and_laboratory_no_title.webp, dialysis.webp, emergency_and_general_medicine-1.webp, general_and_internal_medicine_1.webp, general_and_specialist_care.webp, general_laparoscopic_surgery_urology-1.webp, hdu.webp, neurosurgery_1.webp, obstetrics_and_gynaecology_1.webp, ophthalmology.webp, oral_and_maxillofacial_surgery.webp, orthopedics_and_trauma.webp, our_spaciality.webp
public/images/assets/doctor  (12)  dr_akhalaquar_rahman.png, dr_amitabh_chakravarti.png, dr_manoj_gupta.png, dr_md_tanweer_alam.png, dr_nikhat_fatma.png, dr_nikhil_arya.png, dr_nishit_anand.png, dr_om_prakash_bharti.png, dr_rajeev_kumar.png, dr_shayam_kishor.png, dr_sp_jha.png, dr_sumit_kumar.png
public/images/blogs  (12)  5-golden-rules-for-normal-delivery.png, 5-golden-rules-for-normal-delivery.webp, 7-major-body-changes-during-pregnancy.png, 7-major-body-changes-during-pregnancy.webp, constipation-and-piles-prevention.png, constipation-and-piles-prevention.webp, kidney-and-gallbladder-stones-minimally-invasive-care.png, kidney-and-gallbladder-stones-minimally-invasive-care.webp, pregnancy-dos-and-donts-guide.png, pregnancy-dos-and-donts-guide.webp, understanding-hernia-laparoscopic-repair.png, understanding-hernia-laparoscopic-repair.webp
public/images/home_hero  (6)  Fatma Hospital Entrance and Ambulance.png, fatma-hospital-consultation-hero.webp, fatma-hospital-entrance.webp, fatma-hospital-happy-journey-home.webp, fatma-hospital-hero-smile.webp, fatma-hospital-infrastructure.webp
public/images/hospital_gallery  (20)  consultation-registration-area.webp, ct-scan-room.webp, diagnostic-laboratory.webp, eye-examination-room.webp, general-ward.webp, hospital-corridor.webp, hospital-general-ward.webp, hospital-icu-1.webp, hospital-nicu-1.webp, hospital-nicu-2.webp, hospital-patient-room.webp, hospital-pharmacy.webp, hospital-reception-1.webp, hospital-reception-2.webp, hospital-reception-team.webp, hospital-staff-area.webp, hospital-waiting-area.webp, oxygen-supply-area.webp, radiology-workstation.webp, xray-room.webp
public/images/ivf  (4)  consultation.svg, development.svg, follow-up.svg, plan.svg
scripts  (7)  check-portals.mjs, check-seo.mjs, portal-fixture.mjs, seed-supabase.mjs, setup-admin.mjs, share.mjs, supabase.mjs
src/app/about/leadership  (1)  page.tsx
src/app/about  (1)  page.tsx
src/app/admin/login  (1)  page.tsx
src/app/admin  (1)  page.tsx
src/app/admin/preview/[view]  (1)  page.tsx
src/app/api/admin/ayushman  (1)  route.ts
src/app/api/admin/ivf  (1)  route.ts
src/app/api/admin  (1)  route.ts
src/app/api/admin/session  (1)  route.ts
src/app/api/admin/signout  (1)  route.ts
src/app/api/enquiry  (1)  route.ts
src/app/api/media/[id]  (1)  route.ts
src/app/api/portal  (1)  route.ts
src/app/api/portraits/[id]  (1)  route.ts
src/app/api/report/[id]  (1)  route.ts
src/app/ayushman-bharat  (1)  page.tsx
src/app/blogs/[slug]  (1)  page.tsx
src/app/blogs  (1)  page.tsx
src/app/careers  (1)  page.tsx
src/app/contact  (1)  page.tsx
src/app/doctors  (2)  loading.tsx, page.tsx
src/app/gallery  (1)  page.tsx
src/app  (5)  globals.css, layout.tsx, page.tsx, robots.ts, sitemap.ts
src/app/ivf  (1)  page.tsx
src/app/patient  (1)  page.tsx
src/app/privacy  (1)  page.tsx
src/app/specialities  (2)  layout.tsx, page.tsx
src/app/staff  (1)  page.tsx
src/app/staff/preview/awards  (1)  page.tsx
src/app/terms  (1)  page.tsx
src/components  (5)  Campaign.tsx, Editor.tsx, Portal.tsx, StructuredData.tsx, portal.css
src/components/about  (6)  AppointmentCta.tsx, HospitalContent.tsx, HospitalVideo.tsx, IvfEducation.tsx, MedicalLeadership.tsx, TeamSection.tsx
src/components/admin  (9)  AdminLoginForm.tsx, AdminWorkspace.tsx, CampaignEditor.tsx, EnquiriesConsole.tsx, InviteUserModal.tsx, IvfEditor.tsx, RolesPermissionsConsole.tsx, StaffDirectoryConsole.tsx, accessUtils.ts
src/components/blogs  (5)  BlogArticleCard.tsx, BlogDetailClient.tsx, BlogsPageClient.tsx, blogPostUtils.ts, blogTypes.ts
src/components/careers  (1)  CareersPageClient.tsx
src/components/contact  (1)  ContactPageClient.tsx
src/components/doctors  (1)  DoctorsPageClient.tsx
src/components/gallery  (3)  GalleryBrowser.tsx, GalleryImageCard.tsx, GalleryLightbox.tsx
src/components/home  (13)  AboutTrustSection.tsx, CallbackBanner.tsx, CentresOfExcellence.tsx, DoctorsDirectory.tsx, FaqSection.tsx, HealthBlogPreview.tsx, HealthPackages.tsx, HeroCarousel.tsx, HeroSection.tsx, HospitalGallery.tsx, HospitalStatsBar.tsx, InsuranceAndTPA.tsx, TestimonialsAndTPA.tsx
src/components/layout  (7)  BrandEmblem.tsx, Footer.tsx, Navbar.tsx, PublicContactScope.tsx, PublicNavigation.tsx, TopUtilityBar.tsx, UtilityBar.tsx
src/components/legal  (1)  LegalPageShell.tsx
src/components/modals  (2)  HmsModals.tsx, ModalForms.tsx
src/components/portal/admin  (4)  AdminDashboard.tsx, AdminSections.tsx, adminDashboardData.ts, permissions.ts
src/components/portal/patient  (2)  PatientDashboard.tsx, patientDashboardData.ts
src/components/staff  (3)  StaffDashboard.tsx, StaffPanels.tsx, staffDemoData.ts
src/components/ui  (7)  CarouselControls.tsx, DepartmentBanner.tsx, EnquiryFallback.tsx, MotionPrimitives.tsx, PageHero.tsx, ReviewRating.tsx, departmentIcons.ts
src/data  (1)  hospitalData.ts
src/lib  (32)  adminAuth.ts, adminRepository.ts, awardDraft.ts, awardMedia.ts, awards.ts, ayushman.ts, campaignStore.ts, catalog.ts, centreHref.ts, connection.d.mts, connection.mjs, contactEnquiries.ts, contacts.ts, database.ts, doctorServices.ts, enquiry.ts, feedback.ts, hospitalVideo.ts, ivf.ts, ivfDraft.ts, ivfEducation.ts, localPortraits.ts, localReview.ts, portraitReview.ts, seo.ts, site-context.tsx, store.ts, teamDefaults.ts, teamProfiles.ts, useWhatsApp.ts, validate.ts, whatsapp.ts
src/lib/supabase  (4)  admin.ts, client.ts, middleware.ts, server.ts
src  (1)  middleware.ts
src/types  (1)  adminSchema.ts
supabase  (3)  admin_grants.sql, admin_schema.sql, hms.sql
```

</details>

## RBAC Roles, Permissions & Staff Directory redesign · 20 December 2026

- Upgraded `/admin` sidebar Access Management (`src/components/admin/AdminWorkspace.tsx`) into an expandable menu group (`Staff & User Directory` at `?tab=access&sub=users`, `Roles & Permissions` at `?tab=access&sub=roles`) with `Admin > <Section>` breadcrumb, `pt-7 scroll-mt-20` top spacing, `Access Restricted` notice/redirect for unauthorized `?tab=`/`?sub=` deep links, and unified `/staff` redirect (`src/app/staff/page.tsx` -> `/admin` or `/admin/login`).
- Built `src/components/admin/RolesPermissionsConsole.tsx` (`?tab=access&sub=roles`) with a Deep Navy-to-Medical-Teal RBAC hero banner, 4 KPI cards (`Configured Roles`, `Assigned Members`, `Custom Hospital Roles`, `Protected System Modules`), 4 sub-tabs (`Roles Catalog`, `User Role Assignments` with inline role reassignment, `Access Matrix Grid`, and `Audit Activity Log`), and a `Create New Role` / `Edit Role` modal with 6 quick presets and module-grouped permission toggles (zero raw UUIDs or JSON arrays).
- Built `src/components/admin/StaffDirectoryConsole.tsx` and `src/components/admin/InviteUserModal.tsx` (`?tab=access&sub=users`) with `role.name` badges, IST `last_login_at` tracking (`src/app/admin/page.tsx`), `Edit Staff`, `Reset Password`, and `Invite / Create User` modals (`autoComplete="off"`, sequential `FH-STF-XXX` suggestion, 12-char password generator, one-click Copy Login Credentials, and Auth-user rollback on DB failure).
- Added server-only RBAC guards and mutations in `src/lib/adminRepository.ts` and `src/app/api/admin/route.ts` (`staff.update`, `staff.role_reassign`, `staff.delete`, `activity_logs`) protecting against self-deactivation/deletion and removing/deactivating the last active `super_admin`.
- Verified `npm run typecheck`, `npm run lint`, `npm run build` (33 routes), and live Supabase RBAC/auth verification (creating a custom `Front Desk Verify` role + staff user, `/staff` redirects, `403`/`200` `/api/admin` RBAC enforcement, `Access Restricted` notice on `/admin?tab=access`, and cleanup).

## Contact & Enquiry Messages Supabase console · 20 December 2026

- Synced `supabase/admin_schema.sql` and `src/types/adminSchema.ts` (`EnquiryType`, `EnquiryStatus`) with live `public.enquiry_messages` constraints (`general`, `opd_appointment`, `admission`, `health_package`, `insurance_tpa`, `feedback`, `hr_careers`, `callback`, `others`; statuses `new`, `contacted`, `in_progress`, `resolved`, `spam`).
- Updated `src/lib/contactEnquiries.ts`, `src/app/api/enquiry/route.ts`, `src/lib/adminRepository.ts`, and `src/components/contact/ContactPageClient.tsx` so all 8 `/contact` enquiry types map to canonical `enquiry_type` slugs, `CallbackBanner` captures `preferred_callback_time` (`callback`), `AdmissionForm` saves `admission`, and `POST /api/enquiry` validates fields/consent on the server and returns HTTP `201` `{ id, reference_code }` with `FH-MSG-YYYYMMDD-XXXX` references after Supabase confirmation.
- Replaced the bare Enquiry table in `/admin` with `src/components/admin/EnquiriesConsole.tsx` (wired through `src/components/admin/AdminWorkspace.tsx` and `src/app/api/admin/route.ts`), adding search (`reference_code`, `sender_name`, `sender_phone`, `sender_email`, `message`), `Type`/`Status` filters, refresh, 20/page pagination, deterministic IST timestamps, inline status updates (auto-managing `resolved_at` + logging `enquiry.status_updated`), permission-gated deletion (`enquiry.delete` -> `enquiry.deleted`), and an Enquiry Detail Modal with staff assignment, internal notes, department lookup, DPDP consent badge, and raw JSON payload disclosure.
- Verified `npm run typecheck`, `npm run lint`, `npm run build` (33 routes), and live Supabase `POST /api/enquiry` HTTP 201 insertion across all 8 `/contact` types plus `400` validation rejections and `contacted`/`resolved` status checks (synthetic test rows cleaned up).

## Admin dashboard navigation and UX updates · 20 December 2026

- Upgraded `/admin` (`src/components/admin/AdminWorkspace.tsx`) while preserving all sidebar modules (`Dashboard`, `Enquiry Msg`, `Access Management`, `Patient Bookings`, `Announcements`, `Ayushman Bharat`, `IVF & Fertility Care`, and `Blogs`), RBAC checks, and Fatma Hospital's clinical palette (`#0F172A`, `#0F766E`, `#115E59`, `#FFFFFF`, `#F8FAFC`, `#DC2626`).
- Upgraded the `/admin` top header with a sidebar collapse/mobile toggle, `Admin / <Section>` breadcrumb, centered desktop quick search (`Search bookings, enquiries, or staff...`) with quick-jump module filtering, notification bell popover (`pending_confirmations + unread_enquiries`), `View Website` link (`/`), `FH` profile status chip (`Active · <Role>`), and top-right `Sign Out` button using `createSupabaseBrowserClient().auth.signOut()` (`router.replace("/admin/login")` + `router.refresh()`).
- Updated the `Dashboard` overview tab with a Deep Navy-to-Medical-Teal welcome hero banner and permission-gated quick-action CTAs (`Review Bookings`, `View Enquiries`, `Manage Staff`), 5 clickable KPI metric cards syncing URL query and tab state, and `Pending Patient Bookings` / `Recent Activity Log` panels with `View all` links and empty-state icons.
- Added lightweight `GET /api/admin/session` (`src/app/api/admin/session/route.ts`, `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`; `/api/admin/:path*` added to `next.config.mjs` headers) returning `{ isAuthenticated, roleName }` without querying `staff_users` for unauthenticated visitors or exposing private identifiers.
- Updated `src/components/layout/Navbar.tsx` to check `/api/admin/session` (`cache: "no-store"`) on route changes, focus, and visibility changes, rendering a `Go to Dashboard` (`/admin`) CTA in both the desktop navbar and mobile drawer only for active signed-in staff/admin users (zero layout shift when signed out).
- Updated `/admin/login` (`src/components/admin/AdminLoginForm.tsx`) with a top-right `Go Home` (`/`) link, `Admin Portal` pill, `BrandEmblem`, refined card styling, and an `Authenticating...` spinner state while signing in.
- Local verification passed (`npm run typecheck`, `npm run lint`, and `npm run build` across all 33 routes, plus production `next start` route/header checks on `/`, `/api/admin/session`, `/admin`, and `/admin/login`). `scripts/check-portals.mjs` failed on Windows (`EPERM` on `symlinkSync` into `%TEMP%`), and live browser sign-in/sign-out remains for interactive verification with admin credentials.
## About introduction video placement · 20 December 2026

- Moved #hospital-video into the introduction before the Welcome text. The desktop grid keeps equal columns. Mobile and tablet stack the video first. Removed the standalone section after Awards. Preserved copy, address, contact, section order and Institution videoUrl. The original /images/Fatma_Hospital.webp serves as poster and static fallback when the URL is cleared.
- Incognito Chrome on localhost and the team tunnel confirmed playback progression after Play, fullscreen permission, no YouTube requests before activation, no horizontal overflow and identical 16:9 poster and player dimensions. At 900px viewport height, document heights before → after at 390px were 5983 → 5607, at 768px 5405 → 4752 and at 1440px 4554 → 3891. TypeScript and ESLint passed.

## About Us video · 20 December 2026

- Filled the reserved /about#hospital-video slot using the existing entrance WebP as cover. There was no prior player or thumbnail. No MP4 added or removed. Institution CMS videoUrl defaults to https://youtu.be/XePX2oVQbTc including legacy revisions. Publish an empty field to hide it. Hospital YouTube channel setting unchanged.
- The cover loads the responsive 16:9 YouTube privacy-enhanced iframe on click. The player waits for Play, supports fullscreen and ignores pasted autoplay parameters. Incognito Chrome verified zero initial YouTube requests, loaded cover, paused initial state and playback progress after Play on localhost and the team tunnel at 390, 768 and 1440px.
- TypeScript, ESLint, isolated production build and portal suite passed including URL validation, hiding and restoring the video. No remote writes or deployment.

## Context-aware WhatsApp · 20 December 2026

- Reused src/lib/whatsapp.ts and useWhatsApp for the utility bar, floating footer widget, Contact, Careers confirmation and the standalone patient dashboard component. The latter has no active route import. No new buttons. The CMS destination remains +91 9297933313. Follow-up stays excluded.
- Updated general, OPD and speciality wording. Contact category changes and appointment doctor selection now update the existing links. Changing department clears the doctor context. Only public catalog names enter the six templates. Unavailable names, placeholders and unknown topics fall back to general. Duplicate Dr. prefixes are normalized. No form details, tokens or query values enter the message.
- Incognito Chrome checked encoded wa.me targets on localhost and the shared tunnel with WhatsApp requests blocked. Wait for remote hydration before testing interactive controls. Locally checked centre and doctor CTAs and Careers using an intercepted test confirmation. TypeScript, ESLint, title normalization, unpublished doctor, missing context and special character tests passed. Native WhatsApp handoff was not tested. No messages sent.

## Unified development and temporary sharing · 20 December 2026

- Supersedes previous start instructions. npm run dev starts the single loopback site on http://localhost:3000 with prepared review sections and simulated public forms. npm run review is an alias. Removed the yellow banner. CMS approvals and pending production checks below remain unchanged. Stopped the old 3146 launch job without deleting data.
- In another terminal run npm run share with cloudflared installed. Share the temporary HTTPS link printed there only with reviewers. Anyone with it can view the public review content. Ctrl+C stops sharing without stopping development. Each restart creates a new URL.
- scripts/share.mjs restricts the tunnel to public pages, client assets and simulated enquiries. Cookies, auth headers, private routes, server actions and dev sockets are excluded. Source and image edits trigger remote refresh. No separate snapshot or database.
- Verified remote incognito Chrome at 390/768/1440px, footer navigation to IVF, images, campaign, recognition, simulated callback, automatic refresh after layout timestamp change, private route denials and local admin redirect. TypeScript and ESLint passed. No deployment or remote data writes.

## Complete local visual review · 20 December 2026

- Supersedes the review instructions below. Use http://localhost:3000/ with npm run review on loopback. npm run dev remains the ordinary CMS view with real enquiry integration. Stop one before starting the other. Older isolated snapshots including 3146 are unnecessary for this review.
- Development-only FATMA_LOCAL_REVIEW uses workspace SQLite, a visible review notice, localhost canonicals, noindex response headers and simulated enquiry responses (FH-LOCAL-REVIEW). No public enquiry persistence. Use test data. Admin permissions unchanged.
- Published IVF revision 1 remains the only live revision. Display prepared education only against that baseline. Show initial campaign and award copy only without live history for each section. No arbitrary saved drafts, synthetic evidence or changes to approval flags. Later publication and withdrawal take precedence. No database import, remote write, commit or deployment.
- Fresh incognito Chrome at 390, 768 and 1440px checked the 17 sitemap pages including six articles. Desktop rerun completed after the first browser stalled. No observed horizontal overflow or broken completed image loads. Five hero images decoded, 17 centre tabs, 23 doctors, both leadership groups, five IVF FAQs, homepage campaign and award, About recognition, mobile footer and WhatsApp destinations. Checked 56 internal link targets including modal actions and portal routes. Legal placeholders remain outside the sitemap.
- Browser appointment and Contact returned simulation references. Ten valid and ten invalid form API cases passed. SEO, typecheck, lint, isolated Next production build and portal regressions passed. Scoped the loading skeleton to Doctors to allow true 404s. Regression checks cover missing IVF, missing blog, campaign publication, sitemap inclusion and withdrawal.
- Pending clinical review of IVF education, campaign participation and copy, award evidence and attribution, founder copy, legal notices, contact ownership and hours, LinkedIn and YouTube confirmation, real backend readiness and final production authorization.
## Consolidated local public review · 20 December 2026

- Use http://localhost:3000/ for approved local review. Run npm run dev from the workspace. Pinned loopback 127.0.0.1 and port 3000 after finding a wildcard listener. Restarted Next against .next-dev and verified the open workspace .hms/hospital.sqlite and WAL. No production build was serving this port. Keep admin and API routes off the LAN.
- Earlier preview addresses refer to separate snapshots. Port 3146 remains loopback only with four unpublished IVF revisions. The stopped 3283 Contact snapshot overrides publication in code. The other temporary campaign, education and award review copies remain separate. Do not import their fixtures. No stale cache or login dependency reproduced on main.
- Main contains one live IVF revision for local service review only. Education lacks approval. No live campaign or award revisions. Anonymous Chrome showed no review sections. Ayushman rendered a 404 screen with streamed HTTP 200. Admin redirected to login.
- Fresh incognito Chrome with cookies cleared per navigation returned 200 on home, Contact, IVF, About, Leadership, Doctors, Specialities, Careers, Gallery, Blogs, Privacy and Terms. At 390px each had two sets of three social links, an IVF footer link and no horizontal overflow. Both mobile footer groups expanded. Seven unique Contact telephone destinations matched configuration including Contact-only follow-up. Checked general, IVF and speciality WhatsApp links in Chrome and all message templates locally. YouTube remains inactive. External destinations, hospital ownership and real submissions were not tested. No CMS writes or deployments.

## Social links, follow-up desk and mobile footer · 19 December 2026

- Local preview at http://127.0.0.1:3283/contact. Both footer social rows now use CMS hospital settings with secure new tabs. Facebook share link resolved to Fatma Hospital and Instagram returned @fatma_hospital. LinkedIn returned HTTP 999 and needs manual confirmation. YouTube stays visible and inactive until a channel URL is configured. Legacy revisions inherit new fields and replace the obsolete default Instagram address.
- Patient Follow-up Desk +91 6200 325 017 is a separate visible CMS desk on Contact Us only. Excluded from WhatsApp selection and shared contact destinations. No changes to existing phone numbers or primary SEO contact.
- Below 640px the two long navigation groups expand independently. Retained directions and OPD details, omitted the duplicate mobile map tile. Chrome footer heights at 320px went from 2175 to 971px and at 390px from 2104 to 918px. Unchanged at 768, 1024 and 1440px. No horizontal overflow. Checked home, About, Doctors, IVF and Ayushman for social links and absence of the follow-up number.
- TypeScript, ESLint, isolated production build and portal regression checks passed including legacy configuration, YouTube activation, follow-up visibility and WhatsApp restrictions. No remote writes or deployment.

## Contact page · approved layout and mobile quick actions · 19 December 2026

- Desktop and mobile designs visually approved. Only the bottom quick actions changed. Local Chrome confirmed a 2 × 2 grid with 14px labels at 320px (140 × 88–102px cards) and 390px (172 × 88px cards). Labels wrap without clipping. Two columns at 768px and four at 1024px and 1440px. No horizontal overflow.
- No map iframe on initial load. Clicking inserted the iframe and collapsing removed it. External map traffic blocked during verification. Footer, contact details, form, photo and CMS unchanged. Preview remains at http://127.0.0.1:3283/contact.

## Contact page · local visual review · 19 December 2026

- Public review at http://127.0.0.1:3283/contact from /tmp/fhma-contact.OX1NK8/site. Isolated mock inbox, synthetic published IVF, Ayushman and award fixtures only. No real messages, publication or remote writes. Keep administrative authentication. Await visual approval.
- Contact-specific hero and six compact CMS-backed desk cards, emergency notice, WhatsApp, existing appointment modal and four quick actions. Visit uses the existing entrance WebP, configured hours, directions and a click-only collapsible map. Global footer unchanged. Hospital confirmation still required for configured desk numbers including OPD, WhatsApp and OPD hours. Visibility does not establish verification.
- Contact now validates consent, mobile and an allowed category on the server. General inbox entries retain their category in the message and admin display. OPD enquiries do not book slots. Admission, packages, feedback and publication-gated IVF and Ayushman use existing routes. Restricted callbacks omit unnecessary fields.
- Fresh Chrome at 850px viewport height, full document including footer, map closed. Width and before → after height in CSS pixels were 320 (6257 → 5615), 390 (5974 → 5420), 768 (4568 → 3829), 1024 (3417 → 2665), 1440 (3323 → 2631). No horizontal overflow. Development HTML 157348 → 158154 bytes. Entrance image response 29344 bytes. Local production build reported 6.75 kB route and 134 kB first load JS.
- TypeScript, ESLint, production portal regression suite including routing, consent, publication gates and CMS visibility passed. Browser checked telephone and WhatsApp targets, appointment modal, invalid and successful mock submission, map insertion and removal with external map traffic blocked. Local smoke checks returned 200 for home, contact, IVF, Ayushman, About, Leadership and Doctors with awards present on home and About.

## Corona Warrior Award · public-facing local review · 19 December 2026

- For public-facing visual reviews, use the normal website layouts in a separate loopback-only environment with isolated fixtures and no staff login. Keep the real editor, approval, publication and withdrawal authenticated. This supersedes the staff-only visual review directions below.
- http://127.0.0.1:3282/#milestones and http://127.0.0.1:3282/about#awards use the temporary snapshot /tmp/fhma-recognition.6wk4mg/site (restart there with sh ../run.sh). It uses a separate SQLite directory, dummy loopback settings and a static starter fixture, never live or saved draft records. Only the temporary copy includes the fixture wiring, labelled image placeholder, scroll-on-mount helper and non-development build rejection. No project publication changes. The CMS award remains unpublished pending authentic evidence and approval.
- Verified direct links, normal header/footer, View Recognition to /about#awards, visible anchor targets and zero horizontal overflow at 1440 and 390px in fresh Chrome with zero cookies before and after. The staff CMS still showed sign-in. No screenshots or archives.

## Corona Warrior recognition · 19 December 2026 · private draft only

- Dr. Fatma’s register item 4 refers to FH doctors. Do not attribute the award to the hospital itself or infer government recognition. Local assets and the project SQLite snapshot had no award evidence, award revisions or uploaded CMS media. No remote lookup. Treat the title, subtitle and proposed description as draft copy. Confirm the certificate wording, exact recipients and permission to identify them, issuer, date and authorized photographs before release. Retain originals externally, prepare readable genuine WebP copies and review any certificate for private details before adding it to public media. No award imagery was created or uploaded.
- The active awards editor is /staff?tab=cms&section=awards, superseding the old admin link below. Staff need cms.awards. The signed-in /staff/preview/awards page renders the same milestones and About components at #milestones and #awards. It shows the latest saved collection or a server-only starter when no revision exists. Temporary loopback preview at http://127.0.0.1:3281 in /tmp/fhma-awards.EUlCPu/site uses separate SQLite and a draft-only reviewer. Login details are outside the repository. This snapshot is separate from the other previews.
- Set display order using Move up. First visible award is a compact row within Hospital milestones & community updates, linking to /about#awards. The About collection supports subtitles, photos, certificate links and optional confirmed recipient, issuer and year or ISO date fields. Unknown metadata is omitted. Publication requires approved and published flags, title, description, local WebP evidence and cms.publish. Earlier records lacking approval remain hidden pending review. Clear published and publish the collection to withdraw. Public media URLs themselves are accessible independently, so upload authorized copies only.
- Browser verified staff login, draft-only editor, anchor link, no leaked recognition on public pages, and no overflow at 320, 390, 768, 1024 and 1440px. Draft highlight measured 146px on phones, 98px at 768 and 74px at desktop widths. Typecheck, lint, diff checks and isolated production portal tests passed, including synthetic award activation, missing evidence, invalid dates, unpublished filtering, certificate-only display and withdrawal, appointment, IVF, doctors and leadership checks. No live record or campaign publication. Verify the real photo crop and certificate legibility when supplied.

## IVF preview heading sync · 19 December 2026

- Port 3279 serves a separate snapshot under /tmp/fhma-ivf.FTTeww/site. Synced only src/components/about/HospitalContent.tsx from the main workspace. The sole difference was the heading “How We Support You”. Hot reload worked without a restart or cache clearing.
- Verified HTTP 200 at http://127.0.0.1:3279/ivf with the new heading, all three support cards, four illustrations, five FAQs, consultation actions and footer. The old heading was absent. Earlier screenshots predate this change. Clinician approval remains pending and publication controls are unchanged.

## IVF patient education · 19 December 2026 · clinician review pending

- Isolated draft fixture at http://127.0.0.1:3279/ivf and /ivf#education. Home /#ivf stays compact. Original review on 3188 unchanged. Temporary preview directory /tmp/fhma-ivf.FTTeww contains ivf-1440.png and ivf-390.png. Uses mock loopback enquiries, synthetic data only. No saved workspace CMS revisions, remote changes or publication. Existing local IVF service approval does not cover the education.
- Structure after the existing care cards is the IVF introduction, four illustrated steps, care location note, five native FAQ disclosures and a closing AppointmentCta using the same consent-based IVFConsultation flow. Fatma Hospital offers consultation, guidance and coordination. An unnamed associated fertility centre performs procedures. No onsite IVF lab, outcome or price claims. NHS IVF overview consulted at https://www.nhs.uk/tests-and-treatments/ivf/. Obtain hospital clinician sign-off on all educational wording, location labels, illustrations and FAQ answers before release.
- /admin?tab=ivf uses cms.ivf, and /admin/preview/ivf-page shows the saved draft or server defaults. Save and review the draft before including education with cms.publish and explicit clinical confirmation. Unchecked publishes the original page only. Existing live records default to education hidden. Unpublish still withdraws the whole service. Legacy publication cannot approve changed medical copy. Keep all external centre identifiers private.
- Changed src/app/ivf/page.tsx, src/app/admin/preview/[view]/page.tsx, src/app/api/admin/ivf/route.ts, src/components/admin/IvfEditor.tsx, src/lib/catalog.ts, src/lib/validate.ts, src/lib/ivfDraft.ts and scripts/check-portals.mjs. Added src/components/about/IvfEducation.tsx, src/lib/ivfEducation.ts and public/images/ivf/{consultation,plan,development,follow-up}.svg. Original vector illustrations are 2909, 2308, 1671 and 2544 bytes (9432 total), 480×320 viewBox, image/svg+xml confirmed. No new dependencies or external images.
- Full document heights before → after with collapsed FAQs at 850px viewport height were 320: 3410 → 5738, 390: 3243 → 5303, 768: 2101 → 3833, 1024: 1788 → 3143, 1440: 1779 → 3061 px. One/two/four columns. No horizontal overflow, broken images or observed illustration shifts. Max sampled page CLS 0.00274, repeat desktop run attributed a small shift to navigation. Development HTML 160047 → 210882 bytes at 1440, sampled gzip about 26.3 → 32.4 kB across local previews. Isolated production build reported 126 kB first-load JS for /ivf. These are local measurements.
- Chromium confirmed FAQ Enter/Space, closing modal trigger, responsive images and home/header/footer links. Doctors, leadership and both Ayushman language routes checked. TypeScript, lint, git diff --check and isolated scripts/check-portals.mjs passed including authorization, preview, education opt-in, stale edits, withdrawal, partner privacy, consent and callback routing. No real patient submission. Retain the existing repository hygiene changes.

## Local repository hygiene and image optimization · 19 December 2026

- External archive at ~/Documents/Fatma-HMS-Archives/2026-12-19/. Supersedes the comparison ZIP location below. The verification folder holds the previous 12 PNGs and ayushman-comparison.zip (11,672,870 bytes moved). Retain .verification-screenshots/refine/ and the running 3188 review through approval. The archive public/images subtree mirrors all 17 original image paths with verified byte copies (49,201,544 bytes). Each original blogs/<slug>.png maps to blogs/<slug>.webp. No public original path removed. Keep further screenshots minimal and external, no new ZIPs or reports.
- Six covers resized from 2752×1536 to 2064×1152, quality 88–91, original aspect ratio. PNG 44,439,644 bytes, WebP 1,335,428 bytes. The old URLs still work. Bundled source, legacy revisions on read and admin blog reads/saves resolve only those six local cover paths. Article JSON-LD, OG, Twitter and future seed use new paths. No remote data or external URL consumers checked. Existing remote records are unresolved. Separate approval needed before retiring any asset.
- Corrected ten mislabeled WebPs and one JPEG stored as dr_nikhil_arya.png. Preserved dimensions and transparency. Nine lossless pixel comparisons including the doctor and logos, high quality WebP for entrance and speciality graphic. The 11 files went from 4,761,900 to 3,436,569 bytes. The doctor PNG grew to retain pixels. Canonical paths are /images/fatma_logo.webp and /images/fatma_hospital_front.webp. Keep PNG twins and unreferenced candidates pending external checks and approval. No exact public duplicates remain.
- Allocated directory size 850 to about 812 MiB including concurrent .next-dev variation. Public image bytes 99,299,820 to 99,309,917 including six retained PNGs and six new WebPs. Previously tracked assets 98,115,162 to 96,789,831 bytes, six new files unstaged. Archive transfers are not free space. Confirmed inactive old generated preview cache and six old browser profiles removed with approval (188,792 KiB). Protected stores, dependencies and active environments retained.
- Git ignores local state, database sidecars, logs, temporary files and named review archives. No tracked files matched ignore rules. Production config rejects local visual-review route and recognized public test folders, preserves private portrait exclusions and Netlify optimizations. Separate before/after production builds passed. Non-cache .next output 7,464,816 to 6,919,164 bytes, excluding trace 6,816,323 to 6,815,304 bytes. Cache-inclusive builds 199,876,869 to 203,673,266 bytes at build completion. No review files in 36 traces or required file lists. Home/blog listing/article first-load JS unchanged at 146/130/128 kB.
- Typecheck, lint, whitespace, cover mapping and build guard tests passed. Local production served all 115 images with expected MIME types and Chrome decoded them. Checked all six articles and metadata, five slides, 17 centre links, 10 insurance logos, doctors, leadership, clinical support, gallery, specialities and responsive views at 320/390/768/1440. Campaign remains unpublished. Port 3188 stalled on one 828px optimized decorative footer variant at 768px. Fresh isolated IVF and both language campaign views decoded it correctly. No restart or cache clearing on active preview.

## Ayushman campaign visual refinement · 19 December 2026 · awaiting approval

- Unpublished. Local preview only at http://127.0.0.1:3188/visual-review/index.html with 24 before/after PNGs. Local archive .verification-screenshots/ayushman-comparison.zip includes measurements. The comparison route, visible campaign fixture and mock remain exclusive to the temporary copy. No project revisions changed. Revised bilingual defaults apply only without existing saved drafts.
- Know More and Enquire Now follow About & Trust. No scheme logo authorization found. Landing uses the existing fatma_hospital_front.webp via Next Image at quality 55. Three cards, earlier callback and hospital address from site config plus /contact. No extra phone number because contact verification flags are false. Coverage, eligibility, contacts and both languages still need hospital review.
- Chrome at widths 320/390/768/1440 and 850px height showed zero horizontal overflow. Highlight heights changed from 238/214/190/130 to 230/230/206/170 px. English submit button bottom moved from 1498/1382/1210/791 to 758/758/458/529 px. Hindi now 758/734/458/529 px. Visible campaign action targets at least 44px high. No new homepage photo. Sample desktop development HTML +606 bytes. First English landing photo resources 11854/19144/15888/50972 bytes. These are development measurements, not production load times.
- Tested Hindi Enquire Now from a tagged homepage, blocked unchecked consent, then confirmed a synthetic callback at the local mock. Only approved WhatsApp, social and pmjay tags reached its message. IVF, doctors, leadership and contact returned 200. Typecheck, lint and diff checks passed. No live booking, Supabase delivery or ad platform testing.

## Ayushman Bharat visual review · 19 December 2026 · unpublished

- Review server http://127.0.0.1:3188/#ayushman and /ayushman-bharat with ?lang=hi for Hindi. Temporary copy /tmp/fatma-review.NRZjrb uses draft fixtures for the visible campaign and IVF, isolated SQLite and fake Supabase credentials pointing only to a loopback HTTP mock on 3198. Test data only. No publication or remote changes. Restart while the copy exists with cd /tmp/fatma-review.NRZjrb && sh serve.sh. This snapshot does not track subsequent workspace edits.
- Conditional About Us and footer links share a request-cached campaign read. Chrome checked both menu sizes, footer and homepage position after About. Hidden fixture removed links and rejected callback. Visible highlight added 130 px at 1440, 214 at 390 and 238 at 320 (about 1.4–1.5% of final page height). Development HTML increased by 2,573 characters in a sample comparison. No new campaign media, tracker or dependency. Production bundle size not measured.
- Mobile CTA jumps to the bilingual form. Chrome showed no horizontal overflow at all three widths. .verification-screenshots/{home,context,en,hi}-{1440,390}.png contains full home, highlight in context and both landing views. Typecheck and lint passed.
- Synthetic Hindi form submission succeeded against the mock. Direct API tests covered facebook, instagram, whatsapp and google. Unknown source, free text and unapproved tags were excluded from the callback message. Invalid phone and missing consent rejected. Use direct tagged landing links for ads. URLs can appear in access logs, so never include personal details. No ad platform review or real Supabase delivery tested. Prior approval requirements stand.

## Ayushman Bharat readiness · 19 December 2026 · unpublished

- Supersedes the old PM-JAY panel listing. Removed the bundled panel, Ayushman card instruction, FAQ reference and unsupported free eye surgery wording. Filtered old panel/FAQ revisions from public output. PM-JAY desk experience in a job qualification is unrelated. No hospital approval evidence for empanelment, packages, eligibility, fees or free care was found. Obtain written confirmation and check the NHA portal link and both languages before release.
- /admin?tab=ayushman uses users.manage for editing and /admin/preview/ayushman and /admin/preview/ayushman-page for private review. Save before approval. Publication and withdrawal also require cms.publish. Uses hms.revisions and audit independently of IVF. No project database changes. Unpublished /ayushman-bharat renders Next not-found with noindex (dev streaming returned HTTP 200). Homepage placement follows AboutTrustSection.
- Consent-based AyushmanBharat requests use /api/enquiry and the existing callback type with an Ayushman Bharat message label visible in admin. No new database enum. Only exact utm_source, utm_medium and utm_campaign codes from src/lib/ayushman.ts pass through the highlight and into that message. No cookies or advertising tools added. Never put personal data in URLs.
- Temporary isolated SQLite and mock staff tests covered draft, publication and withdrawal. Chrome previews in .verification-screenshots/ayushman*.png show English at 1440 and Hindi at 390, with no horizontal overflow. Preview submission disabled. Real Supabase sign-in, permissions and enquiry persistence still require approved staging verification.

## Google rating and patient feedback · 19 December 2026 · local only

- This entry supersedes the old Google rating, count, search link and seeded testimonials below. Signed-out Chrome verified Fatma Hospital in Purnia via the hospital website on Google Maps, place ID ChIJEwHeG1X47zkRCCg6OOArZ50. The Reviews tab showed 4.1/5 from 419 reviews. The profile lists Rambagh and a different phone from the site. No hospital contact details were changed. Recheck the profile before release and refresh rating, count and date together in src/lib/feedback.ts. This is a dated manual snapshot. Write a Review opens Google sign-in.
- Home order is DoctorsDirectory, TestimonialsAndTPA, CallbackBanner. Header stars show fractional values. The section uses the official unmodified Google Maps attribution SVG from https://developers.google.com/maps/documentation/places/web-service/policies. No Google widget, API, new package or recurring fetch. Local production builds reported 143 kB homepage first-load JS both before and after. The new lazy SVG is 5,275 bytes uncompressed.
- No approved quotes were available. Removed unverified seed content. Use /staff?tab=cms&section=testimonials with cms.testimonials to draft hospital-collected feedback and cms.publish to publish the revision. Confirm exact permitted name, wording, date, rating, consent and privacy review. Keep sensitive details out. Clear published and publish the revision to withdraw. No Google review copying. A live Places integration needs separate approval, credentials, billing and attribution review.
- Isolated portal regression passed including feedback authorization and filtering, doctors, appointment routing and IVF. Chrome checked 320 through 1440 px, focusable links and star fill. Empty layout elements confirmed 3/2/1 equal-height slots and scrolling. No patient review was created for testing. Local IVF publication unchanged.

## IVF & Fertility Care · 19 December 2026 · local development publication

Local visitor review is enabled at http://localhost:3000/#ivf and http://localhost:3000/ivf. The workspace .hms/hospital.sqlite contains published IVF revision 1 and an audit entry imported from the isolated preview’s unpublished revision 4. This approval applies only to local development. Keep production unpublished until separately approved.

Fresh incognito Chrome verified the homepage position, Specialities menu, footer, Know More navigation to /ivf, consultation photo and CTA without cookies. /admin?tab=ivf redirected to login. Existing publication checks and admin permissions remain unchanged.

This supersedes earlier partner attribution and publication instructions. Fatma Hospital offers consultations and guidance. IVF treatment is coordinated through an unnamed external fertility centre. No onsite laboratory, success, price or procedure claims. Client review pending.

- The dedicated page keeps the light-teal hero, consultation photo and CTA. A compact breadcrumb precedes the hero. “Your Fertility Care Journey” introduces three equal-height cards using existing consultation, guidance and referral CMS fields. The overview is shared with the homepage. Keep the current photo until a dedicated IVF image is supplied.
- Updated draft defaults and saved isolated SQLite draft revision 4 through the authenticated CMS. No existing revisions were overwritten. Chrome verified equal heights, loaded imagery and no horizontal overflow at 320, 390, 768 and 1440 px. Keep the separate port 3146 draft unpublished pending final approval.
- The homepage highlight follows Centres of Excellence and precedes hospital statistics. The draft reuses the existing 116,160-byte consultation WebP from home_hero. Review the image and dedicated page copy before approval. No new asset, carousel or dependency.
- The public homepage, /ivf metadata and page, Specialities menu, footer and sitemap require a valid published record. Unpublished /ivf serves Next's noindex not-found fallback. Only an explicit set of public copy and photo fields is used. Legacy centre, logo, contact and doctor details are excluded. Human review is still required for free text and photo contents.
- Admin → IVF & Fertility Care at /admin?tab=ivf uses existing CMS revisions, version checks and audit history. Private views are /admin/preview/ivf#ivf and /admin/preview/ivf-page. Editing requires cms.ivf and publication additionally requires cms.publish and explicit confirmation. Permission declarations are local SQL only. No remote grants, migrations or assignments applied.
- Book a Consultation uses the existing modal and enquiry workflow. Consented requests show as IVF & Fertility Care callbacks under Enquiry Msg. No doctor assignment or automatic booking. Preview submission disabled.
- Use http://localhost:3146 consistently for review so session cookies stay on one host. The local review server uses an isolated production build, temporary SQLite data and loopback Supabase Auth fixture with editor-only access. No live publication. Credentials and screenshots stay outside the repository. Real Supabase authentication, grants, CMS database access and live enquiry delivery remain unverified.
- TypeScript, ESLint, production build, SEO (15 sitemap entries), whitespace and full portal regression passed. Disposable test data covered authorization, stale edits, publish/withdraw, identity exclusion, conditional links and sitemap, consent, enquiry routing and patient isolation. Chrome checked both layouts and CTA at 320, 390, 768, 1024 and 1440 px, with no horizontal overflow or console errors. Saved and restored a temporary draft edit and verified public absence. No commit, push or deployment.


## Final portal regression · 19 December 2026 · local only

- The complete `node scripts/check-portals.mjs` run passed with an isolated production build, disposable SQLite records and a loopback Supabase HTTP fixture. TypeScript, ESLint and diff whitespace checks passed. No change to appointment validation, security rules, production data or deployed routes.
- A complete appointment including a future date and the morning slot returned HTTP 200 with a matching pending website booking reference and insert payload. Missing name, phone, department, doctor, date or time and invalid dates returned 400. Cross-origin submissions returned 403. A simulated failed insert returned 503 without a success ID. Admission, callback and contact payload checks passed.
- Verified local login, wrong-role denial, credential rotation, revoked sessions, department restrictions, patient appointment and OPD separation, and owner-only report downloads. Legacy CMS forms run under a temporary test-only route in the disposable build. Publishing, withholding drafts, team withdrawal, founder messages, doctor controls and historical records passed. The contact page now uses the published contact configuration for its rendered links. Root layout remains independent of SQLite. Other routes may still use bundled contact defaults.
- Current /admin checks used simulated Supabase Auth and staff rows, including login redirects, workspace rendering, protected preview and 401/403 checks. This does not verify real Supabase permissions, RLS, persistence or login. SQLite is configured locally. SUPABASE_DB_URL is empty, and the Supabase project URL, publishable/anon key and service-role key are absent in the current environment. The earlier staff_users permission incident remains unverified. No remote queries or grants executed.
- Dedicated doctor medical council and registration number fields are absent from the checked-in doctor schema, seed, model and admin editing flow. Existing internal employment and prior qualifications remain excluded from public doctor fields. Careers application text is separate. No new fields added.
- No commit, push or deployment.

## Our Leadership · 19 December 2026 · local review

Based on main at 0b71195. This entry supersedes earlier team placement and navigation notes. No commit, push, deployment or remote database access.

- [Our Leadership](http://127.0.0.1:3130/about/leadership) follows Our Hospital in About Us, before Gallery, Careers, Patient Experience and Quality & Safety. The footer, /about and /doctors link to it. Canonical, sitemap and breadcrumb metadata included.
- /about retains its institutional sections and a short two-doctor introduction. The new page shares published doctor IDs for Dr. Tanweer Alam and Dr. Nikhat Fatma, shows founder messages only when published, and hosts six local management profiles plus Md. Talha Salim in a horizontal clinical card. Existing local portrait release restrictions remain. No new records or tables.
- Homepage and directory use their existing server reads to supply the public doctor fields to client components. No new dependencies or extra query for the roster. The new page reuses the existing CMS catalog and lazy images. Management cards are capped at 276 px. No live bandwidth measurements.

Chrome production build, 900 px viewport height, full document heights in CSS px.

| Width | Hospital before | Hospital after | Leadership |
|---:|---:|---:|---:|
|320|10572|6401|6518|
|390|10769|6133|6368|
|768|6969|4377|3878|
|1024|5200|3405|3094|
|1280|5131|3301|3029|
|1440|5138|3311|3042|
|1920|5138|3311|3042|

Chrome verified all four routes at these widths, no horizontal overflow, console errors or failed main image decodes. Nine leadership portraits, equal management heights in 1/2/3 columns, 23 doctors on both medical listings and 11 directory booking buttons. Desktop and mobile About menus passed order, current link, keyboard and Escape focus checks. TypeScript, ESLint, production build and 15-entry SEO checks passed. Disposable SQLite portal API tests verified management and clinical publish/unpublish, rejection of unapproved edits and founder message visibility. The initial appointment fixture failure was resolved in the subsequent regression run above. No live bookings submitted.

## Repository crawl · 19 December 2026

**Crawl scope:** Project source, routes, components, libraries, data, public assets, scripts, configuration, documentation and Git state. Generated directories (`node_modules/`, `.next/`, `.next-dev/`), incremental build output and private/environment data were excluded.

### Repository state at crawl time

- Git branch: `main`
- Current `HEAD`: `8e3bb26` — Refactor doctor profiles and directory components
- Working tree: only `memory.md` is modified at the start of this crawl. No source or configuration file change is pending.
- Recent commits: `7bc4148`, `b3f5725`, `0beb8dc`, `8e3bb26`.
- No push, remote fetch, Netlify deployment or remote Supabase database access was performed during this crawl.
- The root package is a Next.js 15.5.29 / React 19.1.1 App Router application using TypeScript, Tailwind CSS and Lucide.
- Local package scripts include `db:prepare`, `db:import`, `setup:admin`, `dev`, `build`, `start`, `lint`, and `typecheck`.
- Runtime persistence dependencies include `pg` and `@types/pg`. SQLite remains the default local development mode.

### Verified source inventory

The application source contains:

- `src/app/`: 16 public, private and dynamic route/page modules, 5 API route handlers, global layout/loading/CSS, robots and sitemap.
- `src/components/`: 53 feature, layout, portal, modal, UI and data-adapter modules.
- `src/lib/`: 14 server/client support modules for catalog data, contacts, database access, enquiries, SEO, store and team/portrait handling.
- `src/data/hospitalData.ts`: seed hospital identity, departments, doctors, careers, articles, FAQs, packages, testimonials and TPA partners.
- `scripts/`: Supabase setup/import, administrator setup, portal regression and SEO validation.
- `docs/`: Supabase operations and the master development specification.
- `supabase/hms.sql`: private `hms` PostgreSQL schema.

Public routes currently implemented:

- `/`, `/about`, `/about/leadership`, `/gallery`, `/doctors`, `/specialities`, `/ivf`, `/contact`, `/blogs`, `/blogs/[slug]`, `/careers`, `/privacy`, `/terms`
- `/admin`, `/admin/preview/[view]`, `/patient`, `/staff`
- `/robots.txt`, `/sitemap.xml`

API handlers currently implemented:

- `POST /api/enquiry`
- `POST /api/portal`
- `GET /api/media/[id]`
- `GET /api/portraits/[id]`
- `GET /api/report/[id]`

No routes or handlers beyond this inventory were found in `src/app/`.

### Confirmed architecture

- The public catalog is generated from seed data plus the latest eligible CMS revisions.
- Netlify public rendering falls back to the bundled catalog when persistent storage is unavailable.
- SQLite storage uses `.hms/hospital.sqlite` with WAL sidecars by default.
- Supabase mode uses the server-side `pg` pool and the private `hms` schema.
- Sessions are application-managed, HTTP-only, eight-hour cookies; account changes and password changes revoke sessions as implemented.
- Public and private records are separated by role, department, assignment and patient visibility rules.
- CMS revisions are request-time published data, not a shared HTML cache.
- Private portrait originals and review URLs remain separate from public deployment assets.
- Public CMS media is stored in `hms.media` and served by `/api/media/[id]`.
- Protected reports are stored in `hms.records` and verified before PDF download.

### Current content and release flags

- The active seed doctor roster contains 23 active profiles: 13 consultants, 9 RMOs and 1 intensivist.
- The directory is divided into Consultant Doctors, Resident Medical Officers and Intensivist / Critical Care Team.
- Eleven active profiles permit booking; the other active profiles use contact-hospital actions until approved.
- One archived Sumit Kumar profile remains in CMS history and must not be reused or reassigned.
- The public portal currently shows 17 department/speciality listings derived from 9 centre entries and 8 speciality entries.
- The homepage statistics still show `12` Clinical Departments & Specialities while the catalogue contains 17 listings. Reconcile this metric before release.
- Gallery seed data contains 21 entries; 8 are featured on the homepage.
- Six blog posts and four FAQ-style clinical/operational records are seed-backed.
- Eleven TPA/insurance entries are active in seed data; MedSave remains inactive but retains a local asset.
- IVF, awards, institutional leadership/vision/mission and management/clinical-staff CMS sections remain gated or awaiting approval.
- Management and clinical-staff portraits are local-review assets unless separately approved and published.
- Privacy and terms are CMS-backed but remain unapproved placeholders while legal text is empty.

### Crawl findings requiring follow-up

- The only explicit source TODO is the OPD phone sixth-digit uncertainty in `src/data/hospitalData.ts`.
- Contact purposes and numbers are centrally controlled by `src/lib/contacts.ts`; every public contact must retain verification status.
- Careers submissions are not persisted. The current UI prepares email/WhatsApp handoff only.
- Appointment, callback, admission and contact forms store leads through `/api/enquiry`, but there is no automatic hospital notification or external HMS integration.
- Lab report authentication and report ownership require final management approval and a verified data source.
- Supabase configuration, remote schema preparation, account migration and live permissions remain unverified.
- The default public rating (`4.8`, `1,200+`) and testimonials remain subject to live Google Profile and written approval checks.
- Health package prices are not configured.
- The local SQLite database, `.hms/`, private portrait originals and `.env*` files must remain outside Git and deployment tracing.
- Footer social icons currently route to `/contact` and do not represent verified hospital social URLs.
- The footer does not link privacy or terms, so legal routes are discoverable only if separately linked or known.
- Browser validation evidence in this memory is based on simulated Chrome viewports; physical-device and cross-browser acceptance remains outstanding.

### Scoped admin implementation · 19 December 2026

- Added `src/types/adminSchema.ts` with field-for-field TypeScript contracts for the 13 administration tables.
- Added standalone `supabase/admin_schema.sql` for future Mumbai/Supabase preparation. The SQL file was not executed, and no `.env*`, remote database or Supabase account was touched.
- Added `src/lib/adminRepository.ts` as the SQLite-backed repository boundary for dashboard, bookings, enquiries, staff, roles, careers, applications, events and blogs.
- Added `src/app/api/admin/route.ts` for authenticated local admin CRUD/list operations. Mutations write significant actions to `activity_logs`.
- Replaced the authenticated `/admin` workspace with a responsive six-option interface: Dashboard, Enquiry Msg, Access Management, Patient Bookings, Announcements and Blogs.
- Added local SQLite DDL for the 13 normalized tables and seed/compatible defaults in `src/lib/database.ts`.
- `/api/enquiry` now separates website appointments into `patient_bookings` and other submissions into `enquiry_messages`; career and talent-pool public submissions persist through the local career application repository.
- Supabase remains inactive. The repository boundary retains an explicit SQLite-to-`pg` swap TODO and will require adapter/signoff work before remote use.

### Documentation consistency

- `README.md` is a concise public feature overview and should not be used as the authority for implemented portal/CMS behavior.
- `docs/fatma_hospital_master_project_development_specification.md` is a requirements and future-roadmap document, not evidence of implemented features.
- `docs/supabase.md` is the operational runbook for PostgreSQL preparation and SQLite import.
- `memory.md` is the workspace authority for verified implementation state, approval boundaries and historical verification evidence.

**Status as of 2026-12-15 (IST)** · Fatma Hospital, Purnea. This file covers the local working tree, the last verified release and the approved scope. Inventory entries below describe seed content unless stated otherwise. Published CMS revisions can override it.

| State | Scope |
|---|---|
| Last verified deployment | `main` at `c9d2c6c`. Public pages and assets loaded on Netlify. Persistent HMS services were unavailable at the last live check. |
| Committed locally on `main` | Commits `7bc4148`, `b3f5725`, `0beb8dc`, and `8e3bb26` (current `HEAD`) are committed locally on `main` and remain undeployed. |
| Phase 3A partially verified | SQLite works. `pg` (`^8.23.1`) and `@types/pg` are installed locally. Seoul pooler TLS passed. Supabase authentication, remote schema, permissions and persistence are blocked. |
| Phases 3B and 3C implemented locally | CMS expansion and doctor controls passed isolated tests. New client content and roster changes await approval. |
| Local build verification (2026-12-15) | Installed missing `pg` / `@types/pg` dependencies in `node_modules/`. `npm run typecheck`, `npm run lint`, and `npm run build` (24 routes) passed on `HEAD` (`8e3bb26`). |
| Awaiting separate approval | Remote schema changes, migration, Phase 3D and later implementation, paid services, pushes and deployment. |

**Next action:** Obtain the database password through secure local input, then perform read-only checks on the designated project. Keep SQLite selected until the target is verified and prepared. Continue collecting approved content. No production readiness claim is warranted.

### 2026 medical team · Local review, 15 December 2026

The [directory](http://127.0.0.1:3123/doctors) and [homepage](http://127.0.0.1:3123/) now share 23 live local profiles. The [doctor CMS](http://127.0.0.1:3123/admin?tab=cms&section=DOCTORS) uses the existing section and IDs. This entry supersedes earlier roster sizes, credentials and carousel positions. The 23-doctor refactor was reviewed at `0beb8dc` and committed as `8e3bb26`. No push, deployment or remote database access was performed.

- Verified 13 consultants from CONSULTANT LIST-2026.pdf and ten distinct clinicians from RMO List 2026.xlsx. Sheet 2 repeats Dr. Rajeev Kumar and Dr. Akhalaqur Rahman. Rajeev’s registration was blank on sheet 1 and present on sheet 2. Both sheets agree on names, qualifications, roles and councils. Comparing council/registration pairs in memory yielded 13 and 10 distinct pairs respectively with no cross-list overlap. No registration numbers, personal identifiers or source documents were saved in the project.
- Dr. Kumar Sumit (MBBS, Intensivist) has separate ID `dr-kumar-sumit`, initials and contact-only eligibility. Archived Dr. Sumit Kumar (`dr-sumit-kumar`, MBBS, MD Anaesthesiology) lacks a matching registration reference in the project. Confirm identity with FH before any merge. No history or photograph was reassigned.
- The consultant document governs displayed credentials. Compare prior CMS qualifications for Tanweer Alam (FMAS), Nikhat Fatma (DNB), Om Prakash Bharti (previous MS Neurosurgery versus MS and MCh Neuro), Shri Prakash Jha (expanded orthopaedic credentials), Amitabha Chakraborty (additional former ophthalmology credentials), Manoj Gupta (MNAMS and DNB wording) and Shyam Kishore (prior MD versus current DNB General Medicine). Keep older qualifications in the authorized CMS pending FH confirmation. The document spellings for Shri Prakash Jha, Amitabha Chakraborty, Pradeep Kumar Das, Akhalaqur Rahman, Shyam Kishore and Tanweer Alam use existing matching clinical profiles and legacy IDs. Confirm expanded names and portrait associations before production.
- Public directory groups are Consultant Doctors, Resident Medical Officers and Intensivist / Critical Care Team. The homepage statistic is Medical Team. Both lists use specialty filtering, and directory search matches names, titles and qualifications. Only 11 previously enabled profiles permit booking. The ten new records plus Satish Kumar and Pradeep Kumar Das use Contact Hospital. Preserve two leadership badges. Verified employment fields and earlier credentials remain internal. Do not infer permanent availability. No saved DOCTORS revisions existed in either local database. Reconcile any separate production revision by ID before release.
- All 13 existing WebPs remain mapped. Ten missing portraits use initials, marked below. Six management and one clinical support profile remain published locally. Existing protected originals, ignored public copies and approval restrictions remain in force.
- TypeScript, lint, production build, whitespace, isolated SQLite portal regressions, private-field checks and SEO for 14 sitemap entries passed. Chrome verified names, category counts, initials, 13 portraits, both specialty controls, search, seven About Us cards, 11 booking pre-selections and 12 contact links. Server tests rejected ineligible and archived IDs, preserved synthetic history and checked CMS editing. Zero browser errors or page overflow in the tested layouts.

| Width (px) | Previous homepage doctor section (px) | 23-member carousel (px) |
|---:|---:|---:|
| 320 | 883 | 714 |
| 390 | 838 | 700 |
| 768 | 787 | 649 |
| 1024 | 827 | 685 |
| 1280 | 810 | 692 |
| 1440 | 851 | 709 |
| 1920 | 851 | 709 |

### Historical local profile review · 14 December 2026

The client confirmed two roster corrections for local review. Existing draft IDs were retained. Dr. Satish Kumar is ninth, replacing Dr. Sumit Kumar. Dr. Pradeep Kumar is thirteenth. Both appear on the homepage and in the directory with contact links. Their department IDs are `anaesthesiology-critical-care` and `oral-maxillofacial-surgery`. Qualifications, schedules, service classifications and booking authorization remain outstanding. There are 11 eligible doctors. The archived `dr-sumit-kumar` keeps its own profile, ID, photograph and historical references. Never reassign its appointments.

**Local publication completed on 14 December 2026.** The [normal local website](http://127.0.0.1:3123/) and [About Us page](http://127.0.0.1:3123/about) are available without sign-in on the isolated SQLite review server. The six management profiles and Md. Talha Salim were previously drafts. They are now published locally through two CMS revisions with seven published flags and zero client approval flags. They remain outside doctor listings, booking and the homepage. Hospital leadership and clinical support use separate sections with no appointment controls. Clinical support displays his name, portrait and DMLT, DMRT, BEMS only. No provisional department labels are displayed.

**Doctor portrait publication completed locally.** All six supplied doctor WebPs now appear without login on the [homepage carousel](http://127.0.0.1:3123/) and [Doctors directory](http://127.0.0.1:3123/doctors). The doctor catalog also supplies author references and directory structured data. There were no saved DOCTORS revisions in either local database. No doctor records or existing CMS revisions were overwritten. The roster remains 13 active, 11 bookable and one archived. The seven [About Us](http://127.0.0.1:3123/about) profiles retain their local publication.

**Portrait cleanup completed locally on 14 December 2026.** The earlier 13 direct copies are superseded by 20 optimized square 800 × 800 WebPs. The built-in image editor repaired overlays on 14 sources. The exports use original facial detail. Six clean photographs were framed and converted without generation. Visual identity and release approval still belong to FH. No remaining embedded labels or manual edits were identified during local review.

All 20 original files have protected backups in `.hms/portraits/` (13 WebPs and seven PNGs). The seven original PNGs also remain at their pre-existing site paths for fallback compatibility. The 13 doctor exports are under `public/images/assets/doctor/`, six management exports under `public/images/management/` and one clinical export under `public/images/clinical-staff/`. All 20 WebPs are individually Git-ignored. Keep them out of manual deployment packages pending release approval. The local mapping keeps permanent IDs and existing CMS revision paths. The CMS preview and About Us leadership cards now use the same selected portraits as the directory. Existing leadership badges remain rendered in HTML. Unpublishing a card does not revoke a public static URL.

| Local WebP | Treatment | Source bytes | Export bytes |
|---|---|---:|---:|
| dr-manoj-gupta-professional.webp | Removed frame, labels and graphics where present | 50902 | 48416 |
| dr-om-prakash-bharti-simple.webp | Removed frame, labels and graphics where present | 48378 | 44882 |
| dr-pradeep-kumar.webp | Removed frame, labels and graphics where present | 51930 | 51562 |
| dr-rajeev.webp | Removed frame, labels and graphics where present | 45222 | 51410 |
| dr-satish-kumar.webp | Removed frame, labels and graphics where present | 42514 | 50400 |
| dr-shyam-kishore.webp | Removed frame, labels and graphics where present | 65542 | 57262 |
| dr_akhalaquar_rahman.webp | Original photograph, square framing and conversion only | 1897146 | 56252 |
| dr_amitabh_chakravarti.webp | Original photograph, square framing and conversion only | 1893310 | 75422 |
| dr_md_tanweer_alam.webp | Original photograph, square framing and conversion only | 2010194 | 60398 |
| dr_nikhat_fatma.webp | Original photograph, square framing and conversion only | 1923327 | 62898 |
| dr_nikhil_arya.webp | Removed wall slogan and graphic | 129503 | 72956 |
| dr_nishit_anand.webp | Original photograph, square framing and conversion only | 1882824 | 59728 |
| dr_sp_jha.webp | Original photograph, square framing and conversion only | 1926435 | 62250 |
| ajay-prasad-rai-no-logo.webp | Removed frame, labels and graphics where present | 69572 | 79784 |
| gopal-kumar-mishra.webp | Removed frame, labels and graphics where present | 56350 | 56320 |
| mr-abhinaba-chanda.webp | Removed frame, labels and graphics where present | 67820 | 81394 |
| raman-kumar-jha.webp | Removed frame, labels and graphics where present | 50824 | 50848 |
| shobha-topno.webp | Removed frame, labels and graphics where present | 40778 | 43446 |
| umesh-kumar.webp | Removed frame, labels and graphics where present | 50334 | 69682 |
| md-talha-salim.webp | Removed frame, labels and graphics where present | 42180 | 49348 |

The combined source size changed from 12,345,085 to 1,184,658 bytes (90.4% smaller before Next Image transformations). This is a file-size comparison, not measured network traffic. TypeScript, ESLint, production build, SQLite portal and booking regressions, SEO for 14 sitemap entries and whitespace checks passed. Signed-out Chrome verified all mappings, decoded square portraits, equal heights, badges and booking controls at 320, 390, 768, 1024, 1280, 1440 and 1920 px. Authenticated CMS previews passed at 320, 768 and 1440 px. Desktop, tablet and phone captures were inspected outside the repository. No horizontal overflow or browser errors were observed. No publication controls, client approval flags, appointments or production data changed.

Local SQLite defaults permit only the supplied team records and matching static paths to display without an independent client approval. Changes to the content require normal approval. Publication requires an authorized CMS publisher, a name, public photo, alt text and a management designation or clinical designation/qualifications. Departments are optional. For future Netlify release, secure actual client approval, include the authorized static WebPs in the deployment, verify the URLs, then publish approved CMS records with those paths. Never copy local-only flags into production. No persistent Netlify filesystem is required.

| Profile | Private original | Supplied or existing information |
|---|---|---|
| Dr. Manoj Gupta | dr-manoj-gupta-professional.webp | Nephrology, MBBS, DNB (Internal Medicine), MNAMS, DNB (Nephrology) |
| Dr. Om Prakash Bharti | dr-om-prakash-bharti-simple.webp | Neurosurgery, MBBS, MS (Neurosurgery) |
| Dr. Pradeep Kumar | dr-pradeep-kumar.webp | Oral and Maxillofacial Surgeon, Oral & Maxillofacial Surgery |
| Dr. Rajeev Kumar | dr-rajeev.webp | Emergency & General Medicine, MBBS (RMO) |
| Dr. Satish Kumar | dr-satish-kumar.webp | Anesthesiologist, Anesthesiology |
| Dr. Shyam Kishor | dr-shyam-kishore.webp | General & Internal Medicine, MBBS, MD (General Medicine) |
| Mr. Abhinaba Chanda | mr-abhinaba-chanda.webp | Administrator |
| Mr. Ajay Prasad Rai | ajay-prasad-rai-no-logo.webp | Hospital Operations & Patient Care, Sr. Consultant – Fatma Hospital |
| Gopal Kumar Mishra | gopal-kumar-mishra.webp | Senior Accountant Manager |
| Raman Kumar Jha | raman-kumar-jha.webp | TPA Coordinator cum Billing Executive |
| Umesh Kumar | umesh-kumar.webp | Marketing Manager |
| Shobha Topno | shobha-topno.webp | Head of Nursing. Confirm the official Nursing department label. |
| Md. Talha Salim | md-talha-salim.webp | DMLT, DMRT, BEMS. Confirm qualifications, designation and department. |

Confirm all management titles, departments and portrait permissions before publication. No independent approved staff roster was available. Keep originals in owner-only, Git-ignored `.hms/portraits/` outside public and build tracing. Preserve a secure hospital-controlled backup before moving workspaces. The local SQLite preview uses section permissions, fixed IDs, no-store responses and unoptimized private image requests. Release requires separately approved public media paths and CMS validation. Private originals are never deployment inputs.

Use the same loopback host for sign-in and preview. This review instance uses disposable SQLite on port 3123. Do not store login credentials in project files.

- [Admin](http://127.0.0.1:3123/admin) → Website CMS → [DOCTORS](http://127.0.0.1:3123/admin?tab=cms&section=DOCTORS), [management](http://127.0.0.1:3123/admin?tab=cms&section=management), [clinicalStaff](http://127.0.0.1:3123/admin?tab=cms&section=clinicalStaff).
- [Carousel](http://127.0.0.1:3123/admin/preview/home), [Directory](http://127.0.0.1:3123/admin/preview/doctors), [About Us teams](http://127.0.0.1:3123/admin/preview/about). These section previews read the latest saved revisions including drafts.
- Before this publication neither local database had saved revisions for these sections. The isolated review instance now has management and clinicalStaff revisions. Before any remote release, inspect latest saved and live revisions, compare by permanent ID, flag name and ID conflicts, retain customized fields, order and booking restrictions, merge confirmed changes into a draft, review the diff and preview before publishing. Preserve revision history and archived IDs. Do not reset the CMS.

Verified on the local production build with isolated SQLite and Chrome at 320, 390, 768, 1024, 1280, 1440 and 1920 px. All three previews showed equal-height cards within groups, no horizontal overflow, broken portraits or console errors. Management used 1/2/3 columns. The 13 private responses matched 682,346 original bytes. Anonymous, old static and optimizer image requests failed. Signed-out preview pages returned a streamed not-found shell without private content. Checks passed for both department filters, search, 11 appointment selections, three booking rejections, synthetic history preservation, publication, archival, access control, patient isolation, enquiries and SEO across 14 sitemap URLs.

The previously pending production rebuild and portal regression run passed with the final CMS safeguards and local team publication changes. TypeScript, ESLint, Git whitespace checks, SEO across 14 sitemap URLs and public interactions passed. Verified the signed-out About Us page at 320, 390, 768, 1024, 1280, 1440 and 1920 px in Chrome. All seven images decoded, management rows were equal height, and no overflow, broken portraits, booking buttons on team cards or browser console errors appeared. The management grid used one, two and three columns respectively across phone, tablet and desktop. Before the later local doctor publication, the six doctor portraits also passed private-only access checks. Their separate public copies are now intentionally accessible locally. Isolated tests passed for restricted publishing, unapproved edits, publication, unpublication, archiving, 13 active doctors, 11 bookable doctors, one archived doctor, patient isolation and enquiries. No commit, push, deployment or production database access. Other browsers, physical devices, client authorization for production and remote reconciliation remain outstanding.

### Git and deployment history

- `3a0f202` merged the public site and portal work on 2026-12-12. `df6d1a4` refined SEO and structured data. The production exception (digest `2977340932`) was reproducible with an unwritable SQLite path on both sides of the SEO change. The exact live stack was unavailable.
- `54f08bc` separated Netlify public rendering from local SQLite. When production storage is unconfigured, the public catalog renders and storage-dependent APIs return HTTP 503. The newer patient-facing phone fallback is local.
- `c9d2c6c` isolated development output in `.next-dev` from production `.next`. Previously a production build could clear active development CSS and JavaScript. Seven development assets stayed available before, during and after the concurrent build test.
- Earlier deployment baseline was `c9d2c6cf369c5a7fa9a153d6241358fbef7bfd5e`. Subsequent local commits on `main` are `7bc4148` (contact/enquiry enhancements), `b3f5725` (`HeroCarousel`), `0beb8dc` (doctor images and portrait handling), and `8e3bb26` (23-doctor profile and directory refactor, current `HEAD`). Running `npm run build` updates `next-env.d.ts` between `./.next-dev/types/routes.d.ts` and `./.next/types/routes.d.ts`. Keep Git-ignored `.hms/`, `.env*`, and local portrait WebPs out of remote deployments until approved.
- Last observed [Netlify deployment](https://fatma-hms.netlify.app/) after that push returned HTTP 200 for 19 page URLs. Two CSS, 26 JavaScript and 11 font assets passed. The public media probe returned the explicit storage-unavailable 503. No subsequent local work has been deployed. Preserve the entire working tree, including the new untracked files.

### Dr. Fatma’s review register

| # | Client request | Disposition |
|---|---|---|
| 1 | Replace the artificial-looking landing image with a real FH photograph | Hero controls ready. Original client photograph pending. |
| 2 | Complete the roster with on-call and duty doctors | Controls ready. No unverified people or assignments added. |
| 3 | Prominently feature IVF with the associated IVF centre | Homepage highlight prepared and unpublished. |
| 4 | Recognize the Corona Warrior Award received by FH doctors | Awards collection ready. Recipient and certificate evidence pending. |
| 5 | Prepare Founder’s Message, Vision and Mission for later copy | Editable About content ready. New entries unpublished. |
| 6 | Track every website-originated OPD booking | Basic leads exist. Structured tracking is Phase 3D. |
| 7 | Daily, weekly, monthly and custom date-range booking reports | Phase 3E. |
| 8 | Automatically alert Preeti on WhatsApp after successful online OPD receipt | Phase 3F. No automated sends. |
| 9 | Track monthly website footfall and visitor analytics | Phase 3G. No analytics integration active. |
| 10 | Use only client-approved FH customer numbers | Central controls implemented. Existing seed numbers await confirmation. |
| 11 | Additional client feedback will follow | Keep this register open. |

### Local CMS navigation and publication state

Run `npm run dev` and sign in at [local admin](http://localhost:3000/admin) with an authorized account. Open **Website CMS** and select the exact section key. These URLs assume port 3000. The active portal selects the first permitted section if the requested one is unavailable.

| Local path | Controls and current status |
|---|---|
| [`/admin?tab=cms&section=hospitalImages`](http://localhost:3000/admin?tab=cms&section=hospitalImages) | Choose an existing public image or enter its path and edit `heroAlt`. Original consultation image retained. A replacement requires matching alt text. |
| [`/admin?tab=media`](http://localhost:3000/admin?tab=media) | Upload approved public PNG, JPEG or WebP images and copy media paths. Never upload patient files here. |
| `/admin?tab=ivf` | IVF & Fertility Care. Requires cms.ivf to edit and cms.publish to release. See the current local review entry. |
| [`/admin?tab=cms&section=awards`](http://localhost:3000/admin?tab=cms&section=awards) | Repeatable title, recipients, issuer, year, description and photos for `/about#awards`. No Corona Warrior details published. |
| [`/admin?tab=cms&section=institution`](http://localhost:3000/admin?tab=cms&section=institution) | `leadership` supports multiple headings, names, designations, messages, portraits and optional signatures. Founder’s Message is hidden. New `vision` and `mission` entries are individually disabled. Existing About copy and medical leadership remain visible. |
| [`/admin?tab=cms&section=HOSPITAL_CONFIG`](http://localhost:3000/admin?tab=cms&section=HOSPITAL_CONFIG) | Edit public desk purpose, number, WhatsApp availability, visibility and verification. See section 2. |
| [`/admin?tab=cms&section=DOCTORS`](http://localhost:3000/admin?tab=cms&section=DOCTORS) | Edit the single roster, classifications, availability, booking, visibility and publication. See section 5. |
| [`/admin?tab=doctors`](http://localhost:3000/admin?tab=doctors) | Read the published roster and operational availability with `doctors.read`. Editing belongs in Website CMS. |

Use `cms.<section>` to edit, `cms.publish` additionally to publish or schedule and `cms.media` for public uploads. The editor supports **Save draft**, **Preview fields**, UTC scheduling, **Approve & publish**, history and restore-to-draft. Preview displays fields. It is not a rendered staging site. An item’s `published` flag and an eligible published revision are both needed for new content to appear. Test fixtures were disposable. No live CMS publication was performed.

### Phase 3A database readiness

- Target only SPRINT / FATMA-HOSPITAL (`pmulfsjzgeltjtmwphfl`), Seoul (`ap-northeast-2`), shared PostgreSQL transaction pooler on port 6543. Leave the unrelated sprint-hb project untouched. Client-reported Data API disabled and automatic RLS enabled still require administrative verification.
- Ignored `.env.local` has `HMS_DATABASE=sqlite`, an empty `SUPABASE_DB_URL` and a configured `SUPABASE_DB_CA`. The server-only `pg` pool enforces certificate validation. The default trust chain initially failed. With the Supabase CA, hostname verification and TLS 1.3 succeeded. No authenticated session was established.
- The local SQLite quick check passed. All ten local table column lists matched `supabase/hms.sql` in order. This compares definitions only. The earlier local inventory found seeded roles and no users, operational records, media or CMS revisions. Recheck before deciding on initialization or import.
- Enter the password locally without echo, percent-encode the URI password and never put secrets in chat, client variables, commits or logs. Verify target identity, authentication, pooler behavior, private `hms` schema, indexes, constraints, RLS, least-privilege runtime grants, organization access and MFA. Verify persistence with authorized synthetic records after preparation.
- Obtain separate approval before any remote schema modification. Back up and test restore before transfers. Review the region, retention and healthcare privacy requirements before real records. `npm run db:prepare` is for approved initialization. `npm run db:import` is a separate approved transfer to an empty target. Neither has been run against Supabase. Configure Netlify Functions with server-only settings after verification and approval. Confirm `SITE_URL` independently.

## 1. Project Summary

- Repository: `SprintHB/Fatma-HMS`
- Working directory: repository root (`Fatma-HMS`). Use relative paths across workstations.
- Project name: `fatma-hospital`
- Package version: `1.0.0`
- Type: private, responsive Next.js healthcare website
- Framework: Next.js `15.5.29` App Router
- UI runtime: React `19.1.1`, React DOM `19.1.1`
- Language: strict TypeScript `5.8.3`
- Styling: Tailwind CSS `3.4.17`, PostCSS, custom CSS
- Icons: Lucide React
- Fonts: Inter and Plus Jakarta Sans loaded from Google through `next/font/google`
- Rendering model: server-rendered route/layout shells plus client components for navigation, filters, carousels, forms, and modals
- SQLite remains the local default. Supabase PostgreSQL is available through the server-only database adapter. No live Supabase migration has been run.
- Package manager metadata: `package-lock.json` is present
- Earlier tests used Node.js 24. The latest local session used Node.js 26.12.1. The built-in `node:sqlite` module can emit an experimental warning.

Primary run and validation commands:

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
npm run start
```

Package scripts:

- `dev`: `next dev`
- `build`: `next build`
- `start`: `next start`
- `lint`: `eslint .`
- `typecheck` runs `tsc --noEmit`.
- `db:prepare`: `node scripts/supabase.mjs` (applies `supabase/hms.sql` to `SUPABASE_DB_URL`)
- `db:import`: `node scripts/supabase.mjs --import-sqlite` (one-time transactional import from SQLite into an empty Supabase `hms` schema)
- `setup:admin`: `node scripts/setup-admin.mjs` initializes the single `admin` account once per database and prints a generated password. Check the selected database first. Repeating setup does not reset an existing account. Use **My login credentials** at `/admin?tab=password` to set a personal login ID and password. The internal root ID stays stable. The login ID lives in settings, and saving revokes existing admin sessions. Never record credentials in project documentation.
- Runtime dependencies (`package.json`): `next` `15.5.29`, `react` `^19.1.1`, `react-dom` `^19.1.1`, `lucide-react` `^0.468.0`, `pg` `^8.23.1` (plus `@types/pg` `^8.23.1` in devDependencies).
- After a production build, `node scripts/check-portals.mjs` starts a temporary server with a separate database and tests role management, record visibility, report access, publishing and account revocation.
- `node scripts/check-seo.mjs [baseUrl]` verifies `/robots.txt`, `/sitemap.xml`, canonical URLs, Open Graph/Twitter metadata, `noindex` headers/tags on portal and unpublished legal routes, and JSON-LD `@graph` types against a running server.

### Merged public website and portal changes

- Completed the UI/UX refinement across 16 public URLs, including the six blog articles and the gallery. The three authenticated portals are separate from this count.
- Standardized padding, margins, section spacing, container alignment, typography, forms, cards and responsive layouts. Shared rules live in `src/app/globals.css`.
- The homepage uses manual carousels for 17 specialty listings and 23 locally listed doctors. Specialty links use `/#centre-<id>` to select a detail panel. Section 8 records earlier responsive measurements.
- The merged UI reads published CMS data through the site provider. The five new enquiry-only centres remain outside the doctor filters and appointment selectors.
- The proposed header and top navbar redesign was discussed and cancelled. Retain the existing design.

### Accepted UI/UX refinement — local production build

The later polish retained the original brand, page order, motion, navigation design and authentic portraits. It tightened section spacing and the hero, reduced desktop header height, improved photo-caption contrast, corrected the story link and made the homepage gallery two columns on phones. Desktop dropdowns gained keyboard controls. The drawer and dialogs gained focus handling and larger touch targets. The proposed bottom action bar and section reordering remain unapproved.

Shared enquiry handling adds validation, pending controls, inline errors and receipt messages only after an acknowledged insert. Package enquiries retain the selected package. In the known storage-unavailable state the local UI offers telephone assistance before collecting details. FAQ answers distinguish receipt from confirmation, explain patient sign-in for reports and advise calling ahead for Sunday camps. Footer accreditation wording was aligned to entry-level pre-accreditation. Claims still need hospital evidence.

| Chrome viewport | Homepage before polish | Homepage after polish | Reduction |
|---|---:|---:|---:|
| 1440 px | 10,065 px | 9,725 px | 3.4% |
| 1280 px | 10,087 px | 9,734 px | 3.5% |
| 1024 px | 9,876 px | 9,585 px | 2.9% |
| 768 px | 12,434 px | 11,510 px | 7.4% |
| 390 px | 17,171 px | 14,927 px | 13.1% |
| 320 px | 17,548 px | 15,653 px | 10.8% |

The comparison used the then-live site and the updated local production build. At 1440 px the hero changed from 746 to 682 px, introduction 1,205 to 1,173 px, centres 709 to 693 px and doctors 832 to 816 px. The gallery changed from 1,731 to 1,063 px at 768 px, 3,259 to 1,192 px at 390 px and 2,881 to 1,169 px at 320 px. Section 8 retains the separate earlier carousel comparisons. Phase 3 with unpublished defaults retained the 9,725 px desktop homepage height.

### Netlify optimization — measured locally, awaiting deployment

| Metric | Before | After |
|---|---:|---:|
| Homepage First Load JS, Next build | 153 kB | 139 kB |
| Browser JavaScript transfer | 157,054 B | 143,022 B |
| Desktop image transfer, 33 requests each | 543,148 B | 390,938 B |
| Desktop total transfer, full scroll | 866,920 B | 701,419 B |
| Mobile logo, 2× pixel density | 22,980 B | 8,272 B |
| Desktop / mobile speculative route requests | 8 / 6 | 0 / 0 |
| Homepage JS requests | 10 | 9 |
| Font transfer | 2 files, 75,532 B | unchanged |

- Chrome tests used cache-disabled local production builds at 1440 px and 390 px. Desktop transferred 28.0% fewer image bytes and 19.1% fewer total bytes. At 10,000 equivalent desktop full scrolls that projects to about 1.65 GB less transfer. Mobile full scroll was 866,624 vs 859,003 B with 25 vs 27 images. Lazy loading varied, so do not extrapolate mobile savings. The apparent 3,840 px image was a fallback URL with no corresponding download.
- Selected internal links skip speculative prefetch. The first actual navigation can take longer. `src/lib/centreHref.ts` isolates the URL helper and the server selects featured gallery entries. Responsive widths reduce overfetch while keeping the original assets. Monitor transformation variants after release.
- Keep request-scoped React caching for `site()` and dynamic rendering for CMS publication and authenticated workflows. No shared HTML cache was added. Admission and contact submissions without a department avoid one CMS lookup each. The public static asset cache remains intact. Admin, staff, patient, portal, enquiry and report paths have explicit `private, no-store` headers.
- Local `netlify.toml` skips only documentation-only revisions involving `README.md`, `memory.md` and Markdown below `docs/`. A simulation matched 3 of 29 first-parent revisions. Missing history and same-commit rebuilds proceed. The rule has not been verified on Netlify. No actual account credit savings have been measured. Batch approved releases, limit production probes and avoid unnecessary deployments.

### Latest verification evidence — local only

- Phase 3 TypeScript, ESLint, production build and isolated `scripts/check-portals.mjs` passed. The two image lint warnings in earlier historical entries were absent in the latest run. Homepage First Load JS stayed at 139 kB. The earlier 48 ms local first contentful paint sample is not a production benchmark.
- Chrome checked 16 public URLs and three portal entry routes at 1440, 1280, 1024, 768, 390 and 320 px. All 114 combinations passed horizontal overflow checks. Separate disposable published fixtures exercised IVF, awards, multiple leadership messages and doctor classification filters at those widths. No client content was published.
- Regression coverage included all four enquiry types, authentication, role and department boundaries, session revocation, cross-patient isolation, protected PDFs, CMS edit permissions, drafts, publication validation, hidden content, contact controls, legacy doctor upgrades, duplicate rejection and blocked appointment submissions. These tests used temporary SQLite data.
- Local checks covered 19 HTTP routes, 2 CSS, 42 JavaScript and 11 font assets, 14 sitemap entries, robots and six structured data types. Earlier checks included all 17 specialty selections, both carousel swipes, doctor filter reset, keyboard navigation, modals, gallery and FAQs. Simulated Chrome checks do not establish physical-device compatibility or full WCAG conformance.

## 2. Hospital Identity and Source-of-Truth Data

`src/data/hospitalData.ts` supplies seed data. `src/lib/catalog.ts` defines editable sections. The server merges eligible published revisions over these defaults. Editing a seed value will not override an already published section.

Configured hospital details (seed copy, subject to FH approval):

- Name: Fatma Hospital
- Short name: Fatma
- Tagline: A Complete Multispeciality Hospital with Trauma Centre
- Facility profile: 150-Bed Multispeciality Hospital with Trauma Centre, ICU, NICU & HDU
- Accreditation copy: Seemanchal's First NABH (Entry Level) Pre-Accredited Hospital
- Quality motto: Another Step Towards Patient Safety & Quality Care
- Address: NH-31, Line Bazar, Near Kaptan Pul, Purnea, Bihar - 854301
- Website: `https://www.fatmahospitalpurnea.com`
- Instagram: `@fatmahospitalpurnea`
- Instagram URL: `https://www.instagram.com/fatmahospitalpurnea/`
- Email: `fatmahospitalpurnea@gmail.com`

Seed contacts awaiting FH confirmation. `src/lib/contacts.ts` converts legacy fields to `HOSPITAL_CONFIG.contacts` and derives public display and dialing values. The About page and doctor schedule now resolve centrally. Use `{hospitalPhone}` in schedules. Existing numbers remain available with verification flags initially false. Changed visible numbers and new WhatsApp assignments require verification. Emergency and helpline must remain visible. At most one visible WhatsApp destination is allowed. Never store staff notification numbers here.

Historical seed numbers:

- Main emergency/phone: `+919297933313` / displayed `9297933313`
- Secondary helpline: `+919065528676` / `9065528676`
- OPD desk: `+919102137005` / `9102137005`
- Yuva Blood Centre: `+917061677031` / `7061677031`
- Ophthalmology desk: `+917699487048` / `7699487048`
- Ophthalmology alternate: `+919832264304` / `+91 98322 64304`
- WhatsApp: `919297933313`
- Emergency timing: Open 24/7
- General OPD timing: Mon–Sat 9:00 AM–8:00 PM; Sunday Emergency & IPD only
- Schedule note: Call OPD desk to confirm individual doctor slots

Known verification issue:

- `HOSPITAL_CONFIG.opdPhone` contains a nearby TODO: confirm the sixth digit, recorded as 3 versus 8.
- Confirm the OPD number, exact OPD hours, bed count, accreditation certificate, doctors, appointments, helplines, insurance panels, prices, ratings, testimonials, and award/review wording with hospital administration before production.
- The 60-page source PDF referenced in project discussions was not present in the workspace for independent verification.

Configured homepage metrics:

| Metric | Label |
|---|---|
| `12` | Clinical Departments & Specialities |
| `23` | Medical Team, derived from the visible local directory |
| `150+` | Hospital Beds & ICU/NICU |
| `24/7` | Trauma & Emergency |

Configured rating presentation:

- Rating: `4.8`
- Review count: `1,200+`
- Google review URL uses a Google Maps search for Fatma Hospital Purnea
- Rating and review values should be checked against the live Google Business Profile before launch

## 3. Current Routes

| Route | Implementation | Purpose |
|---|---|---|
| `/` | `src/app/page.tsx` | Main homepage |
| `/about` | `src/app/about/page.tsx` | Hospital overview, leadership, teams, awards, infrastructure, and OPD CTA |
| `/gallery` | `src/app/gallery/page.tsx` | Filterable hospital gallery (21 photos) and image lightbox |
| `/doctors` | `src/app/doctors/page.tsx` | Searchable 23-doctor local directory in three groups (`ItemList` JSON-LD) |
| `/specialities` | `src/app/specialities/page.tsx` plus layout | Eight interactive speciality detail panels |
| `/ivf` | `src/app/ivf/page.tsx` | Detailed IVF & Fertility Care page (returns 404 unless `ivf.published` is true) |
| `/contact` | `src/app/contact/page.tsx` | Contact information, on-demand map, and enquiry submission |
| `/blogs` | `src/app/blogs/page.tsx` | Searchable/category-filtered health article listing |
| `/blogs/[slug]` | `src/app/blogs/[slug]/page.tsx` | Article resolved from published content (`BlogPosting` + `BreadcrumbList` JSON-LD) |
| `/careers` | `src/app/careers/page.tsx` | Searchable roles, application modal, and talent pool |
| `/privacy` | `src/app/privacy/page.tsx` | CMS-backed privacy page or draft placeholder (`noindex` while CMS text is empty) |
| `/terms` | `src/app/terms/page.tsx` | CMS-backed terms page or draft placeholder (`noindex` while CMS text is empty) |
| `/admin` | `src/app/admin/page.tsx` | Central administration, roles, accounts, operations and Website CMS (`noindex`) |
| `/admin/preview/[view]` | `src/app/admin/preview/[view]/page.tsx` | Authenticated local draft preview for `home`, `doctors`, and `about` (`noindex`) |
| `/patient` | `src/app/patient/page.tsx` | Personal records and appointment requests (`noindex`) |
| `/staff` | `src/app/staff/page.tsx` | Assigned role determines available modules (`noindex`) |
| `/robots.txt` | `src/app/robots.ts` | Crawler directives and sitemap link |
| `/sitemap.xml` | `src/app/sitemap.ts` | Dynamic XML sitemap across public routes and published blogs/legal pages |

API route handlers (`src/app/api/`):

- `POST /api/enquiry` (`src/app/api/enquiry/route.ts`): Stores `Appointment`, `Admission`, `Callback`, and `Contact` leads in `hms.records` (`kind='leads'`), validates doctor/department booking eligibility, and returns `{ id: "FH-..." }`.
- `POST /api/portal` (`src/app/api/portal/route.ts`): Handles login/logout, role CRUD, account CRUD, password/admin-login changes, media upload (`<= 5 MB`), CMS draft/publish/restore/cancel, and operational record creation/updates.
- `GET /api/media/[id]` (`src/app/api/media/[id]/route.ts`): Serves public CMS-uploaded images from `hms.media` (`Cache-Control: public,max-age=86400`).
- `GET /api/portraits/[id]` (`src/app/api/portraits/[id]/route.ts`): Serves local `.hms/portraits/` WebPs only to authenticated staff/admins with `cms.<group>` permission during `localReview` (`private, no-store`).
- `GET /api/report/[id]` (`src/app/api/report/[id]/route.ts`): Serves protected patient PDFs from `hms.records` after verifying session and `visible(actor, entry)` (`private,no-store`).

### Merge verification on 2026-12-12

- TypeScript, ESLint, the isolated Next.js production build and `scripts/check-portals.mjs` passed on the merged code. Portal tests used temporary SQLite data. Live Supabase connectivity and migration remain unverified.
- Headless Edge at a simulated 390 px mobile width opened the booking form after an early tap with JavaScript delayed, then navigated to Careers under network throttling. The same run checked Gallery, Specialities, Doctors, Blogs, all three sign-in screens and the on-demand contact map. No browser runtime errors were recorded.
- Earlier HTTP checks confirmed both temporary redirects returned 307 and an unknown blog slug returned 404. The homepage now renders the previously missing FAQ target by default.

### Low-bandwidth navigation

- The root provider sends shared configuration, navigation, departments and doctors. Home, careers and specialities supply route-specific data. The client context imports catalog types only. Avoid serializing the entire blog archive into every page.
- Modal forms load on demand from `ModalForms.tsx`. Hero links preserve early taps via URL fragments while hydration finishes. Test with delayed JavaScript as well as throttled networking.
- `src/app/loading.tsx` supplies navigation feedback. The hero image retains priority. Footer and partner images use responsive lazy loading. Footer links skip prefetch. The contact map loads on request.

## 4. Root Application Structure

### `src/app/layout.tsx`

- Imports global CSS.
- Loads Inter and Plus Jakarta Sans.
- Applies `lang="en-IN"` and font CSS variables.
- Forces dynamic rendering. `site()` reads published content and passes it into `SiteProvider` around `HmsModals`.
- Keep `SiteProvider` in `src/lib/site-context.tsx` as a client function component rendering `<Content.Provider>`. Exporting the context provider directly caused Next.js 15.5.29 Webpack to resolve a lazy element to Context during hydration. HTTP 200 and server-side tests missed it. Verify changes in a browser.
- Sets the default hospital title, description and WebP favicon. The homepage overrides metadata through CMS settings.
- Canonical URLs use the server-side SITE_URL override or the default https://www.fatmahospitalpurnea.com origin.

### Search and social metadata

- src/lib/seo.ts generates self-referencing canonicals, Open Graph metadata and Twitter cards. Homepage SEO fields come from the CMS. Article cards use their own cover images.
- /sitemap.xml includes eight public routes and the published blog slugs. With the six seed articles it has 14 entries. Legal pages join the sitemap when their CMS content is published. Until then they carry noindex.
- /robots.txt advertises the sitemap. The three login screens carry noindex and nofollow. Private report responses and operational API endpoints also set X-Robots-Tag.
- JSON-LD covers the hospital, website, visible FAQs, doctor directory, articles and article breadcrumbs. Run node scripts/check-seo.mjs against a running local server to verify metadata and sitemap coverage.

### `src/app/page.tsx`

Homepage section order:

1. `TopUtilityBar`
2. `Navbar`
3. `HeroSection`
4. `AboutTrustSection`
5. `CentresOfExcellence`
6. `HospitalStatsBar`
7. `DoctorsDirectory`
8. `CallbackBanner`
9. `HealthPackages`
10. `HospitalGallery`
11. `TestimonialsAndTPA`
12. `HealthBlogPreview`
13. `FaqSection`
14. `InsuranceAndTPA`
15. Additional CMS gallery when populated
16. `Footer`

The list shows the default order. `homepage.sections` controls standard section visibility. The independently gated IVF highlight fits between items 4 and 5. The doctor carousel requires a visible profile.

## 5. Centralized Clinical Data

### Departments

`CENTRES_OF_EXCELLENCE` contains nine entries:

1. `general-surgery-urology`
2. `obstetrics-gynaecology`
3. `neurosurgery`
4. `general-internal-medicine`
5. `ophthalmology`
6. `cardiology`
7. `blood-bank`
8. `dialysis`
9. `hdu`

The original four centres are:

- General & Laparoscopic Surgery & Urology
- Obstetrics & Gynaecology
- Neurosurgery
- General & Internal Medicine

`SPECIALITIES` contains eight entries:

1. `nephrology`
2. `orthopaedics`
3. `paediatrics`
4. `dentistry-critical-care`
5. `anaesthesiology-critical-care`
6. `oral-maxillofacial-surgery`
7. `emergency-general-medicine-rmo`
8. `general-specialist-care`

`src/lib/catalog.ts` derives `centreListings` from nine centres and eight specialities after applying CMS overrides. The `departments` array filters out entries marked `enquiryOnly`, leaving 12 bookable departments. Ophthalmology, Cardiology, Blood Bank, Dialysis and HDU link to `/contact`. CMS validation rejects doctor assignments to enquiry-only entries.

Each department includes:

- `id`
- `name`
- `shortName`
- `description`
- `procedures`
- Lucide-compatible `icon`
- `accent`
- optional `image`

### Doctor Roster

Current 2026 local roster in display order. The first 13 are consultants, followed by nine RMOs and one intensivist. Dr. Tanweer Alam is Director and Dr. Nikhat Fatma is Managing Director.

| Permanent ID | Doctor | Qualifications | Specialty or clinical role | Image | Action |
|---|---|---|---|---|---|
| `dr-md-tanweer-alam` | Dr. Tanweer Alam | MBBS, MS | General Surgery | Portrait | Booking |
| `dr-nikhat-fatma` | Dr. Nikhat Fatma | MBBS, DGO | Obstetrics & Gynaecology | Portrait | Booking |
| `dr-om-prakash-bharti` | Dr. Om Prakash Bharti | MBBS, MS, MCh (Neuro) | Neurosurgery | Portrait | Booking |
| `dr-satish-kumar` | Dr. Satish Kumar | MBBS, MD | Anesthesiology | Portrait | Contact |
| `dr-nishit-anand` | Dr. Nishit Anand | MBBS, MD | Paediatrics | Portrait | Booking |
| `dr-sp-jha` | Dr. Shri Prakash Jha | MBBS, D. Ortho, DNB (Ortho) | Orthopaedics | Portrait | Booking |
| `dr-amitabh-chakravarti` | Dr. Amitabha Chakraborty | MBBS, MS | Ophthalmology | Portrait | Booking |
| `dr-manoj-gupta` | Dr. Manoj Gupta | MBBS, DNB General Medicine, DNB Nephrology | Nephrology | Portrait | Booking |
| `dr-bageshwar-kumar` | Dr. Bageshwar Kumar | MBBS, MS | General Surgery | Initials | Contact |
| `dr-abhishek-anand` | Dr. Abhishek Anand | MBBS, D. Anaesthesiology | Anesthesiology | Initials | Contact |
| `dr-pradeep-kumar` | Dr. Pradeep Kumar Das | BDS, MDS | Oral & Maxillofacial Surgery | Portrait | Contact |
| `dr-nikhil-arya` | Dr. Nikhil Arya | MBBS, MD | Paediatrics | Portrait | Booking |
| `dr-shyam-kishor` | Dr. Shyam Kishore | MBBS, DNB General Medicine | General Medicine | Portrait | Booking |
| `dr-amarlok-kumar` | Dr. Amarlok Kumar | MBBS | Resident Medical Officer | Initials | Contact |
| `dr-akhlaqur-rahman` | Dr. Akhalaqur Rahman | MBBS | Resident Medical Officer | Portrait | Booking |
| `dr-abhishek-kumar` | Dr. Abhishek Kumar | MBBS | Resident Medical Officer | Initials | Contact |
| `dr-juhi-parag` | Dr. Juhi Parag | MBBS, DNB Medicine | Resident Medical Officer | Initials | Contact |
| `dr-naveen-kumar-singh` | Dr. Naveen Kumar Singh | MD Physician | Resident Medical Officer | Initials | Contact |
| `dr-naved-rafique-memon` | Dr. Naved Rafique Memon | MBBS | Resident Medical Officer | Initials | Contact |
| `dr-santosh-kumar` | Dr. Santosh Kumar | MBBS | Resident Medical Officer | Initials | Contact |
| `dr-amar-kumar-amrit` | Dr. Amar Kumar Amrit | MBBS | Resident Medical Officer | Initials | Contact |
| `dr-rajeev-kumar` | Dr. Rajeev Kumar | MBBS | Resident Medical Officer | Portrait | Booking |
| `dr-kumar-sumit` | Dr. Kumar Sumit | MBBS | Intensivist | Initials | Contact |

The archived record remains in CMS history. Internal service classifications, availability, scheduling, visibility and booking eligibility are independent. Do not reuse IDs. The booking form and enquiry API require a published eligible doctor in the selected department. Reassign blog authors before unpublishing a doctor. See the 14 December history for the earlier roster and portrait cleanup.

### Careers

`CAREER_OPENINGS` contains six openings:

1. Resident Medical Officer (RMO) – Emergency & IPD
2. Staff Nurse – ICU / NICU
3. OT & Surgical Scrub Nurse
4. Medical Laboratory Technologist
5. TPA & Cashless Billing Executive
6. Front Office & OPD Patient Coordinator

Each opening includes title, category, department, qualification, experience, shift type, location, summary, and three responsibilities.

### Milestones

`hospitalMilestones` contains:

- NABH Entry-Level Pre-Accreditation
- 24/7 Trauma, ICU & Level-2 NICU
- Community & National Day Celebrations
- “Pranam Purnia” Healthcare Award for Dr. Nikhat Fatma

### Health Packages

Three demo package cards are configured:

- Basic Health Checkup — 18 essential tests
- Maternity & Women's Care — 24 tests + consultation, featured
- Senior Citizen Package — 22 age-friendly tests

Price fields are commented out. Package names, inclusions, and pricing require hospital approval.

### Testimonials

Four entries include a Neha Singh 5-star Google review summary and three generic patient/family summaries. The Neha Singh entry is marked `isSummary: true`; it is not a verified verbatim quotation in this repository. Other testimonials and the Google rating/review totals require verification.

### FAQs

`hospitalFaqs` supplies six default answers. Keep the footer anchor in sync with homepage visibility.

### Cashless/TPA Partners

`CASHLESS_PARTNERS` contains 11 active entries by default.

#### Government Scheme

- Ayushman Bharat (PM-JAY)

#### Health Insurance

- SBI General Insurance
- Aditya Birla Capital Health Insurance
- Reliance General Insurance
- Niva Bupa Health Insurance
- ManipalCigna Health Insurance
- Care Health Insurance

#### TPA Partners

- Medi Assist Insurance TPA Pvt. Ltd.
- MDIndia Health Insurance TPA
- Raksha Health Insurance TPA
- Family Health Plan Insurance TPA Ltd. (FHPL)

MedSave Health Insurance TPA is commented out in the seed data. Its logo remains on disk.

Each partner has ID, name, short code, category, domain, support note, and local logo path. `partners` remains available as a compatibility name-only array derived from the typed catalog.

## 6. Blog Dataset and Routes

`BlogPost` includes slug, title, category, summary, read time, publication date, active doctor author ID, local cover image, key takeaways, and structured sections.

Six articles are configured:

| Slug | Title | Category | Author |
|---|---|---|---|
| `7-major-body-changes-during-pregnancy` | 7 Major Body Changes During Pregnancy & When to Consult Your Gynaecologist | Obstetrics & Gynaecology | Dr. Nikhat Fatma |
| `5-golden-rules-for-normal-delivery` | 5 Golden Rules for a Safe and Smooth Normal Delivery | Maternity Care | Dr. Nikhat Fatma |
| `pregnancy-dos-and-donts-guide` | Pregnancy Care Guide: Essential Do’s and Don’ts for Expectant Mothers | Women's Health | Dr. Nikhat Fatma |
| `constipation-and-piles-prevention` | Why Constipation Leads to Piles—Early Symptoms & Modern Laser Care | General & Laser Surgery | Dr. Md. Tanweer Alam |
| `understanding-hernia-laparoscopic-repair` | Understanding Hernia: Common Causes & Benefits of Laparoscopic Surgery | Laparoscopic Surgery | Dr. Md. Tanweer Alam |
| `kidney-and-gallbladder-stones-minimally-invasive-care` | Types of Stones & Modern Minimally Invasive Treatments (PCNL, RIRS & Laparoscopy) | Urology & Surgery | Dr. Md. Tanweer Alam |

Blog behavior:

- `/blogs` sorts by publication date descending.
- Listing supports title/topic search and category filters.
- Article pages and metadata use the published blog catalog on each request.
- Unknown blog slugs call `notFound()` and produce HTTP 404.
- Article metadata includes title, description, Open Graph article metadata, and cover image.
- Article pages show cover image, author, department, key takeaways, structured sections, medical disclaimer, related articles, and preselected OPD booking.
- The author resolution uses active doctor IDs; no stale short Tanweer ID is accepted.
- Content is general patient education and not personal medical advice.

## 7. Shared Layout and Navigation Components

### `TopUtilityBar.tsx`

- Desktop-only dark navy utility strip.
- Shows address, 24/7 emergency status/phone, Google rating, WhatsApp, and report action.
- Report action links to patient lab reports.

### `Navbar.tsx`

- Frosted sticky header with scroll-shadow behavior.
- Active-route detection.
- Desktop About, Centres of Excellence, Specialities, Doctors, Health Blog, and Careers-style navigation.
- Centres mega-menu lists all nine centres.
- Specialities mega-menu uses the eight specialities plus a diagnostics/laboratory item.
- Mobile drawer with animated/open-close handling, expanded menu sections, emergency call, and OPD booking.
- Locks body scroll and closes on Escape while open.

### `BrandEmblem.tsx`

- Shared Next.js `Image` logo component.
- Uses `/images/fatma_logo.webp` (`width={220}`, `height={60}`, responsive `sizes`).

### `Footer.tsx`

- Light-slate enterprise footer with hospital brand, trust pills, social/route actions, 17 `centreListings` links (`/#centre-<id>`), quick links (Doctors Directory, Gallery, Careers, Health Blog, Health Packages, Admission Enquiry, Patient Testimonials, FAQs), OPD schedule, map preview, and `/staff` login button.
- Uses `/images/Fatma_Hospital.webp` as a lazy reflection/background image (`quality={55}`).
- Floating desktop call and WhatsApp dock (hidden when `phone` / `whatsapp` are disabled in CMS).
- Social icon links currently route to `/contact` rather than distinct social URLs.
- Legal links (`/privacy`, `/terms`) are not currently linked in the footer.

### `PageHero.tsx`

- Shared responsive architectural sub-header for About, Doctors, Specialities, Contact, Blogs, Careers, Privacy, and Terms. (Gallery uses a dedicated header block in `src/app/gallery/page.tsx`.)
- Includes eyebrow, title, subtitle, breadcrumb, contextual address/helpline actions, and variant-specific side panels.

## 8. Homepage Components

### `HeroSection.tsx` & `HeroCarousel.tsx`

- Accreditation callout, CMS-driven heading/accent, `HeroCarousel` (5 slides: CMS `hero`/`heroAlt` plus `hero-smile`, `consultation-hero`, `infrastructure`, `happy-journey-home` under `/images/home_hero/`, with play/pause, touch swipe, Left/Right keys, IntersectionObserver pause, and reduced-motion support).
- Appointment and story actions (`#open-appointment` fallback fragment for pre-hydration taps; `#about` story anchor).
- Quick actions cover Admission Enquiry (`#open-admission`), Book OPD Appointment (`#open-appointment`), Health Packages (`#health-packages`), and Online Lab Reports (`/patient?tab=reports`).

### `AboutTrustSection.tsx`

- Server component reading `hospitalImages`, `institution`, `awards`, and `hospitalMilestones` via `site()`.
- Hospital overview, exterior image, `LeadershipMessages`, published `vision`/`mission` cards, `Awards`, and four milestone cards.

### Homepage carousel measurements

Before the carousel change, the 12-to-17 expansion added Ophthalmology, Cardiology, Blood Bank, Dialysis and HDU. The grid pass covered 15 widths from 320 to 1920 px and 68 homepage, navigation and footer link checks. Historical lint results below refer to their respective builds.

Both tables below use local production builds in headless Chrome at device scale factor 1. Heights are rounded CSS pixels for the full `#centres` and `#doctors` sections, including padding, headings, controls and content, after fonts and images loaded.

### `CentresOfExcellence.tsx`

- A manual single-row carousel replaced the original 17-card grid. It shows two cards below 640px, three from 640px, five from 1024px and six from 1376px. It preserves the order and icons from `src/components/ui/departmentIcons.ts`.
- Buttons page through the row without changing the chosen service. Touch scrolling, arrow keys, Home, End and the “Explore All 17 Specialties” dialog support navigation. Direct links reveal the selected card. There is no autoplay.
- The compact panel maintains a 16:9 image area. The descriptions share one grid cell to reserve the height of the longest entry while displaying only the selected content.
- Earlier local production-build checks covered all 17 selections at seven widths, 16 responsive widths and all 17 footer fragments in Chrome. TypeScript and the build passed. ESLint reported the two existing image warnings.
- Each `/#centre-<id>` link opens the matching panel with an image or medical icon and the appropriate enquiry or consultation action.

The 119 selection checks covered 320, 390, 640, 768, 1024, 1280 and 1440px. Titles, decoded images and enquiry actions matched each service. Section height stayed stable across selections with no page overflow. Card visibility passed at 16 widths from 320 to 1920px, including each breakpoint. Both arrows worked at four widths. Simulated swipe, keyboard controls, the specialty list and appointment dialog also passed without submitting a form.

The baseline was commit `69e4820`. Both measurements used General & Laparoscopic Surgery & Urology. The old tablet and phone grids had six and nine rows respectively.

| Viewport | Visible cards | Before | After | Saved | Reduction |
|---|---:|---:|---:|---:|---:|
| 1440 × 900 | 6 | 1,271 px | 709 px | 562 px | 44.2% |
| 1280 × 800 | 5 | 1,271 px | 709 px | 562 px | 44.2% |
| 768 × 1024 | 3 | 1,799 px | 780 px | 1,019 px | 56.6% |
| 390 × 844 | 2 | 2,546 px | 992 px | 1,554 px | 61.0% |

### `HospitalStatsBar.tsx`

- Four animated metrics from `hospitalStats`.
- Server HTML contains the configured values before the observer animation. Reduced-motion users see the final values.

### `DoctorsDirectory.tsx`

- The homepage replaced its desktop and tablet grids and earlier phone scroller with a single manual carousel. It shows four cards from 1376px, three from 1024px, two from 640px and one with a next-card preview below 640px when multiple matches exist. No autoplay or looping.
- At the original carousel review, all 12 doctors retained their original order, photographs, names, titles, qualifications, highlights and schedules. Top-aligned 4:3 Next.js portraits, equal card heights, aligned appointment buttons and the Director and Managing Director badges use the shared doctor data.
- A specialty dropdown replaces the horizontal filter pills. Changing the specialty resets to the first match. A live range counts fully visible doctors. Previous and next buttons, touch scrolling, Left, Right, Home and End support navigation. View All Doctors opens the searchable `/doctors` directory.
- The homepage section reserves space for the fixed contact buttons where necessary. No shared controls, other sections, routes or booking logic changed in this pass.
- Chrome checks at 22 widths from 320px to 1920px verified the card count, equal heights, button alignment and no page overflow. Tested all specialty options, reset behavior, navigation limits and keyboard controls at four widths. Verified simulated swipe and the directory link. All 12 portraits, profile details and appointment doctor/department selections passed at both 390px and 1440px without form submission.
- TypeScript and the production build passed. ESLint reported only the existing image warnings in `InsuranceAndTPA.tsx` and `Footer.tsx`. Browser emulation does not cover physical-device or cross-browser testing.

The doctors baseline included the updated Centres of Excellence carousel. Both measurements used All specialists with the first doctor in view. The tablet layout previously had six rows. The phone layout already used a single row, limiting the reduction while retaining full profile details and booking controls.

| CSS viewport | Visible cards after | Before | After | Height saved | Reduction |
|---|---|---:|---:|---:|---:|
| 1440 × 900 | 4 | 3,070 px | 832 px | 2,238 px | 72.9% |
| 1280 × 800 | 3 | 3,070 px | 854 px | 2,216 px | 72.2% |
| 768 × 1024 | 2 | 4,112 px | 783 px | 3,329 px | 81.0% |
| 390 × 844 | 1 + preview | 948 px | 833 px | 115 px | 12.1% |

### `CallbackBanner.tsx`

- Client-side second-opinion/callback form.
- Validates basic phone/required fields.
- Saves a callback lead through `/api/enquiry` before showing success.

### `HealthPackages.tsx`

- Three package cards.
- Mobile carousel behavior and desktop grid.
- Package enquiry opens the shared appointment modal and includes the selected package name.
- Prices are not configured.

### `HospitalGallery.tsx`

- Renders the homepage "Inside Fatma Hospital" grid using the 8 `featured` entries from `GALLERY_IMAGES` (with `GalleryImageCard` and `GalleryLightbox`) and links to `/gallery` (`View All 21 Photos`).

### `TestimonialsAndTPA.tsx`

- Google rating summary and configured testimonials.
- Uses `CarouselControls` with `responsive` mode and keyboard Left/Right/Home/End scrolling.

### `HealthBlogPreview.tsx`

- Shows three newest articles.
- Links to `/blogs`.

### `FaqSection.tsx`

- Accessible single-open FAQ accordion.
- Reads `hospitalFaqs` from the site provider.

### `InsuranceAndTPA.tsx`

- 11 partner cards by default.
- Filters: All, Government Scheme, Health Insurance, TPA Partner.
- Local logo primary path plus remote fallback behavior.
- Monogram fallback for failed logos.
- Admission document/helpdesk strip and cashless eligibility disclaimer.
- Opens the shared admission modal.

## 9. Dedicated Page Components

### About

- `src/app/about/page.tsx`
- Campus image (`/images/Fatma_Hospital.webp`), `LeadershipMessages`, Mission/Vision/Core Values cards (merging published CMS `institution` overrides), Medical Leadership (`dr-md-tanweer-alam` & `dr-nikhat-fatma` resolved from `DOCTORS`), `TeamSection` (`Leadership & Management Team` & `Clinical Support Team`), `Awards`, 6 infrastructure cards (trauma centre, ICU, Level-2 NICU, 24-hour dialysis, modular OT, 24/7 diagnostics & pharmacy), `/gallery` links, and OPD CTA.

### Gallery

- `src/app/gallery/page.tsx` + `src/components/gallery/` (`GalleryBrowser.tsx`, `GalleryImageCard.tsx`, `GalleryLightbox.tsx`).
- Displays 21 entries from `GALLERY_IMAGES` with category tabs (`All`, `Critical Care & Wards`, `Diagnostics & Imaging`, `Reception & Campus`) and keyboard-accessible lightbox (`Escape`, `ArrowLeft`, `ArrowRight`).

### IVF

- `src/app/ivf/page.tsx` + `FertilityHighlight` in `src/components/about/HospitalContent.tsx`.
- Validated published records only. Unpublished visits render notFound(). Public fields cover consultation, options and referrals. Legacy centre identity, branding and doctor fields remain internal.

### Doctors

- `DoctorsPageClient.tsx`
- Search by name, specialty (handles `anaest`/`anest` spelling), qualification, `rmo` (for `resident`), or `critical care` (for `intensivist`).
- Common search and specialty filtering. Employment and service classifications are internal only.
- Reset and empty states.
- 23 active directory cards grouped into three `medicalTeams` sections (`Consultant Doctors`, `Resident Medical Officers`, `Intensivist / Critical Care Team`).
- Local portrait images or monogram fallback.
- Preselects doctor in the shared OPD modal when `onlineBooking` is enabled, or links to `/contact`.

### Specialities

- `specialities/page.tsx`
- Hash-aware eight-tab interface.
- Active panel with image/banner, description, procedures, OPD action, and doctors link.
- Tab selection scroll behavior respects reduced-motion preference.

### Contact

- `ContactPageClient.tsx`
- Address, emergency, helpline, OPD, blood centre, ophthalmology, email, and timings.
- Embedded Google Map.
- Requires a 10-digit mobile number and consent. The server stores a lead and returns the reference ID.

### Careers

- `CareersPageClient.tsx`
- Category filters and text search.
- Six opening cards.
- Per-opening application modal that generates `FH-HR-####`.
- Talent pool modal that generates `FH-TP-####`.
- After generation, applications/profile details can be sent through prefilled `mailto:` or WhatsApp links.
- No application data is stored or submitted to a server.

### Blogs

- `BlogsPageClient.tsx`: search, category filter, cards, empty state.
- `BlogArticleCard.tsx`: reusable listing/preview card.
- `BlogDetailClient.tsx`: article detail, takeaways, sections, related posts, author card, and preselected OPD action.
- `blogPostUtils.ts`: converts full posts to card records and resolves doctor authors.
- `blogTypes.ts`: minimal card-post contract.

### Legal

- `LegalPageShell.tsx` supplies shared layout for privacy and terms placeholders.
- Privacy and terms are not approved legal notices.

## 10. Shared HMS Modal Workflows

`src/components/modals/HmsModals.tsx` is a React context provider with:

- Escape-to-close
- Backdrop click close
- Body scroll lock
- Focus on first control
- Focus trap
- Closing delay/transition
- Two modal workflows for appointment and admission requests

### OPD Appointment

- Department and doctor selectors.
- Doctor selection can be preselected from doctor cards or blog detail pages.
- Preferred date and three time bands.
- Patient name and mobile number.
- Public appointment requests enter Website leads. The reference acknowledges receipt. Staff must confirm and create the appointment separately.

### Enquiries and portal entry points

- `src/lib/enquiry.ts` sends appointment, admission, callback and contact forms to `POST /api/enquiry`. These create leads without an authenticated patient association. No automatic email or SMS delivery.
- Lab Reports links directly to `/patient?tab=reports`. Patient sign-in currently uses a patient ID and password and lands on reports. The final authentication method awaits management review. The footer Staff Login links to `/staff`. Administrators enter `/admin` directly. Sign-in screens have no cross-portal links.

### Shared portal and access rules

All three routes use `src/components/Portal.tsx` and `src/components/portal.css`. `src/app/api/portal/route.ts` handles form submissions. `src/lib/store.ts` handles sessions, grants, audit writes and published revisions. `src/lib/database.ts` provides async queries and transactions. The portal overview loads scoped counts. Record details load for the selected module.

- SQLite uses `.hms/hospital.sqlite` by default. Set `HMS_DIR` consistently for setup and the server to change the directory. Keep the database, WAL files and credentials out of Git. Use persistent storage.
- See [Supabase setup](docs/supabase.md) for `HMS_DATABASE`, `SUPABASE_DB_URL`, schema preparation and one-time SQLite import. The private `hms` schema retains application-managed authentication. Never expose the connection string to clients.
- Sign-in uses an ID and password, salted scrypt hashes and an eight-hour HTTP-only session cookie. Sessions reference accounts. Each request reads the current role. Account edits and password changes invalidate existing sessions for that user.
- **Admin** manages roles and staff or patient accounts, resets passwords, enables or disables accounts and assigns records. Reassign every account before deleting a role. The root administrator is separate from editable staff roles.
- **Staff** sign in with their own credentials. There is no role picker. Record permissions support `own` (creator), `assigned` (explicit assignee), `department` and `all`. CMS, doctor roster and activity log access are global grants. An account without modules can still change its password.
- **Operations** include OPD queues, appointments, clinical notes, reports, beds, TPA cases and leads. Staff need a department to create operational records. The doctor roster uses published doctor data.
- **Patients** can request appointments and view their own linked records. Internal notes and leads are excluded. `GET /api/report/[id]` checks record visibility before returning an attached PDF. Reports are limited to 5 MB.

### Website CMS

- Phase 3B and 3C reuse `hms.revisions`, `src/lib/catalog.ts` and the active portal. No new tables or dependencies were needed. `src/components/about/HospitalContent.tsx` renders published IVF, leadership and awards content. See the local navigation table above for exact links.

- `src/components/Editor.tsx` provides field editing and preview, list controls, drafts and publishing. `src/lib/validate.ts` checks data shapes and references. The CMS covers homepage content, gallery, hospital settings, clinical directories, packages, articles, careers, testimonials, FAQs, insurance partners, navigation, legal text and homepage SEO.
- Staff need `cms.<section>` to edit and `cms.publish` in addition to publish or schedule that section. Scheduling uses UTC. The latest eligible revision per section is selected at request time. Restoring a revision creates a draft.
- `cms.media` permits public image uploads. `GET /api/media/[id]` serves these images publicly. Keep patient documents in the protected report workflow.

## 11. UI, Motion, and Styling

Global design values:

- Pure white: `#FFFFFF`
- Soft clinical slate: `#F8FAFC`
- Navy: `#0F172A`
- Primary teal: `#0F766E`
- Teal hover/dark: `#115E59`
- Emergency red: `#DC2626`
- Standard borders: slate-200

Key global CSS utilities (`src/app/globals.css`):

- `.font-display`
- `.font-numeric`
- `.clinical-card`
- `.btn-primary`
- `.btn-secondary`
- `.form-label`
- `.form-control`, `.search-control`
- `.section-wrap`, `.section-space`, `.section-compact`, `.hero-space`, `.dialog-panel`
- `.no-scrollbar`
- `.eyebrow`
- `.quick-action`
- `.section-title`
- `.centre-track`, `.centre-icon`, `.centre-arrow`, `.centre-actions`
- `.animate-fadeIn`
- `.animate-modalIn`

Motion:

- `Reveal` uses IntersectionObserver and initial offset/delay.
- `AnimatedCounter` animates numeric hospital metrics.
- Components include 200–520 ms transitions and reduced-motion fallbacks.
- Global reduced-motion styles disable animation/transition and set smooth scrolling to auto.
- `CarouselControls` supports previous/next and pagination dots.
- Department/speciality chips auto-scroll into view when filtered or selected.

## 12. Public Assets

### Main brand and facility

- `/images/fatma_hospital_logo.webp`
- `/images/fatma_hospital_logo.png`
- `/images/fatma_logo.webp`
- `/images/fatma_logo.png`
- `/images/fatma-consultation.png`
- `/images/fatma_hospital_front.webp`
- `/images/fatma_hospital_front.png`
- `/images/Fatma_Hospital.webp`

Used main image references:

- About section (homepage): `/images/fatma_hospital_front.webp`
- About page (`/about`): `/images/Fatma_Hospital.webp`
- Hero default (`hospitalImages.hero`): `/images/home_hero/fatma-hospital-entrance.webp` (`HeroCarousel` also cycles `fatma-hospital-hero-smile.webp`, `fatma-hospital-consultation-hero.webp`, `fatma-hospital-infrastructure.webp`, and `fatma-hospital-happy-journey-home.webp`; `Fatma Hospital Entrance and Ambulance.png` source asset is also in `public/images/home_hero/`)
- Consultation fallback (`hospitalImages.consultation`): `/images/fatma-consultation.png`
- Navbar / Footer logo (`BrandEmblem.tsx`): `/images/fatma_logo.webp`
- Root favicon & JSON-LD hospital logo: `/images/fatma_hospital_logo.webp`
- Footer reflection: `/images/Fatma_Hospital.webp`

### Doctor, management & clinical-staff portraits

- 12 historical PNGs under `/images/assets/doctor/` (including archived `dr_sumit_kumar.png`).
- 20 locally processed, Git-ignored 800 × 800 WebPs (13 under `public/images/assets/doctor/`, 6 under `public/images/management/`, 1 under `public/images/clinical-staff/`) resolved via `src/lib/localPortraits.ts` when `localReview` is active, with protected backups in `.hms/portraits/` served only via `/api/portraits/[id]`.

### Department/speciality images

All department/speciality WebP assets are under `/images/assets/centres-of-excellence/`, including surgery, obstetrics, neurosurgery, medicine, nephrology, orthopaedics, paediatrics, dentistry, anaesthesiology, maxillofacial surgery, emergency care, general specialist care, and supporting diagnostic/`our_spaciality` assets.

### Specialty banner update on 2026-12-12

- Converted the five supplied illustrations to 1600 × 900 WebP files (16:9, 529,268 bytes combined). Ophthalmology, Cardiology, Blood Bank, Dialysis and HDU use `ophthalmology.webp`, `cardiology.webp`, `blood-bank.webp`, `dialysis.webp` and `hdu.webp` respectively. The original 12 specialty assets are unchanged.
- The homepage reads descriptive `imageAlt` values from `hospitalData.ts`. The existing `DepartmentBanner` renders all 17 images with Next.js Image and `object-contain`. The new images are illustrative and do not establish staff identities or facility details. All five new services remain enquiry-only.
- All 51 production preview checks passed in Chrome at 1440px, 390px and 320px. Each selection loaded the expected optimized asset with alt text, a matching panel and no horizontal overflow. Mobile widths were simulated. TypeScript and the production build passed. ESLint reported only the two existing image warnings.

### Cashless/TPA images

There are 12 local logos under `/images/assets/cashless&tpa_empanelment/`, including the inactive MedSave asset.

### Blog images

Six PNG cover files are under `/images/blogs/`, matching all blog slugs.

`GALLERY_IMAGES` contains 21 entries, including 20 WebP files in `public/images/hospital_gallery/` and the campus image at `public/images/Fatma_Hospital.webp`. Eight entries are featured on the homepage.

The homepage `Gallery` visibility setting controls both the featured section and an optional additional grid from `homepage.gallery`. The standalone `/gallery` browser and featured cards read `GALLERY_IMAGES` directly. Adding an image to the CMS grid does not add it to that catalog. Confirm photography approvals before launch.

## 13. Configuration and Tooling

### `next.config.mjs`

- React strict mode enabled.
- `headers()` sets `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store` on `/admin`, `/admin/preview/:path*`, `/api/portraits/:path*`, `/staff`, `/patient`, `/api/report/:path*`, `/api/portal`, and `/api/enquiry`.
- Temporary redirects map `/portal/admin` to `/admin` and `/portal/patient` to `/patient`.
- `outputFileTracingExcludes` excludes `./.hms/portraits/**/*` from all traced bundles.
- `outputFileTracingRoot` set to `process.cwd()`.
- Allows remote Unsplash images.
- Optimizes Lucide package imports.
- Responsive Next Image widths (`qualities: [55, 75]`, custom `imageSizes` and `deviceSizes`) match card and photo slots. Development uses `.next-dev` (`PHASE_DEVELOPMENT_SERVER`) and production uses `.next`. Both are ignored by Git.

### `tailwind.config.ts`

- Scans `./src/**/*.{js,ts,jsx,tsx,mdx}`.
- Custom brand colors: 50, 100, 600/700, 800.
- Custom navy `#0F172A`.
- Custom card shadow.

### `tsconfig.json`

- Target ES2017.
- DOM, iterable DOM, and ESNext libs.
- Strict mode.
- No emit.
- ES module resolution.
- JSX preserved for Next.js.
- Alias `@/*` maps to `./src/*`.
- Includes Next generated types and all TypeScript/TSX.

### `eslint.config.mjs`

- ESLint 9 flat config.
- Uses Next core-web-vitals and Next TypeScript compatibility.
- Ignores `.hms`, `.next`, `.next-dev`, `node_modules` and `next-env.d.ts`.

### Other root, docs, scripts & schema files

- `postcss.config.js`: PostCSS plugins for the Tailwind build.
- `next-env.d.ts`: Next.js TypeScript declarations (tracks `.next` or `.next-dev` route types).
- `global.d.ts`: declares CSS module imports for TypeScript.
- `tsconfig.tsbuildinfo`: generated incremental build cache; not source.
- `netlify.toml`: Netlify build ignore rule skipping documentation-only commits (`README.md`, `memory.md`, `docs/**/*.md`).
- `.env.example`: template for `HMS_DATABASE`, `SUPABASE_DB_URL`, `SUPABASE_DB_CA`, and `SITE_URL`.
- `README.md`: earlier route and feature overview (predates later portal/SQLite/23-doctor updates).
- `docs/supabase.md`: Supabase PostgreSQL setup, import, and rollback runbook.
- `docs/fatma_hospital_master_project_development_specification.md`: comprehensive future roadmap/specification from December 2026.
- `supabase/hms.sql`: PostgreSQL `hms` schema (`settings`, `bootstrap`, `roles`, `users`, `sessions`, `attempts`, `audit`, `revisions`, `media`, `records`) and indexes.
- `scripts/`: `setup-admin.mjs`, `supabase.mjs`, `check-portals.mjs`, and `check-seo.mjs`.

## 14. Component and Module Inventory

### App & API routes

- `src/app/layout.tsx`, `src/app/loading.tsx`, `src/app/globals.css`
- `src/app/page.tsx`
- `src/app/about/page.tsx`
- `src/app/blogs/page.tsx`
- `src/app/blogs/[slug]/page.tsx`
- `src/app/careers/page.tsx`
- `src/app/contact/page.tsx`
- `src/app/gallery/page.tsx`
- `src/app/ivf/page.tsx`
- `src/app/doctors/page.tsx`
- `src/app/privacy/page.tsx`
- `src/app/terms/page.tsx`
- `src/app/specialities/layout.tsx`, `src/app/specialities/page.tsx`
- `src/app/admin/page.tsx`, `src/app/admin/preview/[view]/page.tsx`
- `src/app/patient/page.tsx`
- `src/app/staff/page.tsx`
- `src/app/robots.ts`, `src/app/sitemap.ts`
- `src/app/api/enquiry/route.ts`
- `src/app/api/media/[id]/route.ts`
- `src/app/api/portal/route.ts`
- `src/app/api/portraits/[id]/route.ts`
- `src/app/api/report/[id]/route.ts`

### Server, data & utility modules (`src/data/` & `src/lib/`)

- `src/data/hospitalData.ts`
- `src/lib/catalog.ts`, `src/lib/validate.ts`, `src/lib/contacts.ts`
- `src/lib/database.ts`, `src/lib/connection.mjs`, `src/lib/connection.d.mts`, `src/lib/store.ts`
- `src/lib/doctorServices.ts`, `src/lib/localPortraits.ts`, `src/lib/portraitReview.ts`, `src/lib/teamDefaults.ts`, `src/lib/teamProfiles.ts`
- `src/lib/seo.ts`, `src/lib/centreHref.ts`, `src/lib/enquiry.ts`, `src/lib/site-context.tsx`

### Active portal code and legacy demos

The active routes use `src/components/Portal.tsx`, `src/components/portal.css`, and `src/components/Editor.tsx`. The older client-only dashboard components and sample records listed below remain in the tree. Only the shared permission definitions and initial role templates from `permissions.ts` feed the current authorization system.

- `src/components/portal/admin/` contains `AdminDashboard.tsx`, `AdminSections.tsx`, `adminDashboardData.ts`, and `permissions.ts`.
- `src/components/portal/patient/` contains `PatientDashboard.tsx` and `patientDashboardData.ts`.
- `src/components/staff/` contains `StaffDashboard.tsx`, `StaffPanels.tsx`, and `staffDemoData.ts`.

### Layout & SEO

- `BrandEmblem.tsx`
- `Footer.tsx`
- `Navbar.tsx`
- `TopUtilityBar.tsx`
- `StructuredData.tsx`

### Home

- `AboutTrustSection.tsx`
- `CallbackBanner.tsx`
- `CentresOfExcellence.tsx`
- `DoctorsDirectory.tsx`
- `FaqSection.tsx`
- `HealthBlogPreview.tsx`
- `HealthPackages.tsx`
- `HeroCarousel.tsx`
- `HeroSection.tsx`
- `HospitalGallery.tsx`
- `HospitalStatsBar.tsx`
- `InsuranceAndTPA.tsx`
- `TestimonialsAndTPA.tsx`

### Feature pages

- `src/components/gallery/` contains `GalleryBrowser.tsx`, `GalleryImageCard.tsx` and `GalleryLightbox.tsx`.
- `components/about/`: `AppointmentCta.tsx`, `HospitalContent.tsx`, `TeamSection.tsx`
- `components/blogs/`: `BlogArticleCard.tsx`, `BlogDetailClient.tsx`, `BlogsPageClient.tsx`, `blogPostUtils.ts`, `blogTypes.ts`
- `components/careers/CareersPageClient.tsx`
- `components/contact/ContactPageClient.tsx`
- `components/doctors/DoctorsPageClient.tsx`
- `components/legal/LegalPageShell.tsx`

### Shared UI and modals

- `CarouselControls.tsx`
- `DepartmentBanner.tsx`
- `departmentIcons.ts`
- `EnquiryFallback.tsx`
- `MotionPrimitives.tsx`
- `PageHero.tsx`
- `HmsModals.tsx` manages dialog state and focus. It loads `ModalForms.tsx` on demand for appointments and admission enquiries.

## 15. Known Issues and Production Blockers

Critical blockers:

- Supabase authentication, remote permissions, persistence, backup/restore and end-to-end production checks remain outstanding. Validate submissions, actual booking receipt, portal sign-in, CMS publishing, staff permissions, patient isolation and protected downloads before declaring production readiness. Public HTTP 200 alone is insufficient.

1. Use synthetic records until the hospital approves clinical workflows, security, privacy and data handling. The local database has no external HMS or LIS integration.
2. Careers applications and talent-pool submissions still lack server storage.
3. The default privacy and terms pages are drafts. Obtain approval before publishing.
4. Verify backups, restore procedures, access boundaries and file handling before deployment.

Client assets and decisions still needed:

- Original high-resolution FH hero photo with publication rights, consent for identifiable people and an accurate description.
- Complete approved roster, credentials, portraits, department assignments, OPD, duty, on-call and visiting classifications, availability, booking eligibility and visibility.
- Approve anonymous IVF coordination wording, consultation image and enquiry routing. Do not request or publish partner branding or identity.
- Corona Warrior certificate, exact title, individual recipients, issuer, date, authorized photographs and approved wording. Do not assume the hospital itself received the award.
- Founder’s name, title, portrait, message, optional signature and final Vision and Mission. Obtain permission for signature publication.
- Complete customer phone and WhatsApp list by purpose. Separately confirm booking ownership, Preeti’s authorized account and opt-in, sender access, reporting periods, export access and analytics definitions.
- Reconcile the 12-department statistic with 17 listings, regular Sunday OPD restrictions with separate eye-camp arrangements, and verify surgery volumes and other clinical claims.

Earlier content checks still requiring approval:

- Verify dedicated doctor assignments for the five new services before enabling appointment selection for them.
- Exact bed count and accreditation certificate details.
- OPD desk number and doctor schedules/fees.
- Original 12-doctor mappings are historical. See the 14 December review for current portraits.
- Blood bank and ophthalmology desk details.
- Cashless/TPA empanelment and eligibility language.
- Health package names, test lists, and prices.
- Google rating/review count and testimonial source wording.
- Dr. Chakravarti eye-camp and Dr. Nikhat Fatma award details.
- Neha Singh review summary.
- Approved content, disclaimers, and medical claims.

Implementation gaps:

- Hiding FAQs in the CMS can leave the footer `#faq` link without a target.
- `Footer.tsx` does not currently render links to `/privacy` or `/terms`.
- Complete cross-browser and physical-device testing. The responsive checks used simulated Chrome viewports.
- Footer social icons do not point to distinct verified social URLs.
- No careers backend or resume upload/storage exists.
- Portal and SEO regression scripts are in the repository. Browser checks used external temporary tooling. A committed browser suite and comprehensive unit coverage remain gaps.
- The Next config only explicitly allows Unsplash remote image host; partner assets are local and partner fallback favicon loading should be verified in deployed environments.

## 16. Proposed Phase 3 roadmap and release checks

**Future work only. Wait for explicit approval before starting Phase 3D.** Reuse the active admin portal, existing server and private schema. Proposed tables below do not exist.

| Phase | Required outcome and proposed approach |
|---|---|
| 3D — Structured OPD booking management | Track every website request. Today `/admin?tab=leads` holds website submissions with details in text and New, Contacted or Closed status. `/admin?tab=appointments` is a separate workflow. Link `hms.opd_bookings` to the existing record and add `hms.booking_events`. Capture source, doctor, requested date and slot, scheduled and confirmation times, assignment and package. Use atomic writes, idempotency and auditable status changes. Preserve historical leads. Agree handling of reschedules, cancellations and no-shows. |
| 3E — Booking reports | Daily, weekly, monthly and custom IST date ranges. Separate receipt date from consultation date, requests from confirmations, and website from other channels. Filter by doctor, department, source and status. Use indexed aggregates, scoped permissions, pagination and approved on-demand exports. Existing overview counts are insufficient. |
| 3F — WhatsApp notifications | Notify Preeti only after durable online OPD receipt. Use a transactional outbox, deduplication, bounded retries, verified delivery callbacks and failure monitoring. A messaging failure must not cancel a saved request. Obtain sender authorization, recipient opt-in, template approval and spending approval. Use generic alerts pointing to authenticated HMS access. Never send patient details, booking IDs or tokens. Existing customer WhatsApp links are manual. |
| 3G — Monthly visitor analytics | Agree definitions for page views, sessions and estimated unique visitors. Website visits cannot measure physical hospital attendance. Prefer first-party daily aggregates and monthly summaries. Exclude portal and report pages, individual medical interests, identifiers, raw IPs, query strings, form contents, fingerprinting and recordings. Approve consent, retention and costs first. |

Structured tracking, reports, notifications and first-party analytics require persistent production storage. Use isolated SQLite for development. No paid integration is active. Plan a consolidated release only after authorization.

Before the next production release:

- Obtain written approval for all hospital, clinician, package, partner, rating, testimonial, and legal content.
- Connect approved hospital systems and careers workflows. Review authorization, encryption, consent, audit coverage, request limits, file validation and retention.
- Integrate appointment confirmation, cancellation, callback routing and approved messaging channels.
- Verify account provisioning, report ownership, session revocation and portal isolation with representative user roles.
- Publish approved privacy, terms, consent, medical disclaimer, cookie, retention, and grievance information.
- Before deployment, verify the canonical domain and social images. Submit the deployed sitemap to the verified search console property.
- Add 404, loading, and error states where useful.
- Confirm all phone/WhatsApp links and number formatting.
- Confirm approval for existing and future gallery photography.
- Recheck homepage anchors whenever CMS section visibility changes.
- Reconcile the specification document with the implemented routes and remove stale roadmap counts.

Possible future dedicated endpoints beyond the current portal, enquiry, media and report routes:

- `/api/appointments`
- `/api/enquiries`
- `/api/reports`
- `/api/careers/applications`
- `/api/careers/talent-pool`
- `/api/tpa/eligibility`

These routes do not exist now.

## 17. Documentation Guidance

- Store temporary verification screenshots outside the repository or in the Git-ignored `.verification-screenshots/` directory. Record measurements and test outcomes here.

- Use the route table above for dashboard paths and check `next.config.mjs` for redirects.
- `docs/fatma_hospital_master_project_development_specification.md` is a future architecture and requirements specification, not proof of implemented features.
- This `memory.md` supersedes older repository notes but should be updated whenever routes, datasets, components, assets, legal content, or integrations change.
- Check `src/` and hospital-approved source facts, not only documentation, when they disagree.

## 18. Supabase Admin Migration · 19 December 2026

The local worktree now contains the Next.js 15 Supabase Auth and administration migration. This supersedes the earlier SQLite-backed admin status above; it does not mean the production Supabase project has been migrated, seeded, or tested.

- Added `@supabase/supabase-js`, `@supabase/ssr`, and `server-only`. `.env.example` documents `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (with the anon-key fallback), and server-only `SUPABASE_SERVICE_ROLE_KEY`. Existing `.env` values were not printed or edited.
- Added browser, async-cookie server, service-role, and middleware clients under `src/lib/supabase/`; the service-role module is marked `server-only`. `src/middleware.ts` refreshes auth using `getUser()`, gates admin routes and login, excludes static assets, and sets private/noindex headers.
- `/admin` now requires an active staff row and Supabase role permissions, uses the email/password login, and exposes the six requested sections. Its admin API/repository supports dashboard, enquiries, bookings, staff/roles, careers/applications, events and blogs with server permission checks and activity logging. `/admin/preview` now uses authenticated bundled data rather than the SQLite repository.
- `/api/enquiry` validates submissions and writes website bookings, enquiries, and career applications via the server-only Supabase client. `career_applications.current_role` is quoted in the local schema and explicitly selected in repository queries.
- The root layout now initializes public pages from the bundled catalog; persisted public content retains a logged bundled-data fallback. This removes SQLite initialization from the `/admin` request path while keeping local SQLite code available to the separate legacy portal routes.
- Added `scripts/seed-supabase.mjs` and `npm run seed:supabase`. The script reads canonical departments, doctors (including the archived profile), six career openings and six blogs from `hospitalData.ts`; it never seeds roles, permissions or staff. Data extraction was locally checked for duplicate IDs and missing department references. **The script was not run against Supabase**; no remote reads or writes were performed.
- Verification on this worktree: `npm run typecheck`, `npm run lint`, `npm run build`, and `node --check scripts/seed-supabase.mjs` passed. The browser check of unauthenticated `/admin` returned the expected `/admin/login` redirect with `X-Robots-Tag` and `Cache-Control` headers; no console/page errors appeared on the login page. The development “1 Issue” badge was not reproduced, and its historical root cause is not confirmed. Removing the old SQLite-backed root-layout path and Portal admin screen addresses the most likely source, but an authenticated runtime check requires a provisioned Supabase staff account.
- Confirmed no direct SQLite/store/database/legacy Portal imports remain in `src/app/admin`, `src/app/api/enquiry`, the new admin components, or `src/lib/adminRepository.ts`. Separate `/staff`, `/patient`, and `/api/portal` legacy flows still use their existing local portal system and were not migrated by this scope.
- The development server used for browser validation was stopped. Port 3001 is closed; the previously requested localhost port 3000 was also found listening and closed.

Before release, run the seed script only after confirming the target project and reviewing the upserted content. Validate Supabase permissions/RLS joins and exercise sign-in, staff provisioning, CRUD, and public submissions against an approved non-production project. The live schema, live staff account, and Supabase authorization behavior remain unverified.

### Admin access permission failure · 19 December 2026

- The reported `/admin` runtime error is PostgreSQL table-ACL denial for `public.staff_users`, not a React hydration failure. The local environment key was checked without displaying it; it is a JWT whose role claim is `service_role`.
- The local admin schema grants `service_role` access, but local SQL does not update the existing live database. Added `supabase/admin_grants.sql` as a narrow, repeatable grant patch for only the 13 admin tables and `v_admin_dashboard_stats`. It grants nothing to `anon` or `authenticated`.
- The grant patch was **not run remotely**. Apply it in the confirmed Supabase project's SQL Editor, then reload `/admin`. The page now shows a clear access-unavailable message rather than the raw Next.js runtime error if the lookup still fails.
