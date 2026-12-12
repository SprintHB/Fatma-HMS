"use client";

import {
  Activity,
  BedDouble,
  ClipboardList,
  FileCheck2,
  FileUp,
  FlaskConical,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import {
  CASHLESS_PARTNERS,
  departments,
  DOCTORS,
} from "@/data/hospitalData";
import { demoBedSnapshot } from "@/components/portal/admin/adminDashboardData";
import type {
  EnquiryStatus,
  QueueStatus,
  StaffDiagnosticReport,
  StaffEnquiry,
  StaffOpdToken,
  StaffTpaCase,
} from "./staffDemoData";

export function OpdQueuePanel({
  tokens,
  query,
  scope,
  canWrite,
  onStatusChange,
}: {
  tokens: readonly StaffOpdToken[];
  query: string;
  scope: string;
  canWrite: boolean;
  onStatusChange: (id: string, status: QueueStatus) => void;
}) {
  const filteredTokens = tokens.filter((token) => {
    const doctor = DOCTORS.find((item) => item.id === token.doctorId);
    const department = departments.find((item) => item.id === token.departmentId);
    return [token.token, doctor?.name, department?.name, token.status]
      .filter(Boolean)
      .some((value) => value?.toLowerCase().includes(query));
  });

  return (
    <PanelCard
      id="opd"
      eyebrow="Outpatient department · demo queue"
      title="OPD queue & walk-in tokens"
      icon={ClipboardList}
      scope={scope}
      meta={`${filteredTokens.length} sample tokens`}
    >
      <div className="space-y-2.5">
        {filteredTokens.length ? filteredTokens.map((token) => {
          const doctor = DOCTORS.find((item) => item.id === token.doctorId);
          const department = departments.find((item) => item.id === token.departmentId);
          return (
            <article key={token.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
                  <span className="font-numeric text-[10px] font-extrabold">{token.token.slice(-2)}</span>
                </span>
                <div className="min-w-0">
                  <p className="font-numeric text-xs font-extrabold text-slate-900">{token.token}</p>
                  <p className="mt-1 truncate text-[10px] text-slate-600">{department?.name ?? "OPD"} · {doctor?.name ?? "Care team"}</p>
                  <p className="mt-1 text-[9px] text-slate-400">Walk-in demo token · {token.issuedAt}</p>
                </div>
              </div>
              {canWrite ? (
                <label className="text-[9px] font-semibold text-slate-500">
                  Queue status
                  <select
                    value={token.status}
                    onChange={(event) => onStatusChange(token.id, event.target.value as QueueStatus)}
                    className="mt-1 block h-9 rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-700"
                  >
                    <option>Waiting</option>
                    <option>In consultation</option>
                    <option>Complete</option>
                  </select>
                </label>
              ) : (
                <StatusPill value={token.status} />
              )}
            </article>
          );
        }) : <EmptyFilter query={query} label="OPD tokens" />}
      </div>
      <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
        Demo tokens only. Queue actions are local and will later connect to <code>/api/appointments</code>.
      </p>
    </PanelCard>
  );
}

export function LeadsPanel({
  enquiries,
  query,
  scope,
  canUpdate,
  onStatusChange,
}: {
  enquiries: readonly StaffEnquiry[];
  query: string;
  scope: string;
  canUpdate: boolean;
  onStatusChange: (id: string, status: EnquiryStatus) => void;
}) {
  const filteredEnquiries = enquiries.filter((enquiry) =>
    [enquiry.type, enquiry.status, enquiry.summary].some((value) => value.toLowerCase().includes(query)),
  );

  return (
    <PanelCard
      id="leads"
      eyebrow="Website enquiries · demo"
      title="Website leads & enquiries"
      icon={Activity}
      scope={scope}
      meta={`${filteredEnquiries.length} sample leads`}
    >
      <div className="space-y-2.5">
        {filteredEnquiries.length ? filteredEnquiries.map((enquiry) => (
          <article key={enquiry.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-900">{enquiry.type}</span>
                <StatusPill value={enquiry.status} />
              </div>
              <p className="mt-1.5 text-[10px] leading-relaxed text-slate-600">{enquiry.summary}</p>
              <p className="font-numeric mt-1.5 text-[9px] text-slate-400">{enquiry.receivedAt} · anonymous demo record</p>
            </div>
            {canUpdate && (
              <label className="shrink-0 text-[9px] font-semibold text-slate-500">
                Update status
                <select
                  value={enquiry.status}
                  onChange={(event) => onStatusChange(enquiry.id, event.target.value as EnquiryStatus)}
                  className="mt-1 block h-9 rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-700"
                >
                  <option>New</option>
                  <option>Contacted</option>
                  <option>Closed</option>
                </select>
              </label>
            )}
          </article>
        )) : <EmptyFilter query={query} label="website enquiries" />}
      </div>
      <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
        Statuses are local demo state; enquiry data will later connect to <code>/api/enquiries</code>.
      </p>
    </PanelCard>
  );
}

export function DiagnosticsPanel({
  reports,
  query,
  scope,
  canRead,
  canUpload,
  uploadedFiles,
  onFilesSelected,
}: {
  reports: readonly StaffDiagnosticReport[];
  query: string;
  scope: string;
  canRead: boolean;
  canUpload: boolean;
  uploadedFiles: readonly string[];
  onFilesSelected: (files: FileList | null) => void;
}) {
  const filteredReports = reports.filter((report) =>
    [report.document, report.category, report.demoReference].some((value) => value.toLowerCase().includes(query)),
  );

  return (
    <PanelCard
      id="diagnostics"
      eyebrow="Lab & diagnostics · demo"
      title="Reports & upload"
      icon={FlaskConical}
      scope={scope}
      meta="Pathology · Radiology"
    >
      {canUpload && (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-teal-300 bg-teal-50/60 px-4 py-5 text-center transition hover:bg-teal-50">
          <FileUp size={19} className="text-teal-800" aria-hidden="true" />
          <span className="mt-2 text-xs font-bold text-teal-900">Select reports to upload</span>
          <span className="mt-1 text-[9px] text-slate-500">PDF, JPG or PNG · local demo only</span>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            multiple
            className="sr-only"
            onChange={(event) => onFilesSelected(event.currentTarget.files)}
            aria-label="Select lab or diagnostic reports"
          />
        </label>
      )}

      {uploadedFiles.length > 0 && (
        <div aria-live="polite" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-[10px] font-bold text-emerald-800">Selected locally · not uploaded</p>
          <ul className="mt-1 space-y-1">
            {uploadedFiles.map((name) => <li key={name} className="break-all text-[9px] text-emerald-900">{name}</li>)}
          </ul>
        </div>
      )}

      {canRead && (
        <div className="mt-3 space-y-2">
          {filteredReports.length ? filteredReports.map((report) => (
            <article key={report.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <FileCheck2 size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-slate-800">{report.document}</span>
                <span className="mt-1 block text-[9px] text-slate-500">{report.category} · {report.issuedAt}</span>
                <span className="font-numeric mt-1 block text-[9px] text-slate-400">{report.demoReference}</span>
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-1 text-[8px] font-bold text-emerald-700">Demo ready</span>
            </article>
          )) : <EmptyFilter query={query} label="diagnostic reports" />}
        </div>
      )}
      <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
        No real patient documents are shown. Uploads and report listings are local placeholders for <code>/api/reports</code>.
      </p>
    </PanelCard>
  );
}

export function TpaVerificationPanel({
  cases,
  scope,
  canVerify,
  onVerify,
}: {
  cases: readonly StaffTpaCase[];
  scope: string;
  canVerify: boolean;
  onVerify: (id: string) => void;
}) {
  return (
    <PanelCard
      id="tpa"
      eyebrow="Cashless services · demo cases"
      title="Cashless / TPA verification"
      icon={ShieldCheck}
      scope={scope}
      meta={`${CASHLESS_PARTNERS.length} directory partners`}
    >
      <div className="space-y-2">
        {cases.map((claim) => {
          const partner = CASHLESS_PARTNERS.find((item) => item.id === claim.partnerId);
          return (
            <article key={claim.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
              <div className="min-w-0">
                <p className="font-numeric text-xs font-bold text-slate-800">{claim.demoReference}</p>
                <p className="mt-1 truncate text-[10px] text-slate-500">{partner?.shortCode ?? "TPA"} · sample claim</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusPill value={claim.status} />
                {canVerify && claim.status === "Pending" && (
                  <button
                    type="button"
                    onClick={() => onVerify(claim.id)}
                    className="min-h-8 rounded-lg border border-teal-200 px-2.5 text-[9px] font-bold text-teal-800 transition hover:bg-teal-50"
                  >
                    Verify
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Empanelled partners</p>
          <span className="font-numeric text-[9px] font-bold text-slate-500">{CASHLESS_PARTNERS.length} listings</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CASHLESS_PARTNERS.map((partner) => (
            <span key={partner.id} className="min-w-0 rounded-lg border border-slate-100 bg-slate-50 px-2 py-2">
              <span className="block truncate text-[9px] font-bold text-slate-700">{partner.shortCode}</span>
              <span className="mt-0.5 block truncate text-[8px] text-slate-500">{partner.category}</span>
            </span>
          ))}
        </div>
      </div>
      <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
        Claims and verifications are mock state; connect to a secured TPA API with server-side authorization.
      </p>
    </PanelCard>
  );
}

export function CapacityPanel({ scope }: { scope: string }) {
  return (
    <PanelCard
      id="capacity"
      eyebrow="Inpatient capacity · demo snapshot"
      title="150-bed & critical care capacity"
      icon={BedDouble}
      scope={scope}
      meta="Illustrative occupancy"
    >
      <div className="space-y-3">
        {demoBedSnapshot.map((unit) => {
          const percent = Math.round((unit.occupied / unit.capacity) * 100);
          return (
            <div key={unit.label}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">{unit.label}</span>
                <span className="font-numeric text-xs font-bold text-slate-800">{unit.occupied}<span className="font-normal text-slate-400"> / {unit.capacity}</span></span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-teal-600" style={{ width: `${percent}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[9px] leading-relaxed text-slate-400">Occupancy values are sample data and not a live bed board.</p>
    </PanelCard>
  );
}

export function DoctorRosterPanel({ query, scope }: { query: string; scope: string }) {
  const filteredDoctors = DOCTORS.filter((doctor) => {
    const department = departments.find((item) => item.id === doctor.departmentId);
    return [doctor.name, doctor.title, department?.name]
      .filter(Boolean)
      .some((value) => value?.toLowerCase().includes(query));
  });

  return (
    <PanelCard
      id="doctors"
      eyebrow="Clinical team · hospital directory"
      title="Doctor roster"
      icon={Stethoscope}
      scope={scope}
      meta={`${filteredDoctors.length} of ${DOCTORS.length} clinicians`}
    >
      <div className="space-y-2">
        {filteredDoctors.length ? filteredDoctors.map((doctor) => {
          const department = departments.find((item) => item.id === doctor.departmentId);
          return (
            <article key={doctor.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-800">
                <Stethoscope size={15} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold text-slate-800">{doctor.name}</span>
                <span className="mt-1 block truncate text-[9px] text-slate-500">{department?.name ?? doctor.title}</span>
              </span>
            </article>
          );
        }) : <EmptyFilter query={query} label="doctors" />}
      </div>
      <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
        Clinician and department names are reused from the hospital directory; roster status is not shown here.
      </p>
    </PanelCard>
  );
}

function PanelCard({
  id,
  eyebrow,
  title,
  icon: Icon,
  scope,
  meta,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  icon: typeof BedDouble;
  scope: string;
  meta: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="clinical-card min-w-0 scroll-mt-24 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
            <Icon size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-teal-700">{eyebrow}</p>
            <h2 className="font-display mt-1 text-base font-bold text-slate-900">{title}</h2>
          </div>
        </div>
        <span className="max-w-full rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold text-slate-600">
          {meta}
        </span>
      </div>
      {children}
      <p className="font-numeric mt-3 text-[9px] text-slate-400">Permission scope · {scope}</p>
    </section>
  );
}

function StatusPill({ value }: { value: string }) {
  const tone =
    value === "Complete" || value === "Closed" || value === "Verified"
      ? "bg-emerald-50 text-emerald-700"
      : value === "In consultation" || value === "Contacted"
        ? "bg-blue-50 text-blue-700"
        : "bg-amber-50 text-amber-800";
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold ${tone}`}>{value}</span>;
}

function EmptyFilter({ query, label }: { query: string; label: string }) {
  return (
    <p className="rounded-xl bg-slate-50 px-3 py-6 text-center text-xs text-slate-500">
      {query ? `No ${label} match “${query}”.` : `No ${label} available.`}
    </p>
  );
}
