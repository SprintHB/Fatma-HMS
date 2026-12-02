# Fatma Hospital — Master Website Architecture & Requirements Specification

**Document Version:** 1.0  
**Project Name:** Fatma Hospital Web Platform & Patient Portal  
**Prepared For:** Fatma Hospital (Line Bazar, Near Kaptan Pul, Purnea, Bihar)  
**Prepared By:** SPRINT  
**Last Updated:** December 2, 2026  

---

## 1. Executive Summary & Project Vision

This document serves as the single source of truth for developing, scaling, and launching the **Fatma Hospital** digital platform. It combines the current Next.js frontend prototype architecture with the comprehensive functional, clinical, operational, and compliance requirements gathered in the SPRINT Discovery Questionnaire.

### 1.1 Hospital Identity & Positioning
- **Brand Name:** Fatma Hospital
- **Tagline:** *"A Complete Multispeciality Hospital with Trauma Centre"*
- **Accreditation Status:** *"Seemanchal's First NABH (Entry Level) Pre-Accredited Hospital"* — *"Another Step Towards Patient Safety & Quality Care"*
- **Primary Location:** Line Bazar, Near Kaptan Pul, Purnea, Bihar, India
- **Primary Emergency & Helpline:** `+91 92979 33313` (24/7 Helpline & WhatsApp)
- **Official Email:** `fatmahospitalpurnea@gmail.com`
- **Target Geography:** Purnea, Seemanchal region, and surrounding districts in Bihar.

---

## 2. Technical Architecture & Design System

### 2.1 Core Tech Stack
- **Framework:** Next.js (App Router)
- **Language:** TypeScript & React
- **Styling:** Tailwind CSS (with custom utilities such as `.no-scrollbar` and reduced-motion keyframes)
- **Icons:** Lucide React
- **Typography:** `Inter` and `Plus Jakarta Sans` loaded via `next/font/google`
- **Rendering Strategy:**
  - Server Components (`src/app/layout.tsx`, `src/app/page.tsx`) for SEO, initial metadata, and layout shells.
  - Client Components for interactive sections, navigation mega-menus, horizontal carousels, filterable directories, accordions, and modal workflows.

### 2.2 Visual Design System
- **Primary Surface:** Pure White (`#FFFFFF`) & Soft Clinical Slate (`#F8FAFC`)
- **Borders & Dividers:** `border-slate-200`
- **Primary Brand Accent:** Deep Medical Teal (`#0F766E`)
- **Primary Typography / Dark Surface:** Deep Navy (`#0F172A`)
- **Emergency & Critical Actions:** Clinical Red (`#DC2626`)
- **Motion & Accessibility:**
  - `MotionPrimitives.tsx` (`Reveal`, `AnimatedCounter`) powered by one-shot `IntersectionObserver` hooks.
  - Strict respect for `prefers-reduced-motion` across animations, carousels, and auto-centering tab chips.

### 2.3 Verified Codebase Directory Structure

