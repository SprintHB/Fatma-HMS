"use client";

import {
  Activity,
  Bell,
  ClipboardList,
  FileCheck2,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import { hasPermission, initialRoles, type AdminRole, type PermissionGrant, type PermissionCode } from "./permissions";
import {
  getRoleName,
  hospitalConfig,
  initialAuditEntries,
  initialDemoStaff,
  initialDoctorRoster,
  initialWebsiteLeads,
  makeAuditEntry,
  type AuditEntry,
  type DemoStaffMember,
  type DoctorRosterEntry,
  type WebsiteLead,
} from "./adminDashboardData";
import {
  AccessRestricted,
  AdminAuditSection,
  AdminDoctorsSection,
  AdminLeadsTpaSection,
  AdminRolesSection,
  DashboardOverview,
} from "./AdminSections";

type AdminView = "overview" | "doctors" | "roles" | "leads" | "audit";

const navigation: { id: AdminView; label: string; icon: typeof LayoutDashboard; permission?: PermissionCode }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "doctors", label: "Doctors & OPD", icon: Stethoscope, permission: "doctors.read" },
  { id: "roles", label: "Roles & Staff", icon: Users, permission: "roles.assign_permissions" },
  { id: "leads", label: "Leads & TPA", icon: ClipboardList },
  { id: "audit", label: "Audit & NABH", icon: FileCheck2, permission: "audit_logs.read" },
];

