# Fatma Hospital website

Responsive enterprise healthcare website for Fatma Hospital, built with the Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide React. Its visual system uses white and soft-slate surfaces, slate borders, teal (`#0F766E`) actions, navy text, and restrained emergency-red accents.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. The development command pins loopback, the workspace `.hms` SQLite catalog and development-only review content. Local submissions are simulated by default. Set `HMS_REQUEST_MODE=supabase` in the server-side .env to save appointments and lab requests to the configured project. Team preview and other development forms remain simulated. Staff sign-in and admin actions still use configured services. Do not use real patient data.

For team review, run `npm run share` in the same checkout with Cloudflare Tunnel installed. It relays the running site through a public route allowlist. The temporary HTTPS address changes when the tunnel restarts. Use `npm run check:dev -- <team-url>` to compare both sites or `npm run check:dev` for local checks. See the latest entry in [memory.md](./memory.md) for pending approvals.

Use `npm run lint`, `npm run typecheck`, and `npm run build` to validate the project.

## Homepage

The homepage includes the dark utility/status bar and frosted sticky navigation with department mega-menus, hero and quick actions, hospital overview and care centres, four hospital metrics, filterable doctor directory, callback form, health packages, testimonials and Google rating strip, a latest-articles health blog preview, FAQ accordion, insurer/TPA partners, and an editorial contact footer with floating call and WhatsApp actions.

Interactive elements include department tabs and filters, the expandable FAQ, callback confirmation, and four shared modal workflows: OPD appointment request, online lab report lookup, admission enquiry, and HMS staff login. Staff authentication requires the configured Supabase environment.

See [memory.md](./memory.md) for the verified component architecture, homepage order, interaction details, and real-data replacement checklist.

## Routes

- `/` — Homepage
- `/about` — Hospital overview, accreditation messaging, clinical infrastructure, and OPD consultation CTA
- `/doctors` — Searchable and filterable 12-doctor directory
- `/specialities` — Speciality detail panels
- `/contact` — Contact information, enquiry form, map, and patient-service actions
- `/blogs` — Searchable, category-filtered doctor-authored patient education articles
- `/blogs/[slug]` — Static article pages with clinical takeaways, linked doctor review, related guides, and OPD booking
- `/privacy` and `/terms` — Clearly marked legal-content placeholders for hospital review

## Fatma Hospital information

The central data module contains the supplied Fatma Hospital identity and contact information, NABH Entry-Level Pre-Accreditation copy, 12 combined clinical entries (four Centres of Excellence and eight Specialities), and a strictly 12-doctor roster. Current homepage metrics are 12 Clinical Departments & Specialities, 12 Specialist Doctors, 150+ Hospital Beds & ICU/NICU, and 24/7 Trauma & Emergency.

The configured facility profile is a 150-bed multispeciality hospital with Trauma Centre, ICU, NICU, and HDU at NH-31, Line Bazar, Near Kaptan Pul, Purnea, Bihar - 854301. Main/emergency desk: `9297933313`; secondary helpline: `9065528676`; Yuva Blood Centre (24/7): `7061677031`; Ophthalmology/Sunday Eye Camp desk: `7699487048` and `+91 98322 64304`. Website: [fatmahospitalpurnea.com](https://www.fatmahospitalpurnea.com); Instagram: [@fatmahospitalpurnea](https://www.instagram.com/fatmahospitalpurnea/).

The approved cashless panel list currently configured in the app is: Ayushman Bharat (PM-JAY), SBI General Insurance, MDIndia Health Insurance TPA, Medi Assist Insurance TPA Pvt. Ltd., Aditya Birla Capital Health Insurance, Reliance General Insurance, Raksha Health Insurance TPA, Family Health Plan Insurance TPA (FHPL), MedSave Health Insurance TPA, Niva Bupa Health Insurance, ManipalCigna Health Insurance, and Care Health Insurance.

The `BLOG_POSTS` dataset contains six patient-awareness guides covering pregnancy and maternity, constipation and piles, hernia, and kidney/gallbladder stones. Posts link to current `DOCTORS` records and use existing local consultation/exterior images. Detail routes are statically generated from the dataset; the page UI includes search, category filters, key takeaways, structured content, doctor attribution, and related articles. Content is for general education and is not personal medical advice.

Dr. Md. Tanweer Alam's profile includes Urology & 360° Stone Care (PCNL, RIRS, URSL, TURP, Laser CLT) and a daily OPD slot-confirmation note. Dr. Amitabh Chakravarti's profile includes the Sunday free eye-check-up camp (10:00 AM–2:00 PM, ₹20 registration) and Ayushman Bharat free eye surgery. The data also records a Neha Singh 5-star Google review summary praising Dr. Nikhat Fatma's maternity and delivery care, and her “Pranam Purnia” Healthcare Award milestone.

The local image assets in `public/images/` include `/images/fatma-logo.png`, `/images/fatma-consultation.png`, `/images/fatma-hospital-exterior.png`, and eight doctor JPEGs under `/images/assets/doctor/`. The logo is also configured as the browser tab icon. Four clinician profiles use monogram fallbacks until approved portraits are available or mapped.

General OPD hours are displayed as Monday–Saturday, 9:00 AM–8:00 PM; Sunday, Emergency & IPD only. Patients should call the OPD desk to confirm individual doctor slots. Confirm hours and contact details with the hospital before launch.

The privacy and terms pages are placeholders, not approved legal notices. Hospital, clinician, helpline, panel, award, and review details in this update were supplied as coming from a 60-page PDF scan; that PDF was not present in the workspace for independent cross-checking. Confirm them against the approved source before production. Other ratings, testimonials, package prices, and FAQ operational details may also need approval. Appointment, callback, admission, contact, lab-report, and staff-portal flows are frontend demonstrations only; connect them to approved hospital services before accepting real patient information. Do not enter real patient or staff data into the demo forms.