```text
public/
└── images/
    ├── fatma-logo.png               # Verified official brand logo
    ├── fatma-consultation.png       # Verified clinical consultation photo
    └── fatma-hospital-exterior.png  # Verified hospital building exterior photo

src/
├── app/
│   ├── layout.tsx                   # Root Server Component, fonts, global metadata
│   └── page.tsx                     # Homepage Server Component assembling 13 sections
├── data/
│   └── hospitalData.ts              # Centralized config, departments, doctors, FAQs, packages, TPAs
└── components/
    ├── layout/
    │   ├── BrandEmblem.tsx          # Shared next/image logo renderer
    │   ├── TopUtilityBar.tsx        # Status strip: location, emergency pill, Google rating, WhatsApp, portal
    │   ├── Navbar.tsx               # Frosted sticky header, department mega-menus, mobile action drawer
    │   └── Footer.tsx               # 4-col clinical footer, trust badges, map card, reflection band, floating dock
    ├── home/
    │   ├── HeroSection.tsx          # Hero banner, NABH badge card, 2x2 quick-action grid
    │   ├── AboutTrustSection.tsx    # Hospital overview, NABH/24x7/community milestones, exterior photo
    │   ├── CentresOfExcellence.tsx  # Interactive department tabs, procedures, consultation CTA
    │   ├── HospitalStatsBar.tsx     # 4 animated key hospital metrics
    │   ├── DoctorsDirectory.tsx     # Filterable specialist grid (desktop) & snap carousel (mobile)
    │   ├── CallbackBanner.tsx       # Validated 2x2 second-opinion/callback request form
    │   ├── HealthPackages.tsx       # Preventive health check-up packages grid & mobile carousel
    │   ├── TestimonialsAndTPA.tsx   # Google rating summary strip + patient review carousel
    │   ├── FaqSection.tsx           # Single-open accessible FAQ accordion (6 core items)
    │   └── InsuranceAndTPA.tsx      # Empanelled insurers/TPA grid + cashless disclaimer
    ├── modals/
    │   └── HmsModals.tsx            # Global modal provider (OPD Booking, Lab Reports, Admission, Staff Login)
    └── ui/
        ├── MotionPrimitives.tsx     # Reveal & AnimatedCounter components
        └── CarouselControls.tsx     # Accessible pagination dots & prev/next controls
```

---

## 3. Current Implementation Status vs. Production Gaps

### 3.1 Completed Frontend Foundations (Phase 1 Prototype)
- **Homepage Flow (13 Sections):** Top Utility Bar $\rightarrow$ Sticky Navbar $\rightarrow$ Hero + 4 Quick Actions $\rightarrow$ About & Trust Strip $\rightarrow$ Centres of Excellence $\rightarrow$ Hospital Stats Bar $\rightarrow$ Specialists Directory $\rightarrow$ Callback Banner $\rightarrow$ Health Packages $\rightarrow$ Testimonials & Google Rating $\rightarrow$ FAQ Accordion $\rightarrow$ Insurance/TPA Partners $\rightarrow$ Footer & Floating Dock.
- **Interactive Modal Workflows (`HmsModals.tsx`):**
  - *OPD Appointment Booking:* Pre-selects doctor/department, generates local demo token (`FH-OPD-XXXX`).
  - *Online Lab Reports Lookup:* Searches by UHID/Mobile and displays mock Pathology/Radiology PDF downloads.
  - *Admission Enquiry:* Collects patient/attendant details and displays local confirmation.
  - *HMS Staff Login:* Role-based UI preview shell.

### 3.2 Pending Verification & Mock Data to Replace Before Go-Live
| Area | Current State in Codebase | Action Required Before Production |
| :--- | :--- | :--- |
| **Doctor Profiles** | 7 specialists listed with qualifications & clinical highlights; uses stock Unsplash portraits and *"Call to confirm OPD timings"*. | Replace stock photos with verified doctor headshots; add confirmed OPD days/timings. |
| **Clinical & Trust Metrics** | Placeholder/estimated numbers for Google rating, review counts, and stats bar. | Confirm exact bed capacity, establishment year, doctor count, and verified Google Business rating. |
| **Health Packages** | Placeholder package structures and pricing. | Supply official preventive health check-up names, included tests, and INR pricing. |
| **Insurance & TPAs** | Generic insurer/TPA placeholder list. | Supply official empanelled TPAs, private insurers, and govt schemes (e.g., Ayushman Bharat / PM-JAY). |
| **Backend Integrations** | All forms (Booking, Reports, Callback, Admission, Login) run in client-side demo state only. | Connect to Hospital Management System (HMS) APIs, SMS/WhatsApp gateways, and database storage. |

---

## 4. Site Architecture & Page Roadmap (Multi-Page Expansion)

While the current build focuses on a high-converting homepage with modal workflows, the SPRINT specification outlines the full multi-page site map to be prioritized across **Phase 1 (Core Launch)** and **Phase 2 (Portal & Advanced Features)**:

### 4.1 Core Public Pages (Phase 1 Priority)
1. **Home Page (`/`)** — Implemented; requires production content binding.
2. **About Us (`/about`)** — History, vision, mission, leadership/management message, NABH Entry-Level Pre-Accreditation details, and milestones.
3. **Departments & Centres of Excellence (`/departments`, `/departments/[slug]`)** — Dedicated landing pages for each of the 8+ clinical departments with conditions treated, procedures, technology, and department specialists.
4. **Doctors Directory & Profile Pages (`/doctors`, `/doctors/[slug]`)** — Searchable/filterable directory by specialty, availability, and name, plus individual doctor biography and booking pages.
5. **Emergency & Trauma Services (`/emergency`)** — Dedicated 24/7 Trauma Centre, ICU, NICU, Dialysis, and Ambulance request page with prominent click-to-call (`9297933313`).
6. **Health Packages (`/health-packages`)** — Detailed comparison of preventive check-ups with online booking/enquiry.
7. **Insurance, TPA & Government Schemes (`/insurance-tpa`)** — Cashless hospitalization process, document checklist, empanelled list (Ayushman Bharat, TPAs), and pre-authorisation enquiry form.
8. **Patient & Visitor Information (`/patient-guide`)** — Visiting hours, admission/discharge workflow, room categories/tariffs, and billing guidelines.
9. **Contact Us (`/contact`)** — Interactive Google Map (Line Bazar, Near Kaptan Pul, Purnea), directions, department extensions, and general enquiry form.
10. **Legal & Compliance Pages (`/privacy-policy`, `/terms`, `/disclaimer`)** — Mandatory healthcare disclaimers, DPDP Act 2023 privacy policy, and cookie policy.

### 4.2 Secondary & Growth Pages (Phase 1.5 / Phase 2)
- **Facilities & Infrastructure (`/facilities`)** — Diagnostic labs, radiology, modular OTs, critical care units.
- **Gallery (`/gallery`)** — Categorized hospital photos, facility tours, and event videos.
- **News, Events & CSR Health Camps (`/events`)** — Community outreach, free health camps, and press releases.
- **Patient Testimonials (`/testimonials`)** — Verified patient recovery stories and video reviews.
- **Careers (`/careers`)** — Current clinical/non-clinical openings with resume upload form.
- **Feedback & Grievance Redressal (`/feedback`)** — Patient experience rating and formal grievance submission (aligned with NABH standards).
- **Health Library / Blog (`/blog`)** — Doctor-reviewed patient education articles for local SEO.

---

## 5. Functional Modules & Integrations Specification

### 5.1 Patient-Facing Digital Modules
1. **OPD Appointment Engine:**
   - Select Department $\rightarrow$ Doctor $\rightarrow$ Date $\rightarrow$ Time Slot $\rightarrow$ Patient Name & Mobile (OTP verification recommended).
   - Automated booking confirmation & reminders via **SMS / WhatsApp Business API / Email**.
   - Rescheduling and cancellation flow via booking reference/token ID.
2. **Online Lab & Radiology Report Portal:**
   - Secure login using **UHID / Registered Mobile Number + OTP**.
   - View and download verified PDF pathology/radiology reports directly from the LIS/HMS.
3. **Emergency & Ambulance Quick-Action:**
   - Persistent click-to-call (`tel:+919297933313`) and WhatsApp (`https://wa.me/919297933313`) across mobile sticky bars, top utility bar, and desktop floating dock.
4. **Enquiry & Pre-Authorisation Workflows:**
   - Second Opinion / Callback Request form.
   - Admission Enquiry form.
   - Cashless Insurance Pre-Authorisation Enquiry form (with insurance card upload).