export default function AdminDashboard() {
  const [roles, setRoles] = useState<AdminRole[]>(initialRoles);
  const [activeRoleId, setActiveRoleId] = useState("role-system-admin");
  const [activeView, setActiveView] = useState<AdminView>("overview");
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [doctorRoster, setDoctorRoster] = useState<DoctorRosterEntry[]>(initialDoctorRoster);
  const [leads, setLeads] = useState<WebsiteLead[]>(initialWebsiteLeads);
  const [staff, setStaff] = useState<DemoStaffMember[]>(initialDemoStaff);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>(initialAuditEntries);

  const activeRole = roles.find((role) => role.id === activeRoleId) ?? roles[0];
  const permissions = activeRole?.permissions ?? [];
  const query = search.trim().toLowerCase();

  const addAuditEntry = (action: string, target: string, category: AuditEntry["category"]) => {
    setAuditEntries((current) => [makeAuditEntry(action, target, category), ...current]);
  };

  const handleCreateRole = (role: AdminRole) => {
    setRoles((current) => [...current, role]);
    addAuditEntry("Created custom role", role.name, "RBAC");
    return role;
  };

  const handleSaveRole = (roleId: string, updatedPermissions: PermissionGrant[]) => {
    const role = roles.find((item) => item.id === roleId);
    setRoles((current) =>
      current.map((item) => (item.id === roleId ? { ...item, permissions: updatedPermissions } : item)),
    );
    if (role) addAuditEntry("Saved role permissions", role.name, "RBAC");
  };

  const handleAssignRole = (staffId: string, roleId: string) => {
    const member = staff.find((person) => person.id === staffId);
    const roleName = getRoleName(roles, roleId);
    setStaff((current) => current.map((person) => (person.id === staffId ? { ...person, roleId } : person)));
    if (member) addAuditEntry("Updated staff role", `${member.name} → ${roleName}`, "RBAC");
  };

  const handleDoctorUpdate = (doctorId: string, updates: Partial<DoctorRosterEntry>) => {
    setDoctorRoster((current) =>
      current.map((entry) => (entry.id === doctorId ? { ...entry, ...updates } : entry)),
    );
  };

  const handleLeadStatus = (leadId: string, status: WebsiteLead["status"]) => {
    const lead = leads.find((item) => item.id === leadId);
    setLeads((current) => current.map((item) => (item.id === leadId ? { ...item, status } : item)));
    if (lead) addAuditEntry("Updated website lead status", `${lead.name} · ${status}`, "Operations");
  };

  const filteredRoster = useMemo(
    () =>
      doctorRoster.filter((doctor) => {
        const department = doctor.title.toLowerCase();
        return [doctor.name, doctor.title, department].some((value) => value.toLowerCase().includes(query));
      }),
    [doctorRoster, query],
  );
  const filteredLeads = useMemo(
    () =>
      leads.filter((lead) =>
        [lead.name, lead.type, lead.status, lead.summary].some((value) => value.toLowerCase().includes(query)),
      ),
    [leads, query],
  );

  const renderActiveView = () => {
    if (activeView === "overview") {
      return (
        <DashboardOverview
          permissions={permissions}
          activeRoleName={activeRole?.name ?? "Unassigned"}
          onNavigate={setActiveView}
        />
      );
    }
    if (activeView === "doctors") {
      if (!hasPermission(permissions, "doctors.read")) {
        return <AccessRestricted title="Doctors & OPD" permission="doctors.read" />;
      }
      return (
        <AdminDoctorsSection
          roster={filteredRoster}
          query={query}
          canManage={hasPermission(permissions, "doctors.manage")}
          onUpdate={handleDoctorUpdate}
          onAudit={addAuditEntry}
        />
      );
    }
    if (activeView === "roles") {
      if (
        !hasPermission(permissions, "roles.assign_permissions") &&
        !hasPermission(permissions, "users.assign_role")
      ) {
        return <AccessRestricted title="Roles & Staff" permission="roles.assign_permissions or users.assign_role" />;
      }
      return (
        <AdminRolesSection
          roles={roles}
          staff={staff}
          canManageRoles={hasPermission(permissions, "roles.assign_permissions")}
          canCreateRole={hasPermission(permissions, "roles.create")}
          canAssignRole={hasPermission(permissions, "users.assign_role")}
          onCreateRole={handleCreateRole}
          onSaveRole={handleSaveRole}
          onAssignRole={handleAssignRole}
        />
      );
    }
    if (activeView === "leads") {
      if (
        !hasPermission(permissions, "leads.read") &&
        !hasPermission(permissions, "tpa_claims.read")
      ) {
        return <AccessRestricted title="Leads & TPA" permission="leads.read or tpa_claims.read" />;
      }
      return (
        <AdminLeadsTpaSection
          leads={filteredLeads}
          query={query}
          canReadLeads={hasPermission(permissions, "leads.read", "assigned")}
          canUpdateLead={hasPermission(permissions, "leads.update_status", "assigned")}
          canReadTpa={hasPermission(permissions, "tpa_claims.read", "assigned")}
          canVerifyTpa={hasPermission(permissions, "tpa_claims.verify", "assigned")}
          onLeadStatus={handleLeadStatus}
          onAudit={addAuditEntry}
        />
      );
    }
    if (!hasPermission(permissions, "audit_logs.read")) {
      return <AccessRestricted title="Audit & NABH" permission="audit_logs.read" />;
    }
    const filteredAuditEntries = auditEntries.filter((entry) =>
      [entry.actor, entry.action, entry.target, entry.category].some((value) => value.toLowerCase().includes(query)),
    );
    return <AdminAuditSection entries={filteredAuditEntries} query={query} />;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <AdminSidebar activeView={activeView} onNavigate={setActiveView} permissions={permissions} />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <AdminHeader
          activeRole={activeRole}
          roles={roles}
          permissions={permissions}
          search={search}
          onSearch={setSearch}
          onRoleChange={setActiveRoleId}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((open) => !open)}
        />
        <main className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Fatma Hospital · Administration</p>
              <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {navigation.find((item) => item.id === activeView)?.label}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Permission-aware operations workspace · <span className="font-semibold">{activeRole?.name ?? "Unassigned"}</span>
              </p>
            </div>
            <span className="font-numeric rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
              Local demo · not connected to hospital records
            </span>
          </div>
          {renderActiveView()}
          <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <strong>Demo workspace only.</strong> Role changes, staff assignments, operational metrics, leads, and audit entries
            are held in browser memory and are not persisted or sent to hospital systems.
          </p>
        </main>
      </div>
    </div>
  );
}

