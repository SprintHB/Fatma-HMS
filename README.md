# Fatma Hospital website

Responsive enterprise healthcare website for Fatma Hospital, built with the Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide React. Its visual system uses white and soft-slate surfaces, slate borders, teal (`#0F766E`) actions, navy text, and restrained emergency-red accents.

## Run locally

```bash
npm install
npm run dev
```

Use `npm run lint`, `npm run typecheck`, and `npm run build` to validate the project.

## Homepage

The homepage includes the dark utility/status bar and frosted sticky navigation with department mega-menus, hero and quick actions, hospital overview and care centres, four hospital metrics, filterable doctor directory, callback form, health packages, testimonials and Google rating strip, FAQ accordion, insurer/TPA partners, and an editorial contact footer with floating call and WhatsApp actions.

Interactive elements include department tabs and filters, the expandable FAQ, callback confirmation, and four shared modal workflows: OPD appointment request, online lab report lookup, admission enquiry, and HMS staff login. Modal submissions, report data, and staff authentication are frontend demonstrations only.

See [memory.md](./memory.md) for the verified component architecture, homepage order, interaction details, and real-data replacement checklist.

## Fatma Hospital information

The central data module contains Fatma Hospital's Purnea address and contact information, the supplied NABH Entry-Level Pre-Accreditation details, eight clinical departments, seven named specialists with their supplied qualifications and clinical highlights, and three hospital/community milestones. The custom assets in `public/images/` are `/images/fatma-logo.png`, `/images/fatma-consultation.png`, and `/images/fatma-hospital-exterior.png`; these are wired into the shared brand mark, hero/consultation imagery, and About section. Specialist portrait URLs are illustrative and OPD hours are shown as “Call to confirm OPD timings” until approved portraits and schedules are provided.

The rating, reviews, testimonials, package prices, FAQ operational details, and insurer names also need hospital approval before public launch. Appointment, callback, admission, lab-report, and staff-portal flows are frontend demonstrations only; connect them to approved hospital services before accepting real patient information. Do not enter real patient or staff data into the demo forms.
