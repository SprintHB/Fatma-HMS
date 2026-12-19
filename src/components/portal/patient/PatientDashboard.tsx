"use client";
import { useWhatsApp } from "@/lib/useWhatsApp";

import {
  Activity,
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  FileText,
  HeartPulse,
  LayoutDashboard,
  MessageCircle,
  Pill,
  Search,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";
import {
  patientCashlessPartner,
  patientDashboardData,
  patientDepartment,
  patientDoctor,
  type DiagnosticReport,
  type PatientAppointment,
} from "./patientDashboardData";

const patient = patientDashboardData;

const formatDate = (date: string, options?: Intl.DateTimeFormatOptions) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", options ?? { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(year, month - 1, day),
  );
};

const toDateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export default function PatientDashboard() {
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<DiagnosticReport | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date(2026, 11, 1));
  const [selectedDate, setSelectedDate] = useState("2026-12-16");

  const query = search.trim().toLowerCase();
  const filteredAppointments = useMemo(
    () =>
      patient.appointments.filter((appointment) => {
        const doctor = patientDoctor(appointment.doctorId);
        const department = patientDepartment(appointment.departmentId);
        return [doctor?.name, department?.name, appointment.diagnosis, appointment.date, appointment.token]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(query));
      }),
    [query],
  );
  const filteredReports = useMemo(
    () =>
      patient.reports.filter((report) => {
        const doctor = patientDoctor(report.doctorId);
        return [report.title, report.category, report.summary, doctor?.name]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(query));
      }),
    [query],
  );

  useEffect(() => {
    if (!selectedReport && !selectedDoctor) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedReport(null);
        setSelectedDoctor(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedReport, selectedDoctor]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <PatientSidebar />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <PatientHeader
          search={search}
          onSearch={setSearch}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((open) => !open)}
        />
        <main id="dashboard" className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Patient overview</p>
              <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Your care, at a glance
              </h1>
              <p className="mt-1 text-sm text-slate-500">A private demo dashboard for your Fatma Hospital visits.</p>
            </div>
            <span className="font-numeric rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
              MEMBER SINCE {patient.patientSince}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <WelcomeCard />
            <HealthSummaryCard />
          </div>

          <KpiGrid />

          <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
            <div className="min-w-0 space-y-5 xl:col-span-8">
              <AppointmentsCard
                appointments={filteredAppointments}
                onFollowUp={setSelectedDoctor}
                query={query}
              />
              <MessagesCalendarCard
                calendarMonth={calendarMonth}
                onCalendarMonthChange={setCalendarMonth}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
            </div>
            <aside className="min-w-0 space-y-5 xl:col-span-4">
              <TimelineCard />
              <DocumentsCard reports={filteredReports} onOpenReport={setSelectedReport} query={query} />
              <PrescriptionsCard />
            </aside>
          </div>

          <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <strong>Demo data only.</strong> This screen is a design preview, not a medical record or source of clinical
            advice. Patient information and clinical entries are illustrative and are not connected to hospital systems.
          </p>
        </main>
      </div>

      {selectedReport && <ReportDialog report={selectedReport} onClose={() => setSelectedReport(null)} />}
      {selectedDoctor && (
        <FollowUpDialog doctorId={selectedDoctor} onClose={() => setSelectedDoctor(null)} />
      )}
    </div>
  );
}

