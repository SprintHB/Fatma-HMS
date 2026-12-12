# Fatma Hospital Project Memory

Working reference for merge commit `3a0f202` on `main`, verified against GitHub on 2026-12-12. The public site, portals and CMS share a Next.js application. Data inventories describe the shipped defaults. Published content can differ.

## 1. Project Summary

- Repository: `SprintHB/Fatma-HMS`
- Working directory: `D:\Fatma-HMS`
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
- Use Node.js 24 as tested locally. The built-in `node:sqlite` module can emit an experimental warning.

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
- `npm run setup:admin` initializes the single `admin` account once per database and prints a generated password. Already run in this workspace. Repeating it does not reset credentials. Use **My login credentials** at `/admin?tab=password` to set a personal login ID and password. The internal root ID stays stable. The login ID lives in settings, and saving revokes existing admin sessions. Never record credentials in project documentation.
- After a production build, `node scripts/check-portals.mjs` starts a temporary server with a separate database and tests role management, record visibility, report access, publishing and account revocation.

### Merged public website and portal changes

- Completed the UI/UX refinement across 16 public URLs, including the six blog articles and the gallery. The three authenticated portals are separate from this count.
- Standardized padding, margins, section spacing, container alignment, typography, forms, cards and responsive layouts. Shared rules live in `src/app/globals.css`.
- The homepage uses manual carousels for 17 specialty listings and 12 doctors. Specialty links use `/#centre-<id>` to select a detail panel. Section 8 records earlier responsive measurements.
- The merged UI reads published CMS data through the site provider. The five new enquiry-only centres remain outside the doctor filters and appointment selectors.
- The proposed header and top navbar redesign was discussed and cancelled. Retain the existing design.

## 2. Hospital Identity and Source-of-Truth Data

`src/data/hospitalData.ts` supplies seed data. `src/lib/catalog.ts` defines editable sections. The server merges eligible published revisions over these defaults. Editing a seed value will not override an already published section.

Configured hospital details:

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

Phone and helpline configuration:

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
| `12` | Specialist Doctors |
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
| `/about` | `src/app/about/page.tsx` | Hospital overview, accreditation, infrastructure, and OPD CTA |
| `/gallery` | `src/app/gallery/page.tsx` | Filterable hospital gallery and image viewer |
| `/doctors` | `src/app/doctors/page.tsx` | Searchable/filterable 12-doctor directory |
| `/specialities` | `src/app/specialities/page.tsx` plus layout | Eight interactive speciality detail panels |
| `/contact` | `src/app/contact/page.tsx` | Contact information, map and enquiry submission |
| `/blogs` | `src/app/blogs/page.tsx` | Searchable/category-filtered health article listing |
| `/blogs/[slug]` | `src/app/blogs/[slug]/page.tsx` | Article resolved from published content |
| `/careers` | `src/app/careers/page.tsx` | Searchable roles, application modal, and talent pool |
| `/privacy` | `src/app/privacy/page.tsx` | Explicitly marked draft privacy placeholder |
| `/terms` | `src/app/terms/page.tsx` | Explicitly marked draft terms placeholder |
| `/admin` | `src/app/admin/page.tsx` | Central administration, roles, accounts, operations and CMS |
| `/patient` | `src/app/patient/page.tsx` | Personal records and appointment requests |
| `/staff` | `src/app/staff/page.tsx` | Assigned role determines available modules |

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
- Applies `lang="en"` and font CSS variables.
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

The homepage uses `homepage.sections` for visibility. The JSX fixes the display order.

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

`DOCTORS` is the strict 12-member active roster:

