"use client";

import {
  Activity,
  BedDouble,
  Bell,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { hasPermission, type AdminRole, type PermissionCode, type PermissionGrant } from "@/components/portal/admin/permissions";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";
import {
  staffDiagnosticReports,
  staffEnquiries,
  staffOpdQueue,
  staffRoleOptions,
  staffTpaCases,
  type EnquiryStatus,
  type QueueStatus,
  type StaffDiagnosticReport,
  type StaffEnquiry,
  type StaffOpdToken,
  type StaffTpaCase,
} from "./staffDemoData";
import {
  CapacityPanel,
  DoctorRosterPanel,
  DiagnosticsPanel,
  LeadsPanel,
  OpdQueuePanel,
  TpaVerificationPanel,
} from "./StaffPanels";

type StaffSectionId = "overview" | "opd" | "leads" | "diagnostics" | "tpa" | "capacity" | "doctors";

interface StaffNavItem {
  id: StaffSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}

function getGrantScope(permissions: readonly PermissionGrant[], code: PermissionCode): string {
  return permissions.find((grant) => grant.permission === code)?.dataScope ?? "not granted";
}

export default function StaffDashboard() {
  const [roles] = useState<AdminRole[]>(staffRoleOptions);
  const [activeRoleId, setActiveRoleId] = useState("role-system-admin");
  const [activeSection, setActiveSection] = useState<StaffSectionId>("overview");
  const [search, setSearch] = useState("");
  const [queue, setQueue] = useState<StaffOpdToken[]>(staffOpdQueue);
  const [enquiries, setEnquiries] = useState<StaffEnquiry[]>(staffEnquiries);
  const [reports] = useState<StaffDiagnosticReport[]>(staffDiagnosticReports);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  const [tpaCases, setTpaCases] = useState<StaffTpaCase[]>(staffTpaCases);

  const activeRole = roles.find((role) => role.id === activeRoleId) ?? roles[0];
  const permissions = activeRole?.permissions ?? [];
  const query = search.trim().toLowerCase();

  const canReadOpd = hasPermission(permissions, "opd.queue.read");
  const canWriteOpd = hasPermission(permissions, "opd.queue.write");
  const canReadLeads = hasPermission(permissions, "leads.read");
  const canUpdateLeads = hasPermission(permissions, "leads.update_status");
  const canReadReports = hasPermission(permissions, "lab_reports.read_patient");
  const canUploadReports = hasPermission(permissions, "lab_reports.upload");
  const canReadTpa = hasPermission(permissions, "tpa_claims.read");
  const canVerifyTpa = hasPermission(permissions, "tpa_claims.verify");
  const canReadBeds = hasPermission(permissions, "beds.read");
  const canReadDoctors = hasPermission(permissions, "doctors.read");

  const navigation = useMemo<StaffNavItem[]>(() => {
    const items: StaffNavItem[] = [{ id: "overview", label: "Overview", icon: LayoutDashboard }];
    if (canReadOpd) items.push({ id: "opd", label: "OPD Queue", icon: ClipboardList });
    if (canReadLeads) items.push({ id: "leads", label: "Website Leads", icon: Activity });
    if (canReadReports || canUploadReports) items.push({ id: "diagnostics", label: "Lab & Diagnostics", icon: FlaskConical });
    if (canReadTpa) items.push({ id: "tpa", label: "Cashless / TPA", icon: ShieldCheck });
    if (canReadBeds) items.push({ id: "capacity", label: "Bed Capacity", icon: BedDouble });
    if (canReadDoctors) items.push({ id: "doctors", label: "Doctor Roster", icon: Stethoscope });
    return items;
  }, [canReadBeds, canReadDoctors, canReadLeads, canReadOpd, canReadReports, canReadTpa, canUploadReports]);

  useEffect(() => {
    if (!navigation.some((item) => item.id === activeSection)) setActiveSection("overview");
  }, [activeRoleId, activeSection, navigation]);

  const handleQueueStatus = (id: string, status: QueueStatus) => {
    setQueue((current) => current.map((token) => token.id === id ? { ...token, status } : token));
  };
  const handleEnquiryStatus = (id: string, status: EnquiryStatus) => {
    setEnquiries((current) => current.map((enquiry) => enquiry.id === id ? { ...enquiry, status } : enquiry));
  };
  const handleTpaVerify = (id: string) => {
    setTpaCases((current) => current.map((claim) => claim.id === id ? { ...claim, status: "Verified" } : claim));
  };
  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return;
    setUploadedFiles((current) => [...current, ...Array.from(files, (file) => file.name)]);
  };

  const visiblePanelCount = Number(canReadOpd)
    + Number(canReadLeads)
    + Number(canReadReports || canUploadReports)
    + Number(canReadTpa)
    + Number(canReadBeds)
    + Number(canReadDoctors);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <StaffSidebar
        navigation={navigation}
        activeSection={activeSection}
        onNavigate={setActiveSection}
      />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <label className="relative min-w-0 flex-1 sm:max-w-xl">
              <span className="sr-only">Search permitted staff records</span>
              <Activity size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search queue, doctors, reports"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/10 sm:text-sm"
              />
            </label>
            <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 sm:flex">
              <Bell size={17} aria-hidden="true" />
            </span>
            <label className="flex min-w-0 max-w-[10rem] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 sm:max-w-[15rem] sm:gap-2.5 sm:px-3">
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-800 sm:flex">
                <Users size={15} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="hidden text-[9px] font-bold uppercase tracking-wider text-slate-400 sm:block">Local role preview</span>
                <select
                  aria-label="Preview staff role permissions"
                  value={activeRole?.id ?? ""}
                  onChange={(event) => setActiveRoleId(event.target.value)}
                  className="max-w-[7rem] truncate bg-transparent text-[10px] font-bold text-slate-800 outline-none sm:max-w-[12rem] sm:text-xs"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}{role.isSystem ? "" : " · local test"}
                    </option>
                  ))}
                </select>
              </span>
            </label>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <section id="overview" className="scroll-mt-24">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Fatma Hospital · Staff workspace</p>
                <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Welcome, {activeRole?.name ?? "Staff member"}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  One shared workspace · {permissions.length} granted {permissions.length === 1 ? "permission" : "permissions"}
                </p>
              </div>
              <span className="font-numeric rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                Local demo · not authenticated
              </span>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#0d9488] p-5 text-white shadow-sm sm:p-7">
              <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border-[28px] border-white/[0.07]" />
              <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-3xl">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-100">Permission-aware operations</p>
                  <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Your Fatma Hospital workspace
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-teal-50">
                    Features appear only when your selected permission set grants access. All operational records shown are sample data.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold">
                      Preview role · {activeRole?.name ?? "No role"}
                    </span>
                    <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold">
                      {visiblePanelCount} visible workspaces
                    </span>
                  </div>
                </div>
                <div className="max-w-sm rounded-xl border border-white/20 bg-white/10 p-3 text-[10px] leading-relaxed text-teal-50">
                  Role previews use the shared built-in RBAC definitions and local test fixtures. Roles created on
                  <code className="mx-1 font-bold">/admin</code> are not shared yet because that page keeps edits in its own component state.
                </div>
              </div>
            </div>
          </section>

          {permissions.length === 0 ? (
            <NoPermissionsState />
          ) : (
            <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
              {canReadOpd && (
                <div className="min-w-0 xl:col-span-7">
                  <OpdQueuePanel
                    tokens={queue}
                    query={query}
                    scope={getGrantScope(permissions, "opd.queue.read")}
                    canWrite={canWriteOpd}
                    onStatusChange={handleQueueStatus}
                  />
                </div>
              )}
              {canReadLeads && (
                <div className="min-w-0 xl:col-span-5">
                  <LeadsPanel
                    enquiries={enquiries}
                    query={query}
                    scope={getGrantScope(permissions, "leads.read")}
                    canUpdate={canUpdateLeads}
                    onStatusChange={handleEnquiryStatus}
                  />
                </div>
              )}
              {(canReadReports || canUploadReports) && (
                <div className="min-w-0 xl:col-span-6">
                  <DiagnosticsPanel
                    reports={reports}
                    query={query}
                    scope={[
                      canReadReports ? getGrantScope(permissions, "lab_reports.read_patient") : null,
                      canUploadReports ? getGrantScope(permissions, "lab_reports.upload") : null,
                    ].filter(Boolean).join(" · ")}
                    canRead={canReadReports}
                    canUpload={canUploadReports}
                    uploadedFiles={uploadedFiles}
                    onFilesSelected={handleFilesSelected}
                  />
                </div>
              )}
              {canReadTpa && (
                <div className="min-w-0 xl:col-span-6">
                  <TpaVerificationPanel
                    cases={tpaCases}
                    scope={getGrantScope(permissions, "tpa_claims.read")}
                    canVerify={canVerifyTpa}
                    onVerify={handleTpaVerify}
                  />
                </div>
              )}
              {canReadBeds && (
                <div className="min-w-0 xl:col-span-6">
                  <CapacityPanel scope={getGrantScope(permissions, "beds.read")} />
                </div>
              )}
              {canReadDoctors && (
                <div className="min-w-0 xl:col-span-6">
                  <DoctorRosterPanel query={query} scope={getGrantScope(permissions, "doctors.read")} />
                </div>
              )}
            </div>
          )}

          <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <strong>Demo workspace only.</strong> Queue changes, lead statuses, selected uploads, and TPA verification are held
            in browser memory. Connect them to <code>/api/appointments</code>, <code>/api/enquiries</code>, and{" "}
            <code>/api/reports</code> with server-side RBAC enforcement before using real records.
          </p>
        </main>
      </div>
    </div>
  );
}