function AdminSidebar({
  activeView,
  onNavigate,
  permissions,
}: {
  activeView: AdminView;
  onNavigate: (view: AdminView) => void;
  permissions: readonly PermissionGrant[];
}) {
  const visibleNavigation = navigation.filter((item) => {
    if (!item.permission || item.id === "roles" || item.id === "audit") return true;
    return hasPermission(permissions, item.permission);
  });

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
            <span className="block font-display text-sm font-extrabold leading-tight">{hospitalConfig.name}</span>
            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Admin workspace
            </span>
          </span>
        </div>
        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
          <span className="text-[11px] font-bold uppercase tracking-[0.17em] text-slate-400">Workspace</span>
          <span className="rounded-full bg-teal-500/15 px-2.5 py-1 text-[10px] font-extrabold tracking-[0.12em] text-teal-300">
            ADMIN
          </span>
        </div>
      </div>
      <nav aria-label="Admin dashboard" className="grid grid-cols-5 gap-1 p-2 md:flex md:flex-col md:px-3 md:py-0">
        {visibleNavigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={activeView === id ? "page" : undefined}
            onClick={() => onNavigate(id)}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[9px] font-semibold transition-colors focus-visible:outline-white sm:text-[10px] md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm ${
              activeView === id
                ? "bg-white text-slate-950"
                : "text-slate-400 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="mt-auto hidden p-3 md:block">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <p className="flex items-center gap-2 text-xs font-bold text-white">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            24/7 Trauma &amp; Emergency
          </p>
          <a className="font-numeric mt-2 block text-sm font-semibold text-teal-200 hover:text-white" href={`tel:${hospitalConfig.emergencyPhone}`}>
            {hospitalConfig.emergencyDisplay}
          </a>
          <div className="my-3 border-t border-white/10" />
          <p className="text-xs font-semibold text-slate-300">{hospitalConfig.bloodCentreName}</p>
          <a className="font-numeric mt-1 block text-sm font-semibold text-teal-200 hover:text-white" href={`tel:${hospitalConfig.bloodCentrePhone}`}>
            {hospitalConfig.bloodCentrePhoneDisplay}
          </a>
          <p className="mt-3 text-[10px] leading-relaxed text-slate-500">{hospitalConfig.address}</p>
        </div>
      </div>
    </aside>
  );
}

function AdminHeader({
  activeRole,
  roles,
  permissions,
  search,
  onSearch,
  onRoleChange,
  notificationsOpen,
  onToggleNotifications,
}: {
  activeRole: AdminRole | undefined;
  roles: readonly AdminRole[];
  permissions: readonly PermissionGrant[];
  search: string;
  onSearch: (value: string) => void;
  onRoleChange: (roleId: string) => void;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <label className="relative min-w-0 flex-1 sm:max-w-md">
          <span className="sr-only">Search doctors, leads, or partners</span>
          <Activity size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search doctors, leads, partners"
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
                <h2 className="font-display text-sm font-bold">Administration alerts</h2>
                <button type="button" onClick={onToggleNotifications} aria-label="Close notifications">
                  <X size={16} />
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                8 open website enquiries are waiting for review. (Demo metric)
              </p>
              <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                Current preview role: {activeRole?.name ?? "Unassigned"} · {permissions.length} capabilities enabled.
              </p>
            </div>
          )}
        </div>
        <label className="flex min-w-0 max-w-[12rem] items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 sm:max-w-none sm:gap-2.5 sm:px-3">
          <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-800 sm:flex">
            <ShieldCheck size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="hidden text-[9px] font-bold uppercase tracking-wider text-slate-400 sm:block">Preview role</span>
            <select
              aria-label="Preview role and permissions"
              value={activeRole?.id ?? ""}
              onChange={(event) => onRoleChange(event.target.value)}
              className="max-w-[7rem] truncate bg-transparent text-[10px] font-bold text-slate-800 outline-none sm:max-w-[12rem] sm:text-xs"
            >
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </span>
        </label>
      </div>
    </header>
  );
}