| ID | Name | Title |
|---|---|---|
| `dr-md-tanweer-alam` | Dr. Md. Tanweer Alam | General & Laparoscopic Surgery & Urology |
| `dr-nikhat-fatma` | Dr. Nikhat Fatma | Obstetrics & Gynaecology |
| `dr-manoj-gupta` | Dr. Manoj Gupta | Nephrology |
| `dr-om-prakash-bharti` | Dr. Om Prakash Bharti | Neurosurgery |
| `dr-shyam-kishor` | Dr. Shyam Kishor | General & Internal Medicine |
| `dr-nishit-anand` | Dr. Nishit Anand | Paediatrics & Neonatology |
| `dr-nikhil-arya` | Dr. Nikhil Arya | Paediatrics & Neonatology |
| `dr-sp-jha` | Dr. S. P. Jha | Orthopaedics & Trauma |
| `dr-sumit-kumar` | Dr. Sumit Kumar | Anaesthesiology & Critical Care |
| `dr-akhlaqur-rahman` | Dr. Akhlaqur Rahman | Emergency & General Medicine (RMO) |
| `dr-rajeev-kumar` | Dr. Rajeev Kumar | Emergency & General Medicine (RMO) |
| `dr-amitabh-chakravarti` | Dr. Amitabh Chakravarti | Ophthalmology & General Specialist Care |

Special profile details:

- Dr. Md. Tanweer Alam: `MBBS, MS, FMAS`, Director, Urology & 360° Stone Care (PCNL, RIRS, URSL, TURP, Laser CLT), and daily OPD with slot confirmation at `9297933313`.
- Dr. Nikhat Fatma: `MBBS, DNB, DGO`, Managing Director, with 18,000+ successful surgeries and an award milestone.
- Dr. Amitabh Chakravarti: `MBBS, MS (Ophth, Kol), DFM (UK), IPPC (Sydney), PGDGM, PGDHHM`; Sunday free eye camp 10:00 AM–2:00 PM with ₹20 registration and Ayushman Bharat free eye surgery messaging.

Doctor records include qualifications, department mappings, highlights, schedules, optional Director/Managing Director roles, and portrait paths. All 12 `image` fields point to local PNG paths, so local doctor cards currently use approved/local assets rather than monogram fallbacks.

Dr. Pradeep Kumar is not in the active roster and must not be assumed to be a current specialist without a separate approved update.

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
- Uses `/images/fatma_hospital_logo.webp`.

### `Footer.tsx`

- Light-slate enterprise footer with hospital brand, trust pills, social/route actions, departments, quick links, contact cards, OPD schedule, map preview, and legal links.
- Uses `/images/Fatma_Hospital.webp` as a lazy reflection/background image.
- Floating desktop call and WhatsApp dock.
- Social icon links currently route to `/contact` rather than distinct social URLs.
- Includes careers, blog, privacy, terms, staff login, emergency, and contact actions.

### `PageHero.tsx`

- Shared responsive architectural sub-header for About, Doctors, Specialities, Contact, Blogs, Careers, Privacy, and Terms.
- Includes eyebrow, title, subtitle, breadcrumb, contextual address/helpline actions, and variant-specific side panels.

## 8. Homepage Components

### `HeroSection.tsx`

- Accreditation callout, main consultation image, appointment and story actions.
- Quick action grid with Lab Reports, OPD, Blood Bank, and Emergency/Call content.
- Quick-action modal and phone links use shared configuration.

### `AboutTrustSection.tsx`

- Hospital overview and exterior image.
- Four trust cards/milestones for accreditation, patient safety, trauma, and 24/7 service.

### Homepage carousel measurements

Both tables below use local production builds in headless Chrome at device scale factor 1. Heights are rounded CSS pixels for the full `#centres` and `#doctors` sections, including padding, headings, controls and content, after fonts and images loaded.

### `CentresOfExcellence.tsx`

- A manual single-row carousel replaced the original 17-card grid. It shows two cards below 640px, three from 640px, five from 1024px and six from 1376px. It preserves the order and icons from `src/components/ui/departmentIcons.ts`.
- Buttons page through the row without changing the chosen service. Touch scrolling, arrow keys, Home, End and the “Explore All 17 Specialties” dialog support navigation. Direct links reveal the selected card. There is no autoplay.
- The compact panel maintains a 16:9 image area. The descriptions share one grid cell to reserve the height of the longest entry while displaying only the selected content.
- Production checks covered all 17 selections at seven widths, 16 responsive widths and all 17 footer fragments in Chrome. TypeScript and the build passed. ESLint reported the two existing image warnings.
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
- Uses IntersectionObserver/counter behavior.

