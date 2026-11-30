# Fatma Hospital Project Memory

## 1. Project Overview & Tech Stack

- **Framework:** Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide React.
- **Rendering:** `src/app/page.tsx` and `src/app/layout.tsx` are Server Components. Interactive sections, navigation, footer actions, and modal workflows are client components.
- **Design system:** Minimalist enterprise healthcare UI using white (`#FFFFFF`) and soft slate (`#F8FAFC`) surfaces, `border-slate-200`, teal primary (`#0F766E`), navy text (`#0F172A`), and red (`#DC2626`) for emergency actions.
- **Typography and imagery:** Inter and Plus Jakarta Sans via `next/font/google`; remote Unsplash images are configured in `next.config.ts`.

## 2. Verified Folder & Component Architecture

### `src/data/`

- `hospitalData.ts` — Central hospital configuration, navigation, departments, doctor profiles and OPD schedules, hospital statistics and images, FAQs, health packages, testimonials, and insurer/TPA names.

### `src/components/layout/`

- `BrandEmblem.tsx` — Shared `next/image` rendering of the supplied `fatma-logo.png` across header and footer branding.
- `TopUtilityBar.tsx` — Dark clinical status strip with location, emergency phone pill, Google rating, WhatsApp, and patient portal/lab-report modal.
- `Navbar.tsx` — Frosted sticky header with scroll shadow, department mega-menus, reports/appointment CTAs, and mobile drawer with pinned actions.
- `Footer.tsx` — Light-slate four-column footer with white contact/action cards, mobile accordions, trust badges, OPD/map cards, a deep-teal copyright strip, and a tablet/desktop floating call/WhatsApp dock.

### `src/components/home/`

- `AboutTrustSection.tsx` — Hospital overview, care highlights, and compact horizontal patient-safety, lab, and critical-care cards on mobile.
- `CallbackBanner.tsx` — Validated second-opinion/callback form with confirmation state and responsive single-column/2×2 field layout.
- `CentresOfExcellence.tsx` — Department tabs in a mobile horizontal scroller with auto-centering selection, care summary, procedures, and consultation action.
- `DoctorsDirectory.tsx` — Mobile snap carousel with interactive side-scroll controls, auto-centering department filters, and desktop-filtered doctor grid.
- `FaqSection.tsx` — Single-open accessible FAQ accordion with animated panels, rotating chevrons, and compact mobile spacing.
- `HealthPackages.tsx` — Mobile snap carousel with interactive side-scroll controls and desktop grid of preventive package cards.
- `HeroSection.tsx` — Compact mobile hero with constrained image, primary CTAs, trust badge, and a 2×2 quick-action grid.
- `HospitalStatsBar.tsx` — Compact responsive four-metric hospital statistics strip.
- `InsuranceAndTPA.tsx` — Informational insurer/TPA partner grid with compact three-column mobile layout and coverage disclaimer.
- `TestimonialsAndTPA.tsx` — Google rating/review summary and mobile testimonial snap carousel with interactive side-scroll controls.

### `src/components/modals/`

- `HmsModals.tsx` — Shared modal context, keyboard-accessible dialog shell, and appointment, reports, admission, and staff-login forms.

### `src/components/ui/`

- `MotionPrimitives.tsx` — Reusable `Reveal` and `AnimatedCounter` client components using one-shot IntersectionObservers and reduced-motion-aware fallbacks.
- `CarouselControls.tsx` — Accessible mobile pagination dots and previous/next controls synchronized to a horizontal carousel and reduced-motion preference.

## 3. Homepage Section Flow

Rendered order:

1. Top Utility Bar
2. Sticky Navbar
3. Hero + 4-Card Quick Action Bar
4. About & Trust Strip
5. Centres of Excellence (Interactive Tabs)
6. Hospital Stats Bar (4 Metrics)
7. Specialists Directory (Filterable Grid)
8. Second Opinion Callback Banner
9. Health Packages
10. Testimonials & Google Rating Strip
11. FAQ Accordion
12. Insurance/TPA Partners
13. Footer + Floating Call/WhatsApp Actions

## 4. Fatma-HMS Interactive Flows

`HmsModals` owns the shared `openModal(type, doctorId?)` state. Navbar, hero quick actions, doctor cards, utility bar, and footer call this context to open a workflow.

- **OPD Appointment Booking:** Triggered by appointment CTAs; optional doctor preselection filters the department and doctor controls. The form collects department, doctor, preferred date/time, patient name, and mobile. A local demo submission generates an `FH-OPD-XXXX` token and confirmation summary; it does not submit a real booking.
- **Online Lab Reports Lookup:** Triggered by the Lab Reports quick link or utility/footer actions. UHID/mobile search reveals sample Pathology/Radiology reports and mock PDF downloads; no patient system is connected.
- **Admission Enquiry:** Triggered by the hero admission action. The patient/attendant contact and enquiry type form displays local success state; it does not notify hospital staff.
- **HMS Staff Login:** Triggered by the footer staff link. Role, staff ID, and password inputs lead to a local portal-preview state only; authentication is not connected.

