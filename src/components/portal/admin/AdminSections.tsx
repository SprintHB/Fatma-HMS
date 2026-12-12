"use client";

import {
  Activity,
  BedDouble,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  LockKeyhole,
  Plus,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  demoBedSnapshot,
  formatAdminDate,
  hospitalCashlessPartners,
  hospitalConfig,
  hospitalDepartments,
  hospitalDoctors,
  type AuditEntry,
  type DemoStaffMember,
  type DoctorRosterEntry,
  type LeadStatus,
  type LeadType,
  type WebsiteLead,
} from "./adminDashboardData";
import {
  DATA_SCOPES,
  PERMISSION_DEFINITIONS,
  hasPermission,
  type AdminRole,
  type DataScope,
  type PermissionCode,
  type PermissionGrant,
} from "./permissions";

type ViewName = "doctors" | "roles" | "leads" | "audit";

export function DashboardOverview({
  permissions,
  activeRoleName,
  onNavigate,
}: {
  permissions: readonly PermissionGrant[];
  activeRoleName: string;
  onNavigate: (view: ViewName) => void;
}) {
  const totalOccupied = demoBedSnapshot.reduce((sum, unit) => sum + unit.occupied, 0);
  const totalCapacity = demoBedSnapshot.reduce((sum, unit) => sum + unit.capacity, 0);
  const occupancyPercent = Math.round((totalOccupied / totalCapacity) * 100);
  const metrics = [
    { label: "Bed occupancy", value: occupancyPercent, detail: `${totalOccupied} / ${totalCapacity} beds`, code: "beds.read" as const, tone: "teal" as const },
    { label: "OPD tokens handled", value: 70, detail: "42 of 60 · demo today", code: "opd.queue.read" as const, tone: "blue" as const },
    { label: "Open website leads", value: 40, detail: "8 pending · demo state", code: "leads.read" as const, tone: "amber" as const },
    { label: "Cashless / TPA cases", value: 56, detail: "14 in process · demo", code: "tpa_claims.read" as const, tone: "violet" as const },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#0d9488] p-5 text-white shadow-sm sm:p-7 lg:col-span-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border-[28px] border-white/[0.07]" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.17em] text-teal-100">Fatma Hospital · Administration</p>
            <h2 className="font-display mt-3 max-w-xl text-2xl font-extrabold tracking-tight sm:text-3xl">
              Good day, Hospital Administration
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-teal-50">
              {hospitalConfig.facilityCapacity}. Review operations, care teams, and access settings in this role-aware
              workspace.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold">
                Active preview · {activeRoleName}
              </span>
              <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold">
                150-bed facility · demo snapshot
              </span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate("doctors")}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-50"
              >
                <Stethoscope size={15} aria-hidden="true" />
                Manage doctors &amp; OPD
              </button>
              <button
                type="button"
                onClick={() => onNavigate("roles")}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/35 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <Users size={15} aria-hidden="true" />
                Roles &amp; staff
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-[#123b3b] p-5 text-white shadow-sm sm:p-6 lg:col-span-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-200">Capacity preview · demo</p>
              <h2 className="font-display mt-1 text-lg font-bold">150-bed &amp; critical care snapshot</h2>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-teal-100">
              <BedDouble size={18} aria-hidden="true" />
            </span>
          </div>
          {hasPermission(permissions, "beds.read") ? (
            <div className="mt-4 divide-y divide-white/10">
              {demoBedSnapshot.map((unit) => (
                <div key={unit.label} className="py-2.5 first:pt-1 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-teal-50">{unit.label}</span>
                    <span className="font-numeric font-bold">{unit.occupied}<span className="font-normal text-teal-100/70"> / {unit.capacity}</span></span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-teal-300" style={{ width: `${(unit.occupied / unit.capacity) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-white/15 bg-white/[0.06] p-3 text-xs leading-relaxed text-teal-50">
              Bed occupancy is restricted for this preview role. Requires <code>beds.read</code>.
            </p>
          )}
          <p className="mt-4 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-teal-100/70">
            Illustrative counts only; not a live bed board.
          </p>
        </section>
      </div>

      <section aria-label="Hospital operation indicators" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <DonutMetric
            key={metric.label}
            label={metric.label}
            value={metric.value}
            detail={metric.detail}
            tone={metric.tone}
            permitted={hasPermission(permissions, metric.code)}
            requiredPermission={metric.code}
          />
        ))}
      </section>

      <section className="clinical-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Quick navigation</p>
            <h2 className="font-display mt-1 text-base font-bold">Operational workspaces</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            {permissions.length} permissions in preview role
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { title: "Doctor roster & OPD", detail: `${hospitalDoctors.length} clinicians · directory data`, icon: Stethoscope, view: "doctors" as const },
            { title: "Roles & staff", detail: "Dynamic permissions · local demo", icon: Users, view: "roles" as const },
            { title: "Website leads & TPA", detail: `${hospitalCashlessPartners.length} cashless partners`, icon: ClipboardCheck, view: "leads" as const },
            { title: "Audit & NABH", detail: "Compliance activity · demo logs", icon: FileCheck2, view: "audit" as const },
          ].map(({ title, detail, icon: Icon, view }) => (
            <button
              key={view}
              type="button"
              onClick={() => onNavigate(view)}
              className="flex min-h-[76px] items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-teal-300 hover:bg-teal-50/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <Icon size={18} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-slate-900">{title}</span>
                <span className="mt-1 block text-[10px] text-slate-500">{detail}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function DonutMetric({
  label,
  value,
  detail,
  tone,
  permitted,
  requiredPermission,
}: {
  label: string;
  value: number;
  detail: string;
  tone: "teal" | "blue" | "amber" | "violet";
  permitted: boolean;
  requiredPermission: PermissionCode;
}) {
  const palette = {
    teal: { stroke: "#0f766e", bg: "#ccfbf1", tint: "bg-teal-50 text-teal-800" },
    blue: { stroke: "#2563eb", bg: "#dbeafe", tint: "bg-blue-50 text-blue-800" },
    amber: { stroke: "#d97706", bg: "#fef3c7", tint: "bg-amber-50 text-amber-800" },
    violet: { stroke: "#7c3aed", bg: "#ede9fe", tint: "bg-violet-50 text-violet-800" },
  }[tone];
  const circumference = 2 * Math.PI * 25;

  return (
    <article className="clinical-card flex min-w-0 items-center gap-3 p-3 sm:gap-4 sm:p-4">
      <div className="relative h-14 w-14 shrink-0 sm:h-16 sm:w-16">
        <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" role="img" aria-label={`${label} ${permitted ? `${value}%` : "restricted"}`}>
          <circle cx="32" cy="32" r="25" fill="none" stroke={palette.bg} strokeWidth="5" />
          {permitted && (
            <circle
              cx="32"
              cy="32"
              r="25"
              fill="none"
              stroke={palette.stroke}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - value / 100)}
            />
          )}
        </svg>
        <span className="font-numeric absolute inset-0 flex items-center justify-center text-xs font-extrabold text-slate-800">
          {permitted ? `${value}%` : <LockKeyhole size={14} aria-hidden="true" />}
        </span>
      </div>
      <div className="min-w-0">
        <h2 className="text-xs font-bold leading-snug text-slate-800 sm:text-sm">{label}</h2>
        <p className="mt-1 truncate text-[10px] text-slate-500 sm:text-xs">
          {permitted ? detail : `Requires ${requiredPermission}`}
        </p>
      </div>
    </article>
  );
}

export function AdminDoctorsSection({
  roster,
  query,
  canManage,
  onUpdate,
  onAudit,
}: {
  roster: DoctorRosterEntry[];
  query: string;
  canManage: boolean;
  onUpdate: (doctorId: string, updates: Partial<DoctorRosterEntry>) => void;
  onAudit: (action: string, target: string, category: AuditEntry["category"]) => void;
}) {
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const entries = roster.filter((doctor) => departmentFilter === "all" || doctor.departmentId === departmentFilter);

  return (
    <section className="space-y-4">
      <div className="clinical-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Clinical directory</p>
          <h2 className="font-display mt-1 text-lg font-bold">Doctor roster &amp; OPD manager</h2>
          <p className="mt-1 text-xs text-slate-500">{hospitalDoctors.length} clinicians from the hospital directory. Duty and fee fields are local demo values.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          Department
          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
            className="h-10 min-w-0 max-w-[220px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-teal-600"
          >
            <option value="all">All departments</option>
            {hospitalDepartments.map((department) => (
              <option key={department.id} value={department.id}>{department.name}</option>
            ))}
          </select>
        </label>
      </div>

      {!canManage && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Read-only roster preview. Editing requires <code className="font-bold">doctors.manage</code>.
        </p>
      )}
      <div className="grid grid-cols-1 gap-3">
        {entries.length === 0 ? (
          <div className="clinical-card px-4 py-8 text-center text-sm text-slate-500">
            No clinicians match {query ? `“${query}”` : "this department"}.
          </div>
        ) : (
          entries.map((doctor) => {
            const department = hospitalDepartments.find((item) => item.id === doctor.departmentId);
            return (
              <article key={doctor.id} className="clinical-card p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                      <Stethoscope size={18} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900">{doctor.name}</h3>
                      <p className="mt-1 text-xs text-slate-600">{department?.name ?? doctor.title}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{doctor.title}</p>
                    </div>
                  </div>
                  <span className="font-numeric w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                    {doctor.id}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
                  <label className="min-w-0 text-[10px] font-semibold text-slate-500">
                    Duty status
                    <select
                      disabled={!canManage}
                      value={doctor.dutyStatus}
                      onChange={(event) => {
                        const dutyStatus = event.target.value as DoctorRosterEntry["dutyStatus"];
                        onUpdate(doctor.id, { dutyStatus });
                        onAudit("Updated doctor duty status", `${doctor.name} · ${dutyStatus}`, "Operations");
                      }}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      <option>On Duty</option>
                      <option>OPD Active</option>
                      <option>On Leave</option>
                    </select>
                  </label>
                  <label className="min-w-0 text-[10px] font-semibold text-slate-500">
                    OPD start
                    <input
                      aria-label={`${doctor.name} OPD start time`}
                      disabled={!canManage}
                      type="time"
                      value={doctor.opdStart}
                      onChange={(event) => onUpdate(doctor.id, { opdStart: event.target.value })}
                      onBlur={() => onAudit("Updated demo OPD start time", doctor.name, "Operations")}
                      className="mt-1.5 h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800 disabled:bg-slate-100"
                    />
                  </label>
                  <label className="min-w-0 text-[10px] font-semibold text-slate-500">
                    OPD end
                    <input
                      aria-label={`${doctor.name} OPD end time`}
                      disabled={!canManage}
                      type="time"
                      value={doctor.opdEnd}
                      onChange={(event) => onUpdate(doctor.id, { opdEnd: event.target.value })}
                      onBlur={() => onAudit("Updated demo OPD end time", doctor.name, "Operations")}
                      className="mt-1.5 h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800 disabled:bg-slate-100"
                    />
                  </label>
                  <label className="min-w-0 text-[10px] font-semibold text-slate-500">
                    Fee · ₹
                    <input
                      aria-label={`${doctor.name} consultation fee`}
                      disabled={!canManage}
                      type="number"
                      min="0"
                      step="50"
                      value={doctor.consultationFee}
                      onChange={(event) => onUpdate(doctor.id, { consultationFee: Number(event.target.value) })}
                      onBlur={() => onAudit("Updated demo consultation fee", doctor.name, "Operations")}
                      className="font-numeric mt-1.5 h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800 disabled:bg-slate-100"
                    />
                  </label>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

export function AdminRolesSection({
  roles,
  staff,
  canManageRoles,
  canCreateRole,
  canAssignRole,
  onCreateRole,
  onSaveRole,
  onAssignRole,
}: {
  roles: readonly AdminRole[];
  staff: readonly DemoStaffMember[];
  canManageRoles: boolean;
  canCreateRole: boolean;
  canAssignRole: boolean;
  onCreateRole: (role: AdminRole) => AdminRole;
  onSaveRole: (roleId: string, permissions: PermissionGrant[]) => void;
  onAssignRole: (staffId: string, roleId: string) => void;
}) {
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id ?? "");
  const [editingPermissions, setEditingPermissions] = useState<PermissionGrant[]>(roles[0]?.permissions ?? []);
  const [createName, setCreateName] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [cloneRoleId, setCloneRoleId] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState(staff[0]?.id ?? "");
  const [savedMessage, setSavedMessage] = useState("");

  const selectedRole = roles.find((role) => role.id === selectedRoleId);
  const focusedStaff = staff.find((member) => member.id === selectedStaffId);
  const focusedRole = roles.find((role) => role.id === focusedStaff?.roleId);
  const modules = useMemo(
    () => [...new Set(PERMISSION_DEFINITIONS.map((definition) => definition.module))],
    [],
  );

  useEffect(() => {
    const role = roles.find((item) => item.id === selectedRoleId);
    if (role) setEditingPermissions(role.permissions.map((grant) => ({ ...grant })));
  }, [selectedRoleId, roles]);

  const setPermissionScope = (code: PermissionCode, dataScope: DataScope) => {
    setEditingPermissions((current) => current.map((grant) => grant.permission === code ? { ...grant, dataScope } : grant));
  };
  const togglePermission = (code: PermissionCode, enabled: boolean) => {
    setEditingPermissions((current) => enabled
      ? current.some((grant) => grant.permission === code)
        ? current
        : [...current, { permission: code, dataScope: "assigned" }]
      : current.filter((grant) => grant.permission !== code));
  };
  const toggleModule = (module: string, enabled: boolean) => {
    const codes = PERMISSION_DEFINITIONS.filter((definition) => definition.module === module).map(({ code }) => code);
    setEditingPermissions((current) => enabled
      ? [
          ...current.filter((grant) => !codes.includes(grant.permission)),
          ...codes.map((permission) => ({ permission, dataScope: "assigned" as const })),
        ]
      : current.filter((grant) => !codes.includes(grant.permission)));
  };

  const createRole = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = createName.trim();
    if (!name || !canCreateRole) return;
    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    let slug = baseSlug || "custom-role";
    let suffix = 2;
    while (roles.some((role) => role.slug === slug)) {
      slug = `${baseSlug || "custom-role"}-${suffix}`;
      suffix += 1;
    }
    const clone = roles.find((role) => role.id === cloneRoleId);
    const newRole: AdminRole = {
      id: `role-custom-${Date.now()}`,
      slug,
      name,
      description: createDescription.trim(),
      isSystem: false,
      permissions: clone?.permissions.map((grant) => ({ ...grant })) ?? [],
    };
    const created = onCreateRole(newRole);
    setSelectedRoleId(created.id);
    setEditingPermissions(created.permissions);
    setCreateName("");
    setCreateDescription("");
    setCloneRoleId("");
    setSavedMessage(`Created ${created.name} locally.`);
  };

  const saveRole = () => {
    if (!selectedRole) return;
    onSaveRole(selectedRole.id, editingPermissions);
    setSavedMessage(`Saved ${selectedRole.name} permissions locally.`);
  };

  return (
    <div className="space-y-5">
      <div className="clinical-card p-4 sm:p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Permission-driven access</p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Dynamic role &amp; permission builder</h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-500">
              Define capability-based access with explicit data scope. Changes here are local demo state; enforce every
              permission again in the backend before connecting real records.
            </p>
          </div>
          <span className="rounded-full bg-teal-50 px-3 py-1.5 text-[10px] font-bold text-teal-800">
            {roles.length} roles · {PERMISSION_DEFINITIONS.length} capabilities
          </span>
        </div>
      </div>

      {canManageRoles ? (
      <div className="space-y-5">
      {!canCreateRole && <AccessRestricted title="Create custom role" permission="roles.create" compact />}
      <section className="clinical-card p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
            <Plus size={16} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold">Create custom role</h3>
            <p className="text-[10px] text-slate-500">Name, optional description, and optional permission clone.</p>
          </div>
        </div>
        <form onSubmit={createRole} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-[10px] font-semibold text-slate-600">
            Role name
            <input
              required
              disabled={!canCreateRole}
              value={createName}
              onChange={(event) => setCreateName(event.target.value)}
              placeholder="e.g. Ward Supervisor"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 outline-none focus:border-teal-600 disabled:bg-slate-100"
            />
            <span className="mt-1 block font-mono text-[9px] text-slate-400">
              slug: {createName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "generated-from-name"}
            </span>
          </label>
          <label className="text-[10px] font-semibold text-slate-600">
            Description <span className="font-normal text-slate-400">(optional)</span>
            <input
              disabled={!canCreateRole}
              value={createDescription}
              onChange={(event) => setCreateDescription(event.target.value)}
              placeholder="Describe this role’s access"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 outline-none focus:border-teal-600 disabled:bg-slate-100"
            />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">
            Clone permissions from
            <select
              disabled={!canCreateRole}
              value={cloneRoleId}
              onChange={(event) => setCloneRoleId(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 disabled:bg-slate-100"
            >
              <option value="">Start with no permissions</option>
              {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select>
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={!canCreateRole || !createName.trim()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Plus size={14} aria-hidden="true" />
              Create role
            </button>
          </div>
        </form>
      </section>

      <section className="clinical-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <label className="max-w-md flex-1 text-[10px] font-semibold text-slate-600">
            Choose a role to edit permissions
            <span className="relative mt-1.5 block">
              <select
                value={selectedRoleId}
                onChange={(event) => setSelectedRoleId(event.target.value)}
                className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-9 text-sm font-bold text-slate-800 outline-none focus:border-teal-600"
              >
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}{role.isSystem ? " · system" : " · custom"}</option>)}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {selectedRole?.isSystem && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">System role</span>
            )}
            <button
              type="button"
              onClick={saveRole}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-bold text-white transition hover:bg-teal-800"
            >
              <Check size={15} aria-hidden="true" />
              Save permissions locally
            </button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {modules.map((module) => {
            const definitions = PERMISSION_DEFINITIONS.filter((definition) => definition.module === module);
            const selectedCount = definitions.filter((definition) =>
              editingPermissions.some((grant) => grant.permission === definition.code),
            ).length;
            const allSelected = selectedCount === definitions.length;
            return (
              <section key={module} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{module}</h3>
                    <p className="mt-0.5 text-[9px] text-slate-400">{selectedCount}/{definitions.length} capabilities selected</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => toggleModule(module, true)} className="rounded-md border border-slate-200 px-2 py-1 text-[9px] font-bold text-slate-600 hover:bg-slate-50">Select all</button>
                    <button type="button" onClick={() => toggleModule(module, false)} className="rounded-md border border-slate-200 px-2 py-1 text-[9px] font-bold text-slate-600 hover:bg-slate-50">Clear</button>
                  </div>
                </div>
                <ul className="mt-2 space-y-2.5">
                  {definitions.map((definition) => {
                    const grant = editingPermissions.find((item) => item.permission === definition.code);
                    return (
                      <li key={definition.code} className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex min-w-0 items-center gap-2 text-[10px] text-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(grant)}
                            onChange={(event) => togglePermission(definition.code, event.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                          />
                          <span className="min-w-0">
                            <span className="block font-semibold">{definition.label}</span>
                            <code className="mt-0.5 block break-all text-[9px] text-slate-400">{definition.code}</code>
                          </span>
                        </label>
                        {grant && (
                          <select
                            aria-label={`${definition.code} data scope`}
                            value={grant.dataScope}
                            onChange={(event) => setPermissionScope(definition.code, event.target.value as DataScope)}
                            className="h-8 rounded-md border border-slate-200 bg-white px-2 text-[10px] font-semibold text-slate-700"
                          >
                            {DATA_SCOPES.map((scope) => <option key={scope} value={scope}>{scope}</option>)}
                          </select>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {allSelected && <span className="sr-only">{module} module fully selected</span>}
              </section>
            );
          })}
        </div>
        {savedMessage && (
          <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            {savedMessage}
          </p>
        )}
      </section>
      </div>
      ) : (
        <AccessRestricted title="Role permission editor" permission="roles.assign_permissions" />
      )}

      <section className="clinical-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Staff access</p>
            <h2 className="font-display mt-1 text-base font-bold">Assign role &amp; preview effective permissions</h2>
          </div>
          {!canAssignRole && (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
              Assignment requires users.assign_role
            </span>
          )}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
          <div className="space-y-2 xl:col-span-3">
            {staff.map((member) => (
              <div key={member.id} className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${selectedStaffId === member.id ? "border-teal-300 bg-teal-50/40" : "border-slate-200"}`}>
                <button type="button" onClick={() => setSelectedStaffId(member.id)} className="min-w-0 text-left">
                  <span className="block text-xs font-bold text-slate-800">{member.name}</span>
                  <span className="mt-1 block text-[10px] text-slate-500">{member.department}</span>
                </button>
                <label className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                  Role
                  <select
                    aria-label={`Assign role to ${member.name}`}
                    disabled={!canAssignRole}
                    value={member.roleId}
                    onChange={(event) => {
                      setSelectedStaffId(member.id);
                      onAssignRole(member.id, event.target.value);
                    }}
                    className="h-9 max-w-[180px] rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-700 disabled:bg-slate-100"
                  >
                    {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                  </select>
                </label>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 xl:col-span-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">Effective access preview</p>
            <h3 className="mt-1 text-sm font-bold text-slate-900">{focusedStaff?.name ?? "Select staff"}</h3>
            <p className="mt-1 text-xs text-slate-500">{focusedRole?.name ?? "No role"} · {focusedRole?.permissions.length ?? 0} capabilities</p>
            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {focusedRole?.permissions.length ? focusedRole.permissions.map((grant) => (
                <div key={grant.permission} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                  <code className="break-all text-[9px] font-semibold text-slate-700">{grant.permission}</code>
                  <span className="shrink-0 rounded-full bg-teal-50 px-2 py-1 text-[9px] font-bold text-teal-800">{grant.dataScope}</span>
                </div>
              )) : <p className="text-xs text-slate-500">No permissions assigned to this role.</p>}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function AdminLeadsTpaSection({
  leads,
  query,
  canReadLeads,
  canUpdateLead,
  canReadTpa,
  canVerifyTpa,
  onLeadStatus,
  onAudit,
}: {
  leads: WebsiteLead[];
  query: string;
  canReadLeads: boolean;
  canUpdateLead: boolean;
  canReadTpa: boolean;
  canVerifyTpa: boolean;
  onLeadStatus: (leadId: string, status: LeadStatus) => void;
  onAudit: (action: string, target: string, category: AuditEntry["category"]) => void;
}) {
  const [leadTypeFilter, setLeadTypeFilter] = useState<"all" | LeadType>("all");
  const [claimState, setClaimState] = useState<Record<string, "Pending" | "Verified">>({
    "claim-demo-01": "Pending",
    "claim-demo-02": "Verified",
    "claim-demo-03": "Pending",
  });
  const filtered = leads.filter((lead) => leadTypeFilter === "all" || lead.type === leadTypeFilter);
  const cases = [
    { id: "claim-demo-01", uhid: "DEMO-TPA-241", partner: "PM-JAY", state: claimState["claim-demo-01"] },
    { id: "claim-demo-02", uhid: "DEMO-TPA-242", partner: "Medi Assist", state: claimState["claim-demo-02"] },
    { id: "claim-demo-03", uhid: "DEMO-TPA-243", partner: "FHPL", state: claimState["claim-demo-03"] },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
      <section className="clinical-card min-w-0 p-4 sm:p-5 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Website enquiries · demo</p>
            <h2 className="font-display mt-1 text-base font-bold">Leads queue</h2>
          </div>
          <label className="flex items-center gap-2 text-[10px] font-semibold text-slate-600">
            Type
            <select
              value={leadTypeFilter}
              onChange={(event) => setLeadTypeFilter(event.target.value as "all" | LeadType)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-[10px]"
            >
              <option value="all">All enquiries</option>
              <option>Callback</option>
              <option>Admission Enquiry</option>
              <option>Contact Form</option>
            </select>
          </label>
        </div>
        {canReadLeads ? (
          <div className="mt-4 space-y-2.5">
            {filtered.length ? filtered.map((lead) => (
              <article key={lead.id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{lead.name}</h3>
                      <LeadTypeBadge type={lead.type} />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{lead.summary}</p>
                    <p className="font-numeric mt-2 text-[9px] text-slate-400">{formatAdminDate(lead.submittedAt)} · mock visitor</p>
                  </div>
                  <label className="shrink-0 text-[9px] font-semibold text-slate-500">
                    Status
                    <select
                      disabled={!canUpdateLead}
                      value={lead.status}
                      onChange={(event) => onLeadStatus(lead.id, event.target.value as LeadStatus)}
                      className="mt-1 block h-9 rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-700 disabled:bg-slate-100"
                    >
                      <option>New</option>
                      <option>Contacted</option>
                      <option>Closed</option>
                    </select>
                  </label>
                </div>
              </article>
            )) : (
              <p className="rounded-xl bg-slate-50 px-3 py-8 text-center text-xs text-slate-500">
                No leads match {query ? `“${query}”` : "this filter"}.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4"><AccessRestricted title="Website leads" permission="leads.read" compact /></div>
        )}
        {canReadLeads && !canUpdateLead && (
          <p className="mt-3 text-[10px] text-slate-500">Status changes are disabled; requires <code>leads.update_status</code>.</p>
        )}
      </section>

      <div className="space-y-5 xl:col-span-5">
        <section className="clinical-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Cashless processing · demo</p>
              <h2 className="font-display mt-1 text-base font-bold">TPA case queue</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">Sample cases</span>
          </div>
          {canReadTpa ? (
            <div className="mt-4 space-y-2">
              {cases.map((claim) => (
                <div key={claim.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                  <div>
                    <p className="font-numeric text-xs font-bold text-slate-800">{claim.uhid}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{claim.partner} · demo claim</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${claim.state === "Verified" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {claim.state}
                    </span>
                    {canVerifyTpa && claim.state === "Pending" && (
                      <button
                        type="button"
                        onClick={() => {
                          setClaimState((current) => ({ ...current, [claim.id]: "Verified" }));
                          onAudit("Verified demo TPA claim", claim.uhid, "Operations");
                        }}
                        className="min-h-8 rounded-lg border border-teal-200 px-2 text-[9px] font-bold text-teal-800 hover:bg-teal-50"
                      >
                        Verify
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4"><AccessRestricted title="TPA claims" permission="tpa_claims.read" compact /></div>
          )}
          {canReadTpa && !canVerifyTpa && (
            <p className="mt-3 text-[10px] text-slate-500">Verification requires <code>tpa_claims.verify</code>.</p>
          )}
        </section>

        <section className="clinical-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Hospital directory</p>
              <h2 className="font-display mt-1 text-base font-bold">Cashless &amp; TPA partners</h2>
            </div>
            <span className="font-numeric rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">
              {hospitalCashlessPartners.length} partners
            </span>
          </div>
          {canReadTpa ? (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {hospitalCashlessPartners
                .filter((partner) => [partner.name, partner.shortCode, partner.category].some((value) => value.toLowerCase().includes(query)))
                .map((partner) => (
                <article key={partner.id} className="min-w-0 rounded-xl border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
                      <ShieldCheck size={15} aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[8px] font-bold text-slate-600">{partner.shortCode}</span>
                  </div>
                  <h3 className="mt-2 break-words text-[10px] font-bold leading-snug text-slate-800">{partner.name}</h3>
                  <p className="mt-1 text-[9px] text-slate-500">{partner.category}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-[10px] text-slate-500">Partner listing requires <code>tpa_claims.read</code>.</p>
          )}
          <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
            Partner details reuse the public hospital directory. Case records above are placeholders only.
          </p>
        </section>
      </div>
    </div>
  );
}

function LeadTypeBadge({ type }: { type: LeadType }) {
  const style = type === "Callback" ? "bg-blue-50 text-blue-700" : type === "Admission Enquiry" ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-700";
  return <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${style}`}>{type}</span>;
}

export function AdminAuditSection({ entries, query }: { entries: readonly AuditEntry[]; query: string }) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
      <section className="clinical-card min-w-0 p-4 sm:p-5 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Compliance trail · demo state</p>
            <h2 className="font-display mt-1 text-base font-bold">Timestamped audit log</h2>
          </div>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">Not persisted</span>
        </div>
        <ol className="mt-4 space-y-2.5">
          {entries.length === 0 && (
            <li className="rounded-xl bg-slate-50 px-3 py-6 text-center text-xs text-slate-500">
              No audit entries match {query ? `“${query}”` : "this view"}.
            </li>
          )}
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-start sm:justify-between sm:p-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${entry.category === "RBAC" ? "bg-violet-50 text-violet-700" : entry.category === "NABH" ? "bg-teal-50 text-teal-800" : "bg-blue-50 text-blue-700"}`}>
                  {entry.category === "RBAC" ? <ShieldCheck size={15} /> : entry.category === "NABH" ? <ClipboardCheck size={15} /> : <Activity size={15} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">{entry.action}</span>
                  <span className="mt-1 block break-words text-[10px] text-slate-500">{entry.target} · {entry.actor}</span>
                </span>
              </div>
              <span className="font-numeric shrink-0 text-[9px] text-slate-500">{formatAdminDate(entry.timestamp)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="clinical-card p-4 sm:p-5 xl:col-span-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
            <FileCheck2 size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">NABH readiness</p>
            <h2 className="font-display text-base font-bold">Compliance checkpoints</h2>
          </div>
        </div>
        <div className="mt-4 space-y-2.5">
          {[
            { title: "Access review", detail: "Role and scope review recorded in demo log.", status: "Demo checklist" },
            { title: "Emergency escalation", detail: `${hospitalConfig.emergencyDisplay} · 24/7 Trauma & Emergency`, status: "Hospital directory" },
            { title: "Cashless workflows", detail: `${hospitalCashlessPartners.length} published partner entries reused.`, status: "Directory data" },
            { title: "Operational metrics", detail: "Bed and OPD values are illustrative placeholders.", status: "Mock data" },
          ].map((item) => (
            <article key={item.title} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <Check size={13} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-800">{item.title}</h3>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{item.detail}</p>
                <span className="mt-1.5 inline-flex rounded-full bg-slate-100 px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-slate-500">{item.status}</span>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
          This is a UI checklist, not evidence of accreditation or completed audits.
        </p>
      </section>
    </div>
  );
}

export function AccessRestricted({
  title,
  permission,
  compact = false,
}: {
  title: string;
  permission: string;
  compact?: boolean;
}) {
  return (
    <section className={`rounded-2xl border border-red-200 bg-white ${compact ? "p-4" : "p-6 sm:p-8"}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
          <LockKeyhole size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="font-numeric text-xs font-extrabold uppercase tracking-[0.14em] text-red-700">403 Access Restricted</p>
          <h2 className="font-display mt-1 text-base font-bold text-slate-900">{title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            The active preview role does not have the required capability: <code className="font-bold text-slate-800">{permission}</code>.
          </p>
          {!compact && (
            <p className="mt-2 text-[10px] text-slate-500">
              Change the role preview at the top to inspect access with another permission set.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