function StaffSidebar({
  navigation,
  activeSection,
  onNavigate,
}: {
  navigation: readonly StaffNavItem[];
  activeSection: StaffSectionId;
  onNavigate: (section: StaffSectionId) => void;
}) {
  return (
    <aside className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-[#0b0e11] text-white md:sticky md:top-0 md:flex md:h-screen md:w-[250px] md:shrink-0 md:flex-col md:border-0">
      <div className="hidden px-5 pb-5 pt-6 md:block">
        <div className="flex items-center gap-3">
          <Image
            src="/images/fatma_hospital_logo.webp"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-lg bg-white object-contain p-1"
          />
          <span>
            <span className="block font-display text-sm font-extrabold leading-tight">{HOSPITAL_CONFIG.name}</span>
            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Shared staff workspace
            </span>
          </span>
        </div>
        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
          <span className="text-[11px] font-bold uppercase tracking-[0.17em] text-slate-400">Navigation</span>
          <span className="rounded-full bg-teal-500/15 px-2.5 py-1 text-[10px] font-extrabold tracking-[0.12em] text-teal-300">
            STAFF
          </span>
        </div>
      </div>

      <nav
        aria-label="Staff workspace"
        className="grid gap-1 p-2 md:flex md:flex-col md:px-3 md:py-0"
        style={{ gridTemplateColumns: `repeat(${navigation.length}, minmax(0, 1fr))` }}
      >
        {navigation.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={activeSection === id ? "page" : undefined}
            onClick={() => onNavigate(id)}
            className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[8px] font-semibold leading-tight transition-colors focus-visible:outline-white sm:text-[9px] md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm ${
              activeSection === id
                ? "bg-white text-slate-950"
                : "text-slate-400 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon size={17} className="shrink-0" aria-hidden="true" />
            <span className="max-w-full break-words text-center md:text-left">{label}</span>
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
    </aside>
  );
}

function NoPermissionsState() {
  return (
    <section className="clinical-card mt-5 border-slate-200 p-6 text-center sm:p-10">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
        <ShieldCheck size={23} aria-hidden="true" />
      </span>
      <h2 className="font-display mt-4 text-lg font-bold text-slate-900">No permissions assigned yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
        This role has no workspace capabilities. Request access from your Hospital Admin.
      </p>
      <Link href="/admin" className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-teal-700 px-4 text-xs font-bold text-white transition hover:bg-teal-800">
        Request access from Hospital Admin on /admin
      </Link>
    </section>
  );
}