Additional client state drives the department tabs, doctor filters, FAQ accordion, and callback form validation/confirmation.

## 5. Fatma Hospital Identity & Clinical Data

The central data module now contains the supplied hospital identity and clinical information:

- **Hospital:** Fatma Hospital, “A Complete Multispeciality Hospital with Trauma Centre”; Line Bazar, Near Kaptan Pul, Purnea, Bihar.
- **Contact:** 24/7 phone `9297933313`, WhatsApp `https://wa.me/919297933313`, and `fatmahospitalpurnea@gmail.com`.
- **Accreditation:** “Seemanchal's First NABH (Entry Level) Pre-Accredited Hospital” and “Another Step Towards Patient Safety & Quality Care,” with the supplied trust badges centralized in `HOSPITAL_CONFIG`.
- **Clinical data:** Eight departments/services are exported through `CENTRES_OF_EXCELLENCE`, `SPECIALITIES`, and the combined `departments` array; seven supplied specialist names, qualifications, department mappings, and clinical highlights populate the doctor directory and appointment modal.
- **Milestones:** The About/Trust section displays the supplied NABH, 24/7 trauma/ICU/NICU/dialysis, and community-celebration updates.
- **Active public assets:** `fatma-logo.png`, `fatma-consultation.png`, and `fatma-hospital-exterior.png` are present in `public/images/`. The logo is used by `BrandEmblem`, the consultation image is used by the hero and consultation data, and the exterior photo is used by About/Trust. All three asset routes returned HTTP 200 and the browser confirmed the rendered images load; no missing-image 404s were observed. The NABH callout is rendered as an inline badge card rather than a separate image.

The provided doctors do not include OPD schedules or approved portrait assets; cards therefore say “Call to confirm OPD timings” and use illustrative stock portraits until the hospital supplies confirmed details. Ratings/reviews, testimonials, package prices, FAQs, and insurer names remain to be verified. Appointment, callback, admission, lab-report, and staff-portal flows are frontend demonstrations only and must be connected to approved systems before collecting real patient or staff information.

## 6. Recent Changelog

- Added `HospitalStatsBar.tsx` with four centralized metrics and placed it immediately above the doctors directory.
- Added `FaqSection.tsx` with six data-driven questions, animated expand/collapse, and accessible accordion controls; placed it before the insurer/TPA section.
- Added the Google rating summary strip, five amber stars, review-count display, and external “Write a Review” link above testimonials.
- Updated doctor cards to uniform `aspect-[4/3.8]` Next Image portraits with top-focused object cropping; replaced the prior specialist-grid image with a solo headshot and configured the Unsplash remote image host.
- Centralized hero/about/consultation image URLs and updated the hero, hospital interior, and clinical consultation imagery.
- Changed the callback form to a responsive 2×2 input grid with its action below.
- Separated the insurer/TPA grid into `InsuranceAndTPA.tsx` so the homepage order matches the documented flow.
- Refined the top utility bar, sticky nav and mega-menus, FH brand emblem, mobile action drawer, footer contact ribbon, editorial columns, Maps preview, watermark, and floating action dock.
- Reduced mobile section spacing, added a `.no-scrollbar` utility, compact hero image and 2×2 quick actions, horizontal snap carousels and swipe hints, one-line filters, compact About/TPA cards, collapsible footer link columns, and hid the floating dock below `md` to avoid covering mobile content.
- Added a lightweight motion layer with observer-triggered `Reveal` and `AnimatedCounter` primitives, staggered hero entrance, animated statistic values, department-panel fades, card hover/portrait motion, and smooth FAQ/footer accordion, navigation drawer, mega-menu, and modal transitions.
- Added `fadeIn` and `modalIn` keyframes plus global reduced-motion overrides; observer-based content becomes visible immediately when reduced motion is requested or IntersectionObserver is unavailable.
- Added top padding to the Health Packages, Doctors Directory, and Testimonials carousel tracks so floating badges and lifted cards are not clipped.
- Replaced static mobile swipe hints with interactive carousel pagination and previous/next controls, and made selected department filter chips auto-scroll into view while respecting reduced motion.
- Redesigned the footer with a clinical light-slate surface, elevated white contact cards, full-color branding, readable white information cards, and a deep medical teal copyright strip; removed the oversized watermark.
- Added a centered, gradient-faded `FATMA HOSPITAL` architectural reflection band below the footer grid and above the teal copyright bar.
- Replaced the prior generic hospital data with the supplied Purnea identity/contact details, NABH Entry-Level Pre-Accreditation copy, eight clinical departments, seven specialist profiles and highlights, updated supported metrics, and three About-section milestones.
- Renamed the two custom hospital photos to `fatma-consultation.png` and `fatma-hospital-exterior.png`, removed the unused duplicate logo, and wired all three custom assets into the application; replaced the stale NABH image slot with an inline accreditation badge card.
- Swapped the geometric emblem for the full Fatma Hospital logo in the shared brand component and removed adjacent duplicate wordmarks from Navbar and Footer.