function PatientSidebar() {
  const navItems = [
    { href: "#dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "#appointments", label: "OPD visits", icon: CalendarDays },
    { href: "#messages", label: "Alerts", icon: Bell, badge: "2" },
    { href: "#documents", label: "Documents", icon: FileText },
    { href: "#prescriptions", label: "Prescriptions", icon: Pill },
  ];

  return (
    <aside className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-[#0b0e11] text-white md:sticky md:top-0 md:flex md:h-screen md:w-[250px] md:shrink-0 md:flex-col md:border-0">
      <div className="hidden px-5 pb-5 pt-6 md:block">
        <Link href="/" className="flex items-center gap-3 rounded-xl focus-visible:outline-white">
          <Image
            src="/images/fatma_hospital_logo.webp"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-lg bg-white object-contain p-1"
          />
          <span className="min-w-0">
            <span className="block font-display text-sm font-extrabold leading-tight">Fatma Hospital</span>
            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Patient portal
            </span>
          </span>
        </Link>
        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
          <span className="text-[11px] font-bold uppercase tracking-[0.17em] text-slate-400">Workspace</span>
          <span className="rounded-full bg-teal-500/15 px-2.5 py-1 text-[10px] font-extrabold tracking-[0.12em] text-teal-300">
            PATIENT
          </span>
        </div>
      </div>

      <nav aria-label="Patient dashboard" className="grid grid-cols-5 gap-1 p-2 md:flex md:flex-col md:px-3 md:py-0">
        {navItems.map(({ href, label, icon: Icon, badge }, index) => (
          <a
            key={href}
            href={href}
            aria-current={index === 0 ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[10px] font-semibold transition-colors focus-visible:outline-white md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm ${
              index === 0
                ? "bg-white text-slate-950"
                : "text-slate-400 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span className="relative">
              <Icon size={17} aria-hidden="true" />
              {badge && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {badge}
                </span>
              )}
            </span>
            <span>{label}</span>
          </a>
        ))}
      </nav>

      <div className="mt-auto hidden p-3 md:block">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <p className="flex items-center gap-2 text-xs font-bold text-white">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            24/7 Trauma &amp; Emergency
          </p>
          <a className="font-numeric mt-2 block text-sm font-semibold text-teal-200 hover:text-white" href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}>
            {HOSPITAL_CONFIG.emergencyDisplay}
          </a>
          <div className="my-3 border-t border-white/10" />
          <p className="text-xs font-semibold text-slate-300">{HOSPITAL_CONFIG.bloodCentreName}</p>
          <a className="font-numeric mt-1 block text-sm font-semibold text-teal-200 hover:text-white" href={`tel:${HOSPITAL_CONFIG.bloodCentrePhone}`}>
            {HOSPITAL_CONFIG.bloodCentrePhoneDisplay}
          </a>
          <p className="mt-3 text-[10px] leading-relaxed text-slate-500">{HOSPITAL_CONFIG.address}</p>
        </div>
      </div>
      <div className="hidden px-5 pb-5 pt-2 text-[10px] text-slate-500 md:block">
        <span className="font-numeric">{patient.uhid}</span>
      </div>
    </aside>
  );
}

function PatientHeader({
  search,
  onSearch,
  notificationsOpen,
  onToggleNotifications,
}: {
  search: string;
  onSearch: (value: string) => void;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <label className="relative min-w-0 flex-1 sm:max-w-xl">
          <span className="sr-only">Search reports, doctors, or OPD token</span>
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search reports, doctors, or FH-OPD token"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/10 sm:text-sm"
          />
        </label>

        <div className="relative">
          <button
            type="button"
            aria-label={notificationsOpen ? "Close notifications" : "Open notifications"}
            aria-expanded={notificationsOpen}
            onClick={onToggleNotifications}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <Bell size={18} aria-hidden="true" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
          </button>
          {notificationsOpen && (
            <div className="absolute right-0 top-12 z-30 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold">Recent alerts</h2>
                <button type="button" onClick={onToggleNotifications} aria-label="Close notifications">
                  <X size={16} />
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Your Complete Blood Count report is ready to preview.
              </p>
              <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                OPD token <span className="font-numeric font-bold">{patient.activeOpdToken}</span> is confirmed for
                December 16.
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-2 pr-3 sm:gap-2.5 sm:pl-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
            <UserRound size={16} aria-hidden="true" />
          </span>
          <span className="hidden sm:block">
            <span className="block text-xs font-bold leading-tight">{patient.name}</span>
            <span className="font-numeric mt-0.5 block text-[10px] leading-tight text-slate-500">UHID: {patient.uhid}</span>
          </span>
          <span className="font-numeric hidden text-[10px] font-semibold text-slate-600 max-sm:block">
            {patient.uhid}
          </span>
        </div>
      </div>
    </header>
  );
}

function WelcomeCard() {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#0d9488] p-5 text-white shadow-sm sm:p-7 lg:col-span-8">
      <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border-[28px] border-white/[0.07]" />
      <div className="pointer-events-none absolute -bottom-28 right-20 h-52 w-52 rounded-full border-[24px] border-white/[0.06]" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.17em] text-teal-100">Fatma Hospital · Patient portal</p>
            <h2 className="font-display mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {patient.firstName}
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-teal-50">
              Keep track of your care plan, visit history, and reports in one place.
            </p>
          </div>
          <span className="font-numeric rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold">
            UHID · {patient.uhid}
          </span>
        </div>
        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-white/20 bg-white/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <CalendarDays size={19} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-teal-100">Active OPD token</span>
              <span className="font-numeric mt-1 block text-sm font-extrabold sm:text-base">{patient.activeOpdToken}</span>
            </span>
          </div>
          <span className="font-numeric inline-flex w-fit items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-extrabold text-teal-800">
            Queue #{patient.queuePosition}
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/contact?enquiry=opd"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-50 focus-visible:outline-white"
          >
            <CalendarDays size={15} aria-hidden="true" />
            Book OPD slot
          </Link>
          <a
            href="#documents"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/35 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20 focus-visible:outline-white"
          >
            <FileText size={15} aria-hidden="true" />
            View reports
          </a>
        </div>
      </div>
    </section>
  );
}

function HealthSummaryCard() {
  const vitals = [
    { label: "Blood pressure", value: "122/80", unit: "mmHg", icon: HeartPulse, trend: "Stable" },
    { label: "Blood glucose", value: "96", unit: "mg/dL", icon: Activity, trend: "In range" },
    { label: "SpO₂", value: "98", unit: "%", icon: Activity, trend: "Normal" },
  ];

  return (
    <section className="rounded-2xl bg-[#123b3b] p-5 text-white shadow-sm sm:p-6 lg:col-span-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-200">Latest recorded · demo</p>
          <h2 className="font-display mt-1 text-lg font-bold">Overall health summary</h2>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-teal-100">
          <HeartPulse size={18} aria-hidden="true" />
        </span>
      </div>
      <div className="mt-4 divide-y divide-white/10">
        {vitals.map(({ label, value, unit, icon: Icon, trend }) => (
          <div key={label} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
            <div className="flex items-center gap-2.5">
              <Icon size={16} className="text-teal-200" aria-hidden="true" />
              <span className="text-xs text-teal-50">{label}</span>
            </div>
            <div className="text-right">
              <span className="font-numeric text-sm font-bold">{value}</span>
              <span className="ml-1 text-[10px] text-teal-100/70">{unit}</span>
              <span className="ml-2 hidden rounded-full bg-emerald-300/10 px-2 py-1 text-[9px] font-bold text-emerald-200 sm:inline">
                {trend}
              </span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-teal-100/70">
        Illustrative values only. Always follow guidance from your care team.
      </p>
    </section>
  );
}

function KpiGrid() {
  const metrics = [
    { label: "Vitals stability", value: 92, detail: "3 indicators stable", color: "#0f766e", icon: HeartPulse },
    { label: "Reports ready", value: 75, detail: "3 of 4 available", color: "#2563eb", icon: FileText },
    { label: "OPD queue progress", value: 58, detail: "Queue position 08", color: "#d97706", icon: Clock3 },
    {
      label: "Cashless / TPA status",
      value: 86,
      detail: `${patientCashlessPartner?.shortCode ?? "Scheme"} · demo`,
      color: "#7c3aed",
      icon: ShieldCheck,
    },
  ];

  return (
    <section aria-label="Patient health indicators" className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map((metric) => (
        <KpiCard key={metric.label} {...metric} />
      ))}
    </section>
  );
}

function KpiCard({
  label,
  value,
  detail,
  color,
  icon: Icon,
}: {
  label: string;
  value: number;
  detail: string;
  color: string;
  icon: typeof HeartPulse;
}) {
  const circumference = 2 * Math.PI * 25;

  return (
    <article className="clinical-card flex min-w-0 items-center gap-3 p-3 sm:gap-4 sm:p-4">
      <div className="relative h-14 w-14 shrink-0 sm:h-16 sm:w-16">
        <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" role="img" aria-label={`${label}: ${value}%`}>
          <circle cx="32" cy="32" r="25" fill="none" stroke="#e2e8f0" strokeWidth="5" />
          <circle
            cx="32"
            cy="32"
            r="25"
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - value / 100)}
          />
        </svg>
        <span className="font-numeric absolute inset-0 flex items-center justify-center text-xs font-extrabold text-slate-800">
          {value}%
        </span>
      </div>
      <div className="min-w-0">
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Icon size={13} aria-hidden="true" />
        </span>
        <h2 className="mt-1.5 text-xs font-bold leading-snug text-slate-800 sm:text-sm">{label}</h2>
        <p className="mt-0.5 truncate text-[10px] text-slate-500 sm:text-xs">{detail}</p>
      </div>
    </article>
  );
}

function AppointmentsCard({
  appointments,
  onFollowUp,
  query,
}: {
  appointments: PatientAppointment[];
  onFollowUp: (doctorId: string) => void;
  query: string;
}) {
  return (
    <section id="appointments" className="clinical-card scroll-mt-24 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Your care team</p>
          <h2 className="font-display mt-1 text-base font-bold text-slate-900">Consulted doctors &amp; OPD visits</h2>
        </div>
        <span className="font-numeric rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
          {appointments.length} visits
        </span>
      </div>
      <div className="divide-y divide-slate-100">
        {appointments.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No patient visits match “{query}”. Try a doctor, department, or token.
          </p>
        ) : (
          appointments.map((appointment) => {
            const doctor = patientDoctor(appointment.doctorId);
            const department = patientDepartment(appointment.departmentId);
            if (!doctor) return null;
            return (
              <article key={appointment.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-800">
                    <Stethoscope size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{doctor.name}</h3>
                      <StatusBadge status={appointment.status} />
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">{department?.name ?? doctor.title}</p>
                    <p className="mt-1 text-xs text-slate-700">{appointment.diagnosis}</p>
                    <p className="font-numeric mt-1.5 text-[10px] text-slate-500">
                      {formatDate(appointment.date)} · {appointment.time}
                      {appointment.token ? ` · ${appointment.token}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onFollowUp(appointment.doctorId)}
                  className="inline-flex min-h-9 w-fit shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                  aria-label={`Preselect ${doctor.name} for a follow-up`}
                >
                  Follow up
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: PatientAppointment["status"] }) {
  const classes =
    status === "Completed"
      ? "bg-emerald-50 text-emerald-700"
      : status === "Confirmed"
        ? "bg-blue-50 text-blue-700"
        : "bg-amber-50 text-amber-700";

  return <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${classes}`}>{status}</span>;
}

function MessagesCalendarCard({
  calendarMonth,
  onCalendarMonthChange,
  selectedDate,
  onSelectDate,
}: {
  calendarMonth: Date;
  onCalendarMonthChange: (date: Date) => void;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const whatsappUrl = useWhatsApp();
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (firstDay + 6) % 7;
  const scheduled = patient.appointments.filter((appointment) => appointment.status !== "Completed");
  const eventsOnSelectedDate = scheduled.filter((appointment) => appointment.date === selectedDate);
  const monthLabel = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(calendarMonth);

  const changeMonth = (amount: number) => {
    const nextMonth = new Date(year, month + amount, 1);
    onCalendarMonthChange(nextMonth);
    onSelectDate(toDateKey(nextMonth.getFullYear(), nextMonth.getMonth(), 1));
  };

  return (
    <section id="messages" className="clinical-card scroll-mt-24 grid grid-cols-1 overflow-hidden lg:grid-cols-2">
      <div className="border-b border-slate-100 p-4 sm:p-5 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Care updates</p>
            <h2 className="font-display mt-1 text-base font-bold">Messages &amp; alerts</h2>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <MessageCircle size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <p className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <span className="h-2 w-2 rounded-full bg-teal-600" />
              Report ready
            </p>
            <p className="mt-1.5 pl-4 text-xs leading-relaxed text-slate-600">
              Your Complete Blood Count is ready to preview.
            </p>
            <p className="font-numeric mt-2 pl-4 text-[10px] text-slate-400">Nov 28, 2026 · Patient demo</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <p className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              Appointment confirmed
            </p>
            <p className="mt-1.5 pl-4 text-xs leading-relaxed text-slate-600">
              Your OPD visit is scheduled for Dec 16 at 10:30 AM.
            </p>
            <p className="font-numeric mt-2 pl-4 text-[10px] text-slate-400">{patient.activeOpdToken}</p>
          </div>
        </div>
        {whatsappUrl && <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
        >
          <MessageCircle size={15} aria-hidden="true" />
          WhatsApp hospital desk
        </a>}
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Your schedule</p>
            <h2 className="font-display mt-1 text-base font-bold">OPD calendar</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <p className="font-display mt-4 text-sm font-bold">{monthLabel}</p>
        <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <span key={`${day}-${index}`} className="pb-1 text-[10px] font-bold text-slate-400">
              {day}
            </span>
          ))}
          {Array.from({ length: offset }, (_, index) => (
            <span key={`empty-${index}`} aria-hidden="true" />
          ))}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = index + 1;
            const dateKey = toDateKey(year, month, day);
            const appointment = scheduled.find((item) => item.date === dateKey);
            const isSelected = selectedDate === dateKey;
            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => onSelectDate(dateKey)}
                aria-label={`${formatDate(dateKey, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${appointment ? ", appointment scheduled" : ""}`}
                aria-pressed={isSelected}
                className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition ${
                  isSelected
                    ? "bg-teal-700 font-bold text-white"
                    : appointment
                      ? "bg-teal-50 font-bold text-teal-800 hover:bg-teal-100"
                      : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {day}
                {appointment && !isSelected && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-teal-600" />}
              </button>
            );
          })}
        </div>
        <div className="mt-3 border-t border-slate-100 pt-3">
          <p className="font-numeric text-[10px] font-bold uppercase tracking-wide text-slate-500">
            {formatDate(selectedDate, { weekday: "short", day: "numeric", month: "short" })}
          </p>
          {eventsOnSelectedDate.length > 0 ? (
            eventsOnSelectedDate.map((appointment) => (
              <p key={appointment.id} className="mt-1 text-xs font-semibold text-slate-800">
                {patientDoctor(appointment.doctorId)?.name} · {appointment.time}
              </p>
            ))
          ) : (
            <p className="mt-1 text-xs text-slate-500">No OPD visits scheduled on this date.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function TimelineCard() {
  const milestones = [
    { date: "2026-11-28", title: "Kidney function follow-up", detail: "Dr. Manoj Gupta · Completed", state: "done" },
    { date: "2026-12-16", title: "General health review", detail: "Dr. Md. Tanweer Alam · OPD", state: "next" },
    { date: "2026-12-22", title: "Preventive consultation", detail: "Dr. Nikhat Fatma · OPD", state: "upcoming" },
  ];

  return (
    <section className="clinical-card p-4 sm:p-5">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Care journey</p>
      <h2 className="font-display mt-1 text-base font-bold">Appointment timeline</h2>
      <ol className="mt-5">
        {milestones.map((milestone, index) => (
          <li key={milestone.title} className="relative flex gap-3 pb-5 last:pb-0">
            {index < milestones.length - 1 && (
              <span className="absolute bottom-0 left-[9px] top-5 w-px bg-slate-200" aria-hidden="true" />
            )}
            <span
              className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                milestone.state === "done"
                  ? "bg-emerald-100 text-emerald-700"
                  : milestone.state === "next"
                    ? "bg-teal-700 text-white"
                    : "border border-slate-300 bg-white text-slate-400"
              }`}
            >
              {milestone.state === "done" ? <Check size={11} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <div className="min-w-0">
              <p className="font-numeric text-[10px] font-semibold text-slate-500">{formatDate(milestone.date)}</p>
              <h3 className="mt-0.5 text-xs font-bold text-slate-900">{milestone.title}</h3>
              <p className="mt-0.5 text-[10px] text-slate-500">{milestone.detail}</p>
              {milestone.state === "next" && (
                <span className="mt-1.5 inline-flex rounded-full bg-teal-50 px-2 py-0.5 text-[9px] font-bold text-teal-800">
                  Next appointment
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DocumentsCard({
  reports,
  onOpenReport,
  query,
}: {
  reports: DiagnosticReport[];
  onOpenReport: (report: DiagnosticReport) => void;
  query: string;
}) {
  return (
    <section id="documents" className="clinical-card scroll-mt-24 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Your records</p>
          <h2 className="font-display mt-1 text-base font-bold">Documents by doctors</h2>
        </div>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
          {reports.length} ready
        </span>
      </div>
      <div className="mt-4 space-y-2.5">
        {reports.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-500">
            No documents match “{query}”.
          </p>
        ) : (
          reports.map((report) => {
            const doctor = patientDoctor(report.doctorId);
            return (
              <button
                key={report.id}
                type="button"
                onClick={() => onOpenReport(report)}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-teal-200 hover:bg-teal-50/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <FileText size={16} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-800">{report.title}</span>
                  <span className="mt-1 block truncate text-[10px] text-slate-500">
                    {report.category} · {doctor?.name ?? "Care team"}
                  </span>
                  <span className="font-numeric mt-1 block text-[10px] text-slate-400">{formatDate(report.issuedAt)}</span>
                </span>
                <Eye size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
              </button>
            );
          })
        )}
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
        Demo patient documents only. Preview is not an official clinical report.
      </p>
    </section>
  );
}

function PrescriptionsCard() {
  return (
    <section id="prescriptions" className="clinical-card scroll-mt-24 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Current plan</p>
          <h2 className="font-display mt-1 text-base font-bold">Active prescriptions</h2>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
          <Pill size={16} aria-hidden="true" />
        </span>
      </div>
      <div className="mt-4 space-y-3">
        {patient.prescriptions.map((prescription) => (
          <article key={prescription.id} className="rounded-xl border border-slate-100 p-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-900">{prescription.medicine}</h3>
              <span className="font-numeric rounded-full bg-violet-50 px-2 py-1 text-[9px] font-bold text-violet-700">
                {prescription.dosage}
              </span>
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-slate-600">{prescription.frequency}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{prescription.instructions}</p>
            <p className="font-numeric mt-2 border-t border-slate-100 pt-2 text-[9px] text-slate-400">
              Until {formatDate(prescription.validThrough)} · Demo prescription
            </p>
          </article>
        ))}
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
        Do not start, stop, or change medication based on this illustrative demo.
      </p>
    </section>
  );
}

function ReportDialog({ report, onClose }: { report: DiagnosticReport; onClose: () => void }) {
  const doctor = patientDoctor(report.doctorId);

  const downloadReport = () => {
    const contents = [
      "FATMA HOSPITAL — PATIENT DEMO DOCUMENT",
      `Patient: ${patient.name}`,
      `UHID: ${report.uhid}`,
      `Document: ${report.title}`,
      `Category: ${report.category}`,
      `Issued: ${formatDate(report.issuedAt)}`,
      `Clinician: ${doctor?.name ?? "Care team"}`,
      "",
      report.summary,
      "",
      "Illustrative demo only. Not a clinical record or medical advice.",
    ].join("\n");
    const file = new Blob([contents], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${report.id}-demo.txt`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <DialogFrame title="Document preview" onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-teal-700">{report.category} · DEMO</p>
          <h2 className="font-display mt-1 text-xl font-bold text-slate-900">{report.title}</h2>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <FileText size={19} />
        </span>
      </div>
      <div className="font-numeric mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
        <div>
          <p className="text-[10px] text-slate-500">Patient UHID</p>
          <p className="mt-1 font-bold text-slate-800">{report.uhid}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500">Issued</p>
          <p className="mt-1 font-bold text-slate-800">{formatDate(report.issuedAt)}</p>
        </div>
        <div className="col-span-2">
          <p className="text-[10px] text-slate-500">Clinician</p>
          <p className="mt-1 font-bold text-slate-800">{doctor?.name ?? "Fatma Hospital care team"}</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-slate-200 p-4">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Preview</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{report.summary}</p>
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-amber-800">
        Sample content only. This is not a diagnostic interpretation or an official hospital record.
      </p>
      <button
        type="button"
        onClick={downloadReport}
        className="mt-5 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-bold text-white transition hover:bg-teal-800"
      >
        <Download size={16} aria-hidden="true" />
        Download demo document
      </button>
    </DialogFrame>
  );
}

function FollowUpDialog({ doctorId, onClose }: { doctorId: string; onClose: () => void }) {
  const doctor = patientDoctor(doctorId);
  if (!doctor) return null;

  return (
    <DialogFrame title="Follow-up selection" onClose={onClose}>
      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-teal-700">Selected clinician</p>
      <h2 className="font-display mt-1 text-xl font-bold text-slate-900">{doctor.name}</h2>
      <p className="mt-1 text-sm text-slate-600">{doctor.title}</p>
      <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
        This doctor is preselected for your follow-up request. The demo portal does not book or transmit appointments.
        Contact the OPD desk to confirm availability.
      </p>
      <a
        href={`tel:${HOSPITAL_CONFIG.opdPhone}`}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-bold text-white transition hover:bg-teal-800"
      >
        <CalendarDays size={16} aria-hidden="true" />
        Call OPD desk · {HOSPITAL_CONFIG.opdDisplay}
      </a>
    </DialogFrame>
  );
}

function DialogFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="animate-modalIn my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            autoFocus
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