5. **Optional / Phase 2 Modules (Pending Client Confirmation):**
   - Teleconsultation / Video Consultation integration.
   - Payment Gateway integration (Razorpay / PayU / CCAvenue) for OPD fees, health packages, and IPD advance payments.
   - Home sample collection booking.
   - ABDM / ABHA (Ayushman Bharat Digital Mission) health ID integration.

### 5.2 Admin Panel / CMS & Role-Based Access Control (RBAC)
To empower the Fatma Hospital team to manage updates without developer intervention, the backend CMS must support:
- **User Roles:**
  - *Super Admin:* Full system, user, and settings access.
  - *Content / Marketing Editor:* Manage banners, blogs, events, FAQs, and SEO metadata.
  - *HR Manager:* Manage job postings and view applicant resumes.
  - *Front Desk / Reception:* View/manage OPD appointment requests, callbacks, and admission enquiries.
- **Editable Entities:** Doctors & OPD schedules, Departments, Health Packages, Empanelled TPAs, Homepage Alert Banners/Popups, Gallery, and News/Events.
- **Notifications & Reporting:** Automated email/SMS/dashboard alerts to hospital staff upon form submission; downloadable CSV/Excel reports for appointments and enquiries.

---

## 6. Security, Compliance & SEO Requirements

### 6.1 Healthcare Security & Regulatory Compliance (India)
- **DPDP Act 2023 (Digital Personal Data Protection Act):** Explicit user consent checkboxes on all patient forms, clear data retention policies, and encrypted storage of Personally Identifiable Information (PII) and Protected Health Information (PHI).
- **Transport & Application Security:** Mandatory HTTPS/SSL, rate-limiting on OTP/form endpoints, CSRF protection, and sanitized inputs.
- **NABH Digital Guidelines:** Display accurate accreditation status (*NABH Entry Level Pre-Accredited*), transparent patient rights/responsibilities, and accessible grievance redressal channels.
- **Medical Ethics & Advertising Compliance:** Ensure doctor profiles and clinical descriptions adhere to National Medical Commission (NMC) guidelines (factual qualifications, experience, and services without unverified claims).

### 6.2 Search Engine Optimization (SEO) & Performance
- **Local SEO Focus:** Target keywords around *"Best Multispeciality Hospital in Purnea"*, *"Trauma Centre in Purnea"*, *"NABH Accredited Hospital in Seemanchal"*, and specialty-specific queries across Purnea, Katihar, Araria, and Kishanganj.
- **Structured Data (JSON-LD):** Implement `Hospital`, `MedicalClinic`, `Physician`, and `FAQPage` schema markup.
- **Technical SEO:** Dynamic `sitemap.xml`, `robots.txt`, canonical URLs, optimized `next/image` WebP delivery, and Core Web Vitals optimization (LCP < 2.5s, CLS < 0.1).

---

## 7. Client Action Checklist (Information Required from Fatma Hospital)

To transition from the current frontend build to full production deployment, the following inputs from the **SPRINT Requirement Questionnaire** must be finalized and signed off by the Fatma Hospital stakeholders:

- [ ] **Stakeholders & Governance:** Confirm Project Owner, day-to-day POC, medical content reviewer, and UAT sign-off team.
- [ ] **Hospital Facts:** Confirm exact bed capacity, year of establishment, total doctors/departments, and official NABH certificate validity details.
- [ ] **Doctor Data:** Provide approved high-resolution portraits, exact OPD schedules/timings, and registration numbers for all doctors.
- [ ] **Clinical & Package Content:** Confirm department descriptions, health package inclusions/prices, and official empanelled insurer/TPA/Ayushman Bharat lists.
- [ ] **Third-Party Credentials:** Provide domain registrar access, hosting preferences, Google Business Profile link, social media URLs, and preferred SMS/WhatsApp/Payment Gateway accounts.
- [ ] **Scope Sign-Off (Must Have vs. Phase 2):** Confirm priority for Payment Gateway, Patient Portal/HMS API integration, Teleconsultation, Careers portal, and Hindi/regional language support.