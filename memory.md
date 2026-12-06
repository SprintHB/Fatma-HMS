# Fatma Hospital Project Memory

This file is the working source of truth for the current repository snapshot, its completed frontend work, known data limitations, and next-phase requirements. Application code and external hospital facts should be checked before launch.

## 1. Project Overview & Verified Hospital Identity

- **Name:** Fatma Hospital (`Fatma-HMS`)
- **Tagline:** A Complete Multispeciality Hospital with Trauma Centre
- **Facility profile:** 150-Bed Multispeciality Hospital with Trauma Centre, ICU, NICU & HDU
- **Accreditation copy in the application:** Seemanchal's First NABH (Entry Level) Pre-Accredited Hospital — “Another Step Towards Patient Safety & Quality Care.”
- **Address:** NH-31, Line Bazar, Near Kaptan Pul, Purnea, Bihar - 854301
- **Website:** [www.fatmahospitalpurnea.com](https://www.fatmahospitalpurnea.com)
- **Instagram:** [@fatmahospitalpurnea](https://www.instagram.com/fatmahospitalpurnea/)
- **Emergency:** `9297933313` (24/7)
- **Secondary helpline:** `9065528676`
- **Yuva Blood Centre:** `7061677031` (24/7 blood bank; PRBC, Whole Blood, FFP, Platelets)
- **Ophthalmology / Sunday Eye Camp desk:** `7699487048` and `+91 98322 64304`
- **OPD contact currently in code:** `9102137005`
- **General OPD hours:** Mon – Sat: 9:00 AM – 8:00 PM | Sunday: Emergency & IPD Only
- **OPD schedule note:** Call OPD desk to confirm individual doctor slots
- **Email:** `fatmahospitalpurnea@gmail.com`
- **Tech stack:** Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide React. Inter and Plus Jakarta Sans are loaded with `next/font/google`.
- **Rendering:** Root layout and route shells use server components; interactive sections, forms, navigation, and modals use client components.
- **Design system:** White and light-slate surfaces, slate borders, medical teal (`#0F766E`), navy (`#0F172A`), and emergency red (`#DC2626`).

**Identity/data verification notes**

- `hospitalData.ts` includes the 150-bed profile, postal address, website/Instagram, department helplines, WhatsApp link, and email.
- Its OPD phone entry has a nearby TODO to confirm a digit. Confirm that number and the displayed OPD hours with hospital administration.
- The source catalogs four Centres of Excellence and eight Specialities (12 combined entries). Homepage metrics are 12 Clinical Departments & Specialities, 12 Specialist Doctors, 150+ Hospital Beds & ICU/NICU, and 24/7 Trauma & Emergency.
- Accreditation wording is present in the application, but certificate number and validity dates are not recorded in the source.
- The 60-page PDF scan referenced for the latest details was not found in the repository/workspace. Values listed from that scan were supplied in the task request and were not independently checked against the PDF in this update.

## 2. Current Routes & Frontend Architecture

### Routes

- `/` — Homepage assembled in `src/app/page.tsx`.
- `/about` — Server-rendered hospital overview with facility exterior, accreditation message, infrastructure highlights, and OPD booking CTA.
- `/doctors` — Searchable and specialty-filterable directory for 12 clinicians, with appointment preselection.
- `/contact` — Contact details, emergency/helpline/OPD actions, enquiry form, embedded map, and patient-service shortcuts.
- `/specialities` — Light architectural page hero and tabbed service detail view for the eight entries in `SPECIALITIES`, with booking actions.
- `/blogs` — Searchable, category-filtered health education article listing with doctor attribution.
- `/blogs/[slug]` — Statically generated article pages with clinical takeaways, linked doctor review, related guides, and doctor-preselected OPD booking.
- `/privacy` and `/terms` — Readable legal placeholders with shared page hero and layout; hospital/legal review is required before production.
- Shared root layout sets fonts and metadata and provides the global `HmsModals` context.

Other roadmap items remain proposals; all routes listed above are implemented in the current frontend.

### Shared layout: `src/components/layout/`

- `BrandEmblem.tsx` — Shared Next Image renderer for the local Fatma logo.
- `TopUtilityBar.tsx` — Desktop-only (`lg` and above) dark clinical navy strip with animated 24/7 emergency status, tabular phone/rating numbers, location, WhatsApp link, and reports action.
- `Navbar.tsx` — Frosted sticky header with scroll shadow and active-route indicators; two-column department and speciality mega-menus with clinical summaries and an OPD/helpline action strip; and an expandable mobile slide-over with animated accordions and pinned emergency and appointment actions.
- `Footer.tsx` — Light-slate enterprise surface, three elevated contact/action cards, responsive four-column information layout, animated mobile accordions, Quick Links including Health Blog, shared-config OPD schedule and Google Maps preview, staff-login action, legal route links, gradient-faded reflection band, and deep-teal bottom bar. Floating call/WhatsApp dock is hidden below `md`.

### Homepage: `src/components/home/`

Homepage section order:

1. Utility bar and navbar
2. Hero and quick actions
3. About and trust
4. Centres of Excellence
5. Hospital statistics
6. Doctors directory
7. Callback / second-opinion form
8. Health packages
9. Testimonials and Google rating
10. Latest health blog articles
11. FAQ
12. Insurance and TPA partners
13. Footer and floating actions

Section behavior:

- `HeroSection.tsx` — Accreditation callout, consultation image, appointment/story actions, and a 2×2 mobile / four-column larger-screen quick-action grid.
- `AboutTrustSection.tsx` — Hospital overview, milestones, and compact care/trust cards.
- `CentresOfExcellence.tsx` — Interactive care-centre tabs, descriptions, procedures, and consultation action.
- `HospitalStatsBar.tsx` — Four data-driven metrics with animated counters.
- `DoctorsDirectory.tsx` — Department filters; mobile snap carousel and shared carousel controls; desktop doctor grid; appointment launches with selected doctor.
- `CallbackBanner.tsx` — Client-side phone validation, department/time selection, responsive form, and local confirmation state.
- `HealthPackages.tsx` — Preventive care package cards and mobile carousel.
- `TestimonialsAndTPA.tsx` — Google-rating/review summary and patient testimonial carousel.
- `HealthBlogPreview.tsx` — Three latest doctor-authored education articles with a link to the complete blog.
- `FaqSection.tsx` — Single-open accessible accordion.
- `InsuranceAndTPA.tsx` — Filterable 12-panel cashless/TPA cards with online logos, fallback favicons and offline monograms, admission document checklist, call action, enquiry modal, and eligibility disclaimer.
- `BlogsPageClient.tsx` — Search by title/topic and filter the six patient guides by their unique categories.
- `BlogDetailClient.tsx` and `BlogArticleCard.tsx` — Editorial article content, key takeaways, doctor review/booking panel, related guides and shared listing/preview cards.
- `blogPostUtils.ts` and `blogTypes.ts` — Server-side author resolution and the minimal listing-card data contract.

### Other client/UI components

- `src/components/doctors/DoctorsPageClient.tsx` — Search by doctor name or qualification, filter by title/specialty, reset and empty states, doctor cards, local portrait/monogram display, and preselected appointment action.
- `src/components/contact/ContactPageClient.tsx` — Contact detail blocks, emergency/OPD/blood-centre/ophthalmology helplines, validated/consented enquiry form, local reference confirmation, Google Maps embed, and quick actions. Submission does not contact the hospital.
- `src/components/about/AppointmentCta.tsx` — OPD booking CTA for the server-rendered About page.
- `src/components/legal/LegalPageShell.tsx` — Shared server-rendered shell for the privacy and terms placeholder pages.
- `src/components/ui/PageHero.tsx` — Shared light-slate architectural sub-header with teal radial glow, pill breadcrumbs, Plus Jakarta Sans title, contextual quick actions, and compact summary panels for About, Doctors, Specialities, Contact, Health Blog, Privacy, and Terms routes.
- `src/components/ui/CarouselControls.tsx` — Accessible pagination dots and previous/next controls; honors reduced-motion preference.
- `src/components/ui/MotionPrimitives.tsx` — Zero-dependency `Reveal` and `AnimatedCounter` using `IntersectionObserver`, with immediate fallbacks for reduced motion or unavailable observer.
- `src/app/globals.css` — Shared form/button/section utilities, `.clinical-card` surface/elevation system, `.font-numeric` tabular-number utility, `.no-scrollbar`, `fadeIn` and `modalIn` animations, focus styles, and global reduced-motion overrides.

## 3. Shared HMS Modal Workflows & Demo Boundaries

`HmsModals.tsx` provides the shared modal context, dialog shell, keyboard dismissal/focus handling, and four forms:

- **OPD appointment:** Uses the current 12 department entries and 12 clinicians; can be prefilled from doctor cards; collects date/time and contact details; creates a local `FH-OPD-XXXX` reference only.
- **Online lab reports:** Accepts a UHID/mobile search and displays sample Pathology/Radiology reports with generated mock PDFs.
- **Admission enquiry:** Collects patient/attendant contact and enquiry type, then shows local success state.
- **Staff login:** Role, staff ID, and password UI ending in a local portal-preview state; authentication is not connected.

The callback and contact forms also produce client-side confirmations only. No appointment, report, admission, callback, contact enquiry, or staff login submission is persisted or delivered to hospital systems. Do not enter real patient or staff data into the demo forms.

## 4. Clinical Data & Visual Assets

Centralized in `src/data/hospitalData.ts`:

- **Four Centres of Excellence:** General & Laparoscopic Surgery & Urology; Obstetrics & Gynaecology; Neurosurgery; General & Internal Medicine.
- **Eight Specialities:** Nephrology; Orthopaedics & Trauma; Paediatrics & Neonatology; Dentistry & Critical Care (ICU); Anaesthesiology & Critical Care; Oral & Maxillofacial Surgery; Emergency & General Medicine (RMO); General & Specialist Care.
- **12 active doctors in `DOCTORS`:** Dr. Md. Tanweer Alam, Dr. Nikhat Fatma, Dr. Manoj Gupta, Dr. Om Prakash Bharti, Dr. Shyam Kishor, Dr. Nishit Anand, Dr. Nikhil Arya, Dr. S. P. Jha, Dr. Sumit Kumar, Dr. Akhlaqur Rahman, Dr. Rajeev Kumar, and Dr. Amitabh Chakravarti. Dr. Pradeep Kumar is not part of the active roster.
- Dr. Tanweer Alam: `MBBS, MS, FMAS`; General & Laparoscopic Surgery and Urology & 360° Stone Care (PCNL, RIRS, URSL, TURP, Laser CLT); daily OPD slot confirmation at `9297933313`.
- Dr. Amitabh Chakravarti: `MBBS, MS (Ophth, Kol), DFM (UK), IPPC (Sydney), PGDGM, PGDHHM`; Sunday free eye check-up camp 10:00 AM–2:00 PM (`₹20` registration) and Ayushman Bharat free eye surgery.
- Other profiles include titles, qualifications, department mappings, highlights, schedules, and optional roles/images. Most OPD slots still require confirmation.
- Four homepage metrics are currently configured: 12 departments and specialities, 12 specialist doctors, 150+ hospital beds and ICU/NICU, and 24/7 trauma/emergency.
- Data includes hospital milestones (including Dr. Nikhat Fatma's “Pranam Purnia” Healthcare Award), three health packages, four testimonials (including a Neha Singh 5-star Google review summary), six FAQs, and 12 supplied cashless panels. The exact wording/source for the Neha Singh review was not provided; the displayed line is a summary, not a verbatim quotation.
- The 12 supplied cashless panels are Ayushman Bharat (PM-JAY), SBI General Insurance, MDIndia Health Insurance TPA, Medi Assist Insurance TPA Pvt. Ltd., Aditya Birla Capital Health Insurance, Reliance General Insurance, Raksha Health Insurance TPA, Family Health Plan Insurance TPA (FHPL), MedSave Health Insurance TPA, Niva Bupa Health Insurance, ManipalCigna Health Insurance, and Care Health Insurance. Check eligibility with the hospital.
- `BLOG_POSTS` contains six educational articles about pregnancy changes, normal delivery preparation, pregnancy care, constipation/piles, hernia repair, and kidney/gallbladder stones. Each article has structured sections and key takeaways, uses a pre-existing local consultation or exterior photo, and links to an ID in the existing 12-doctor roster. The supplied short Tanweer ID did not exist in `DOCTORS`; the data uses the actual roster ID `dr-md-tanweer-alam` so author resolution and doctor-preselected booking work without changing the roster.

Tracked local images under `public/images/`:

- `fatma-logo.png`, `fatma-consultation.png`, `fatma-hospital-exterior.png`
- `assets/doctor/doc1.jpeg` through `doc8.jpeg`

The logo is shared by the header/footer; consultation and exterior imagery are used across hero, About, contact, and speciality views. Eight clinician records reference local JPEGs; the other four use initials/monogram fallbacks. A source TODO requests verification of the `doc4`–`doc8` portrait mapping. Interior photography for specific facilities has not been established by this asset inventory.

## 5. Completed Work & Historical Changelog

### Recent committed route/data work

- Added the dedicated doctors route and client directory with specialty filters, search by name/qualification, reset/empty states, responsive cards, and booking preselection.
- Added the contact route with hospital contacts, enquiry UI, consent checkbox, map embed, and quick patient-service actions.
- Added the speciality route and tabbed detail panel; updated navigation to link speciality entries by department ID.
- Added `/about`, `/privacy`, and `/terms`; the About page presents the exterior image, accreditation message, infrastructure highlights, and an appointment action. The legal pages are explicit placeholders requiring approval.
- Updated navbar/homepage About links, footer legal links, footer cross-page section links, and browser favicon metadata for route parity.
- Reconciled the active `DOCTORS` roster and doctor-directory copy to 12 clinicians; Dr. Pradeep Kumar was removed from the active roster.
- Added supplied doctor details for Dr. Tanweer Alam and Dr. Amitabh Chakravarti, the 150-bed profile, hospital website/social handle, blood-centre and ophthalmology helplines, 12 cashless panels, Neha Singh review summary, and “Pranam Purnia” award milestone.
- Updated the metrics to 12 departments/specialities, 12 doctors, 150+ beds/ICU/NICU, and 24/7 trauma/emergency.
- Unified general OPD hours and individual-slot confirmation copy between `HOSPITAL_CONFIG`, the contact page, and the footer.
- Added eight local doctor portrait JPEGs and configured the local doctor image handling.
- Updated README route, metric, local asset, OPD, and legal-placeholder documentation.
- Expanded and revised the centralized clinical dataset to the current 12 department/service entries and 12 active clinician records.

### Earlier completed homepage, design, and interaction work

- Built the homepage from reusable components and centralized hospital configuration/data.
- Added four-metric stats bar, FAQ accordion, insurer/TPA section, brand emblem, carousel controls, and motion primitives.
- Refined utility bar, sticky navigation, mega-menus, mobile drawer, footer contact ribbon, editorial columns, map preview, and desktop floating action dock.
- Latest enterprise UI polish pass: added crisp antialiasing and display-heading tracking; reusable white clinical cards with consistent borders, elevation, hover physics, and tactile buttons; and tabular numerals for phone numbers, metrics, and OPD schedules.
- Updated `Reveal` to use a 520ms architectural deceleration curve, 14px initial offset, and numeric stagger delays. Fade/modal keyframes, menu/drawer transitions, footer accordions, and carousel controls use consistent motion; reduced-motion support remains active for animation, transitions, scrolling, and counters.
- Restyled the utility bar, active desktop/mobile navigation states, mega-menu icon badges and OPD strip, and all page heroes as light architectural sub-headers. `/specialities` now uses the shared page hero as well.
- Applied the shared clinical-card treatment and equal-height layouts to doctor, care-centre, trust/milestone, health-package, testimonial, and insurance/TPA cards; refined local doctor portrait rings/hover zoom and mobile carousel track padding to avoid clipping.
- Polished the footer contact ribbon, OPD schedule typography, mobile accordion motion, and subtle architectural reflection gradient. No clinical data, doctor/department counts, routes, or image paths were changed in this visual pass.
- Validation after the visual pass: `npm run typecheck`, `npm run lint`, `npm run build`, and `git diff --check` all completed successfully. The built app prerenders `/`, `/about`, `/contact`, `/doctors`, `/privacy`, `/specialities`, and `/terms`; a 375px-wide browser check on `/specialities` reported no horizontal overflow.
- Replaced the cashless/TPA raw name grid with typed `CASHLESS_PARTNERS` metadata for the 12 supplied panels, including categories, domains, support notes, original logo URLs, and fallback favicon URLs. `partners` remains available as a name-only list derived from the typed catalog for backwards compatibility.
- Added filtered partner cards (`Government Scheme`, `Health Insurance`, `TPA Partner`) with primary-to-fallback logo loading and a short-code monogram if both remote images fail. `next.config.ts` now allows the HTTPS Wikimedia and Google favicon hosts while retaining the existing Unsplash image host.
- Added a Cashless Admission & TPA Helpdesk strip with admission document checklist, click-to-call emergency desk, existing admission enquiry modal, and cashless eligibility/pre-authorization disclaimer.
- Validation after the empanelment update: `npm run typecheck`, `npm run lint`, `npm run build`, and `git diff --check` all completed successfully. The production build prerenders all seven application routes; browser inspection showed all 12 partner cards, the expected 1/6/5 category counts, and filtering to five TPA partners.
- Added the `/blogs` listing and statically generated `/blogs/[slug]` article routes for six structured patient-education posts, including metadata, search/category filters, local cover imagery, clinical takeaways, medical disclaimer, doctor review/appointment actions and related articles.
- Added the homepage latest-three Health Blog preview above the FAQ and linked the blog from desktop/mobile navigation and the Footer Quick Links. The posts are summarized in README and documented with route and author-ID details here.
- Blog implementation validation: `npm run typecheck`, `npm run lint`, `npm run build`, and `git diff --check` passed. Next.js statically generated all six article slugs; an unknown slug returned HTTP 404. Browser checks confirmed six listing cards, no horizontal overflow at 375px, and the doctor-specific appointment modal preselected the matching surgeon.
- Added mobile snap carousels for doctors, packages, and testimonials; `.no-scrollbar`; top track padding to prevent badge/hover clipping; auto-centering department chips; compact About/TPA cards; and responsive hero quick actions.
- Previously recorded mobile measurement: approximately 44% less scroll height at a 375px viewport (16,285px to 9,160px) with no horizontal overflow. This is historical project memory and was not re-measured during this audit.
- Added observer-based reveal/counter behavior, fade/modal keyframes, animated accordions and transitions, and `prefers-reduced-motion` handling.
- Updated the footer to a light-slate surface with three contact cards, responsive columns/accordions, contact and map content, a reflection band, and deep-teal copyright strip.
- Replaced earlier generic identity/content with the Fatma Hospital Purnea identity, supplied accreditation wording, clinical offerings, clinician profiles, milestones, and local hospital brand/consultation/exterior images.
- Added doctor portraits as local assets; existing historical notes describe prior stock imagery. Current 12-doctor cards use local image paths for eight records and monograms for four.

### Git audit at this update

- Worktree was clean: no staged, unstaged, or untracked changes reported by `git status --short`.
- Recent history (newest first): merge commit `688b150`, speciality/navigation commit `a6bad26`, doctors/contact/data commit `eed0ec5`, requirements specification commit `d99f7e9`, homepage component/design-system commit `a826550`, and initial wireframe commit `326dfb2`.
- The latest merge has the speciality/navigation and doctors/contact commits as its parents. No uncommitted team edits were present during this audit.

The preceding audit is a historical snapshot from before the latest UI polish pass. At the time this memory update was made, the route/data work and visual polish edits were still present as uncommitted worktree changes; no commit was created.

## 6. Pending Client Inputs & Production Readiness

Confirm with the hospital before public launch:

- Exact doctor OPD days, times, consultation fees, and approved portrait/profile mappings; verify local doctor photo identities.
- Confirm hospital address/contact details, especially the OPD phone digit flagged in source, and verify the configured general OPD hours and doctor-specific slots.
- Cross-check the supplied 150-bed capacity, blood-centre and ophthalmology contacts, 12 cashless panels, Dr. Chakravarti's eye-camp details, Dr. Nikhat Fatma award, and Neha Singh review against the referenced PDF; the PDF was unavailable in the workspace during this update.
- Official NABH certificate number, scope, and validity dates.
- Verified insurer/TPA/government-scheme empanelment list and cashless eligibility language.
- Approved hospital/service metrics, Google rating/review counts, testimonials, health-package prices/inclusions, FAQs, and clinical copy.
- Facility interior images for ICU, NICU, dialysis, operating theatres, and other facilities if those are to be shown.
- Approved DPDP Act privacy notice, consent wording, retention/security practices, and legal terms. The `/privacy` and `/terms` pages are placeholders; the contact form has a consent checkbox, but this is not a complete approved privacy/compliance implementation.
- Production domain/hosting details, official social links, and authorized WhatsApp/SMS/email credentials and integrations.

## 7. Next Engineering Phase (Proposed, Not Implemented)

All current forms and report lookup are frontend demonstrations. After client approval and backend/security design, a proposed Next.js API + Supabase phase may implement:

- `/api/appointments` — persistent booking requests and real `FH-OPD-XXXX` queue/reference tokens.
- `/api/enquiries` — callback, contact, and admission/IPD leads for reception follow-up.
- `/api/reports` — authenticated UHID/mobile report lookup backed by approved patient systems.

Production work must add appropriate authentication/authorization, consent and privacy handling, input validation, secure data storage, operational notifications, and integration with hospital-approved HMS/LIS and messaging systems. The current mock flows are not substitutes for those controls.

## 8. Documentation Notes

- `docs/fatma_hospital_master_project_development_specification.md` provides useful roadmap context, but its feature counts and some architecture descriptions predate the current routes and data expansion. `README.md` is aligned to the current route set and data counts.
- When documentation differs from this file, verify current behavior against `src/` and current hospital-approved facts; update other documentation only as a separate scoped task.
