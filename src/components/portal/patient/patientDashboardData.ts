import { archivedDoctors, CASHLESS_PARTNERS, departments, DOCTORS } from "@/data/hospitalData";

export interface PatientAppointment {
  id: string;
  patientId: string;
  uhid: string;
  doctorId: string;
  departmentId: string;
  diagnosis: string;
  date: string;
  time: string;
  status: "Completed" | "Confirmed" | "Upcoming";
  token?: string;
}

export interface DiagnosticReport {
  id: string;
  patientId: string;
  uhid: string;
  title: string;
  category: "Pathology" | "Radiology" | "Prescription";
  issuedAt: string;
  summary: string;
  doctorId: string;
}

export interface PrescriptionItem {
  id: string;
  patientId: string;
  uhid: string;
  medicine: string;
  dosage: string;
  frequency: string;
  instructions: string;
  prescribedBy: string;
  validThrough: string;
}

export interface PatientDashboardData {
  patientId: string;
  uhid: string;
  name: string;
  firstName: string;
  patientSince: string;
  activeOpdToken: string;
  queuePosition: string;
  appointments: PatientAppointment[];
  reports: DiagnosticReport[];
  prescriptions: PrescriptionItem[];
  cashlessPartnerId: string;
}

export const patientDashboardData: PatientDashboardData = {
  patientId: "patient-demo-0842",
  uhid: "FH-2026-0842",
  name: "Aarav Kumar",
  firstName: "Aarav",
  patientSince: "2024",
  activeOpdToken: "FH-OPD-1042",
  queuePosition: "08",
  cashlessPartnerId: "pm-jay",
  appointments: [
    {
      id: "visit-1042",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      doctorId: "dr-md-tanweer-alam",
      departmentId: "general-surgery-urology",
      diagnosis: "Routine health review",
      date: "2026-12-16",
      time: "10:30 AM",
      status: "Confirmed",
      token: "FH-OPD-1042",
    },
    {
      id: "visit-1031",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      doctorId: "dr-manoj-gupta",
      departmentId: "nephrology",
      diagnosis: "Kidney function follow-up",
      date: "2026-11-28",
      time: "11:15 AM",
      status: "Completed",
    },
    {
      id: "visit-1019",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      doctorId: "dr-amitabh-chakravarti",
      departmentId: "general-specialist-care",
      diagnosis: "Vision and eye health review",
      date: "2026-10-19",
      time: "02:00 PM",
      status: "Completed",
    },
    {
      id: "visit-1050",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      doctorId: "dr-nikhat-fatma",
      departmentId: "obstetrics-gynaecology",
      diagnosis: "Preventive consultation",
      date: "2026-12-22",
      time: "12:00 PM",
      status: "Upcoming",
    },
  ],
  reports: [
    {
      id: "report-path-0842-01",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      title: "Complete Blood Count",
      category: "Pathology",
      issuedAt: "2026-11-28",
      summary: "Demo summary: key blood count markers are within the reference range.",
      doctorId: "dr-manoj-gupta",
    },
    {
      id: "report-radio-0842-01",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      title: "Renal Ultrasound",
      category: "Radiology",
      issuedAt: "2026-11-28",
      summary: "Demo summary: imaging report is ready for discussion with your clinician.",
      doctorId: "dr-manoj-gupta",
    },
    {
      id: "report-rx-0842-01",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      title: "Consultation prescription",
      category: "Prescription",
      issuedAt: "2026-11-28",
      summary: "Demo prescription record. Follow the directions provided by your doctor.",
      doctorId: "dr-manoj-gupta",
    },
  ],
  prescriptions: [
    {
      id: "rx-0842-01",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      medicine: "Vitamin D3",
      dosage: "60,000 IU",
      frequency: "Once weekly",
      instructions: "Take after a meal, as advised by your doctor.",
      prescribedBy: "dr-manoj-gupta",
      validThrough: "2026-12-28",
    },
    {
      id: "rx-0842-02",
      patientId: "patient-demo-0842",
      uhid: "FH-2026-0842",
      medicine: "Calcium supplement",
      dosage: "500 mg",
      frequency: "Once daily",
      instructions: "Take with food. Confirm continued use at your next visit.",
      prescribedBy: "dr-manoj-gupta",
      validThrough: "2026-12-28",
    },
  ],
};

export const patientDoctor = (doctorId: string) =>
  DOCTORS.find((doctor) => doctor.id === doctorId) ?? archivedDoctors.find((doctor) => doctor.id === doctorId);

export const patientDepartment = (departmentId: string) =>
  departments.find((department) => department.id === departmentId);

export const patientCashlessPartner = CASHLESS_PARTNERS.find(
  (partner) => partner.id === patientDashboardData.cashlessPartnerId,
);