### `DoctorsDirectory.tsx`

- The homepage replaced its desktop and tablet grids and earlier phone scroller with a single manual carousel. It shows four cards from 1376px, three from 1024px, two from 640px and one with a next-card preview below 640px when multiple matches exist. No autoplay or looping.
- All 12 doctors retain their original order, photographs, names, titles, qualifications, highlights and schedules. Top-aligned 4:3 Next.js portraits, equal card heights, aligned appointment buttons and the Director and Managing Director badges use the shared doctor data.
- A specialty dropdown replaces the horizontal filter pills. Changing the specialty resets to the first match. A live range counts fully visible doctors. Previous and next buttons, touch scrolling, Left, Right, Home and End support navigation. View All Doctors opens the unchanged searchable `/doctors` directory.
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
- Package booking action opens the shared OPD appointment modal.
- Prices are not configured.

### `TestimonialsAndTPA.tsx`

- Google rating summary and configured testimonials.
- Carousel controls for testmonials.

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
- Exterior hospital image.
- Accreditation and quality copy.
- Infrastructure list: trauma centre, ICU, Level-2 NICU, dialysis, modular operating theatre.
- Teal OPD CTA.

### Doctors

- `DoctorsPageClient.tsx`
- Search by name or qualification.
- Specialty filter.
- Reset and empty states.
- 12 responsive cards.
- Local portrait images or monogram fallback.
- Preselects doctor in the shared OPD modal.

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

Key global CSS utilities:

- `.font-display`
- `.font-numeric`
- `.clinical-card`
- `.btn-primary`
- `.btn-secondary`
- `.form-label`
- `.form-control`
- `.section-wrap`
- `.no-scrollbar`
- `.eyebrow`
- `.quick-action`
- `.section-title`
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

- About: `/images/fatma_hospital_front.webp`
- Hero: `/images/fatma-consultation.png`
- Root favicon: `/images/fatma_hospital_logo.webp`
- Footer reflection: `/images/Fatma_Hospital.webp`

### Doctor portraits

All 12 are under `/images/assets/doctor/`:

- `dr_md_tanweer_alam.png`
- `dr_nikhat_fatma.png`
- `dr_manoj_gupta.png`
- `dr_om_prakash_bharti.png`
- `dr_shayam_kishor.png`
- `dr_nishit_anand.png`
- `dr_nikhil_arya.png`
- `dr_sp_jha.png`
- `dr_sumit_kumar.png`
- `dr_akhalaquar_rahman.png`
- `dr_rajeev_kumar.png`
- `dr_amitabh_chakravarti.png`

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

### `next.config.ts`

- React strict mode enabled.
- Temporary redirects map `/portal/admin` to `/admin` and `/portal/patient` to `/patient`.
- `outputFileTracingRoot` set to `process.cwd()`.
- Allows remote Unsplash images.
- Optimizes Lucide package imports.
- Next Image should support partner fallback components because local images are primarily used.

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
- Ignores `.next`, `node_modules`, and `next-env.d.ts`.

### Other root files

- `postcss.config.js`: PostCSS plugins for the Tailwind build.
- `next-env.d.ts`: Next.js TypeScript declarations.
- `global.d.ts`: declares CSS module imports for TypeScript.
- `tsconfig.tsbuildinfo`: generated incremental build cache; not source.
- `README.md`: current route and feature overview.
- `docs/fatma_hospital_master_project_development_specification.md`: comprehensive future roadmap/specification from December 2026.

## 14. Component Inventory

### App routes

- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/about/page.tsx`
- `src/app/blogs/page.tsx`
- `src/app/blogs/[slug]/page.tsx`
- `src/app/careers/page.tsx`
- `src/app/contact/page.tsx`
- `src/app/gallery/page.tsx`
- `src/app/doctors/page.tsx`
- `src/app/privacy/page.tsx`
- `src/app/terms/page.tsx`
- `src/app/specialities/layout.tsx`
- `src/app/specialities/page.tsx`
- `src/app/admin/page.tsx`
- `src/app/patient/page.tsx`
- `src/app/staff/page.tsx`

### Active portal code and legacy demos

The routes use `src/components/Portal.tsx`. The older dashboard components and sample records listed below remain in the tree. Only the shared permission definitions and initial role templates from `permissions.ts` feed the current authorization system.

- `src/components/portal/admin/` contains `AdminDashboard.tsx`, `AdminSections.tsx`, `adminDashboardData.ts`, and `permissions.ts`.
- `src/components/portal/patient/` contains `PatientDashboard.tsx` and `patientDashboardData.ts`.
- `src/components/staff/` contains `StaffDashboard.tsx`, `StaffPanels.tsx`, and `staffDemoData.ts`.

### Layout

- `BrandEmblem.tsx`
- `Footer.tsx`
- `Navbar.tsx`
- `TopUtilityBar.tsx`

### Home

- `AboutTrustSection.tsx`
- `CallbackBanner.tsx`
- `CentresOfExcellence.tsx`
- `DoctorsDirectory.tsx`
- `FaqSection.tsx`
- `HealthBlogPreview.tsx`
- `HealthPackages.tsx`
- `HeroSection.tsx`
- `HospitalStatsBar.tsx`
- `InsuranceAndTPA.tsx`
- `TestimonialsAndTPA.tsx`
- `HospitalGallery.tsx`

### Feature pages

- `src/components/gallery/` contains `GalleryBrowser.tsx`, `GalleryImageCard.tsx` and `GalleryLightbox.tsx`.

- `components/about/AppointmentCta.tsx`
- `components/blogs/BlogArticleCard.tsx`
- `components/blogs/BlogDetailClient.tsx`
- `components/blogs/BlogsPageClient.tsx`
- `components/blogs/blogPostUtils.ts`
- `components/blogs/blogTypes.ts`
- `components/careers/CareersPageClient.tsx`
- `components/contact/ContactPageClient.tsx`
- `components/doctors/DoctorsPageClient.tsx`
- `components/legal/LegalPageShell.tsx`

### Shared UI and modals

- `CarouselControls.tsx`
- `DepartmentBanner.tsx`
- `MotionPrimitives.tsx`
- `PageHero.tsx`
- `HmsModals.tsx` manages dialog state and focus. It loads `ModalForms.tsx` on demand for appointments and admission enquiries.

## 15. Known Issues and Production Blockers

Critical blockers:

1. Use synthetic records until the hospital approves clinical workflows, security, privacy and data handling. The local database has no external HMS or LIS integration.
2. Careers applications and talent-pool submissions still lack server storage.
3. The default privacy and terms pages are drafts. Obtain approval before publishing.
4. Verify backups, restore procedures, access boundaries and file handling before deployment.

Data needing approval:

- Verify dedicated doctor assignments for the five new services before enabling appointment selection for them.
- Exact bed count and accreditation certificate details.
- OPD desk number and doctor schedules/fees.
- 12 specialist portraits and profile mappings.
- Blood bank and ophthalmology desk details.
- Cashless/TPA empanelment and eligibility language.
- Health package names, test lists, and prices.
- Google rating/review count and testimonial source wording.
- Dr. Chakravarti eye-camp and Dr. Nikhat Fatma award details.
- Neha Singh review summary.
- Approved content, disclaimers, and medical claims.

Implementation gaps:

- Hiding FAQs in the CMS can leave the footer link without a target.
- Complete cross-browser and physical-device testing. The responsive checks used simulated Chrome viewports.
- Footer social icons do not point to distinct verified social URLs.
- No careers backend or resume upload/storage exists.
- No browser tests or unit test suite is present in the scripts.
- The Next config only explicitly allows Unsplash remote image host; partner assets are local and partner fallback favicon loading should be verified in deployed environments.

## 16. Recommended Production Phase

Before public launch:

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

- Use the route table above for dashboard paths and check `next.config.ts` for redirects.
- `docs/fatma_hospital_master_project_development_specification.md` is a future architecture and requirements specification, not proof of implemented features.
- This `memory.md` supersedes older repository notes but should be updated whenever routes, datasets, components, assets, legal content, or integrations change.
- Check `src/` and hospital-approved source facts, not only documentation, when they disagree.
