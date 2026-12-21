"use client";

import { Fragment, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  Building2,
  Check,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { Permission } from "@/types/adminSchema";
import { formatAuditAction, getPermissionDisplay } from "@/lib/permissionLabels";
import InviteUserModal from "./InviteUserModal";
import {
  type AccessActivityEntry,
  formatIstTimestamp,
  getInitials,
  groupPermissionsByModule,
  roleBadgeTheme,
  type RoleWithPermissions,
  type StaffWithRole,
} from "./accessUtils";

type WorkspaceTab = "catalog" | "assignments" | "matrix" | "audit";

const ROLE_PRESETS: { label: string; codes: string[] | "ALL" | "NONE" }[] = [
  { label: "Super Admin (Full Access)", codes: "ALL" },
  {
    label: "Front Desk / Reception",
    codes: [
      "dashboard.view",
      "enquiries.view",
      "enquiries.manage",
      "bookings.view",
      "bookings.create",
      "bookings.confirm",
      "bookings.cancel",
    ],
  },
  {
    label: "Lab Coordinator",
    codes: ["dashboard.view", "labs.view", "labs.verify", "labs.update", "labs.release"],
  },
  {
    label: "HR & Careers Manager",
    codes: ["dashboard.view", "careers.manage", "applications.view", "events.manage"],
  },
  {
    label: "Content & Blog Editor",
    codes: ["dashboard.view", "blogs.manage", "blogs.publish", "events.manage", "events.publish"],
  },
  {
    label: "Read Only",
    codes: ["dashboard.view", "enquiries.view", "bookings.view", "applications.view"],
  },
  { label: "Clear All", codes: "NONE" },
];

export default function RolesPermissionsConsole({
  roles,
  staff,
  permissionCatalog,
  activityLogs,
  auditScope,
  canManageUsers,
  currentStaffId,
  loading,
  onAuditScopeChange,
  onRefresh,
}: {
  roles: RoleWithPermissions[];
  staff: StaffWithRole[];
  permissionCatalog: Permission[];
  activityLogs: AccessActivityEntry[];
  auditScope: "access" | "all";
  canManageUsers: boolean;
  currentStaffId: string;
  loading: boolean;
  onAuditScopeChange: (scope: "access" | "all") => void;
  onRefresh: () => void;
}) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("catalog");
  const [roleSearch, setRoleSearch] = useState("");
  const [roleTypeFilter, setRoleTypeFilter] = useState<"all" | "system" | "custom">("all");
  const [assignSearch, setAssignSearch] = useState("");
  const [assignRoleFilter, setAssignRoleFilter] = useState("all");
  const [assignStatusFilter, setAssignStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [editingRole, setEditingRole] = useState<RoleWithPermissions | null>(null);
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [optimisticRoles, setOptimisticRoles] = useState<Record<string, string>>({});

  const totalPermissions = permissionCatalog.length;
  const distinctModules = useMemo(
    () => new Set(permissionCatalog.map(p => p.module)).size,
    [permissionCatalog],
  );
  const activeMembersCount = useMemo(() => staff.filter(s => s.is_active).length, [staff]);
  const customRolesCount = useMemo(() => roles.filter(r => !r.is_system).length, [roles]);

  const userCountByRoleId = useMemo(() => {
    const map = new Map<string, number>();
    for (const member of staff) {
      const effectiveRoleId = optimisticRoles[member.id] ?? member.role_id;
      map.set(effectiveRoleId, (map.get(effectiveRoleId) ?? 0) + 1);
    }
    return map;
  }, [staff, optimisticRoles]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return roles.filter(role => {
      if (roleTypeFilter === "system" && !role.is_system) return false;
      if (roleTypeFilter === "custom" && role.is_system) return false;
      if (!q) return true;
      return (
        role.name.toLowerCase().includes(q) ||
        role.slug.toLowerCase().includes(q) ||
        role.description.toLowerCase().includes(q)
      );
    });
  }, [roles, roleSearch, roleTypeFilter]);

  const filteredAssignments = useMemo(() => {
    const q = assignSearch.trim().toLowerCase();
    return staff.filter(member => {
      const effectiveRoleId = optimisticRoles[member.id] ?? member.role_id;
      if (assignRoleFilter !== "all" && effectiveRoleId !== assignRoleFilter) return false;
      if (assignStatusFilter === "active" && !member.is_active) return false;
      if (assignStatusFilter === "inactive" && member.is_active) return false;
      if (!q) return true;
      return (
        member.full_name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.staff_code.toLowerCase().includes(q)
      );
    });
  }, [staff, optimisticRoles, assignSearch, assignRoleFilter, assignStatusFilter]);

  const groupedPermissions = useMemo(
    () => groupPermissionsByModule(permissionCatalog),
    [permissionCatalog],
  );

  function showToast(kind: "ok" | "error", text: string) {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast(current => (current?.text === text ? null : current));
    }, 3500);
  }

  async function handleDeleteRole(role: RoleWithPermissions) {
    const assignedCount = userCountByRoleId.get(role.id) ?? 0;
    if (role.is_system || assignedCount > 0) return;
    if (!window.confirm(`Delete custom role "${role.name}"? This action cannot be undone.`)) return;
    setBusyId(role.id);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "role.delete", id: role.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete role.");
      showToast("ok", `Deleted role "${role.name}".`);
      onRefresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not delete role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReassignRole(member: StaffWithRole, nextRoleId: string) {
    const previousRoleId = optimisticRoles[member.id] ?? member.role_id;
    if (nextRoleId === previousRoleId) return;
    setOptimisticRoles(prev => ({ ...prev, [member.id]: nextRoleId }));
    setBusyId(member.id);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "staff.role_reassign",
          id: member.id,
          role_id: nextRoleId,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not reassign role.");
      const roleName = roles.find(r => r.id === nextRoleId)?.name ?? "new role";
      showToast("ok", `Assigned ${member.full_name} to ${roleName}.`);
      onRefresh();
    } catch (error) {
      setOptimisticRoles(prev => ({ ...prev, [member.id]: previousRoleId }));
      showToast("error", error instanceof Error ? error.message : "Could not reassign role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(member: StaffWithRole) {
    if (!canManageUsers || member.id === currentStaffId) return;
    const nextActive = !member.is_active;
    setBusyId(member.id);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "staff.active",
          id: member.id,
          is_active: nextActive,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update account status.");
      showToast("ok", `${member.full_name} ${nextActive ? "activated" : "deactivated"}.`);
      onRefresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not update account status.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* RBAC Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#132A3A] to-[#0F766E] p-6 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-100">
              <ShieldCheck size={13} aria-hidden="true" />
              ROLES &amp; ACCESS CONTROL (RBAC)
            </span>
            <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white">
              Manage access with confidence.
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-teal-50/90">
              Define hospital staff roles, assign granular permissions, and keep every Fatma Hospital
              workflow protected by policy.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setCreateRoleOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0F172A] shadow-sm transition hover:bg-teal-50"
            >
              <Plus size={16} aria-hidden="true" />
              New Role
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Configured Roles",
            value: roles.length,
            helper: "System and custom policies",
            icon: KeyRound,
            badge: "bg-teal-50 text-[#0F766E]",
          },
          {
            label: "Assigned Members",
            value: activeMembersCount,
            helper: "Active staff accounts",
            icon: UserCheck,
            badge: "bg-emerald-50 text-emerald-700",
          },
          {
            label: "Custom Hospital Roles",
            value: customRolesCount,
            helper: "Built for your hospital",
            icon: Shield,
            badge: "bg-sky-50 text-sky-700",
          },
          {
            label: "Protected System Modules",
            value: distinctModules,
            helper: "Permission-aware modules",
            icon: Layers,
            badge: "bg-slate-100 text-[#0F172A]",
          },
        ].map(({ label, value, helper, icon: Icon, badge }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${badge}`}>
                <Icon size={17} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-numeric text-3xl font-bold text-[#0F172A]">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{helper}</p>
          </div>
        ))}
      </div>

      {toast && (
        <div
          role={toast.kind === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.kind === "error"
              ? "border-red-200 bg-red-50 text-[#DC2626]"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="rounded p-1 hover:bg-black/5">
            <X size={14} />
          </button>
        </div>
      )}

      {/* 4 Workspace Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: "catalog", label: "Roles Catalog", count: roles.length },
            { id: "assignments", label: "User Role Assignments", count: staff.length },
            { id: "matrix", label: "Access Matrix Grid" },
            { id: "audit", label: "Audit Activity Log" },
          ] as { id: WorkspaceTab; label: string; count?: number }[]
        ).map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === item.id
                ? "bg-[#0F766E] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:border-[#0F766E]/40 hover:text-[#0F172A]"
            }`}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  activeTab === item.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab 1: Roles Catalog */}
      {activeTab === "catalog" && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={roleSearch}
                onChange={e => setRoleSearch(e.target.value)}
                placeholder="Search by name or slug..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              aria-label="Filter role types"
              value={roleTypeFilter}
              onChange={e => setRoleTypeFilter(e.target.value as "all" | "system" | "custom")}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none sm:w-44"
            >
              <option value="all">All Types</option>
              <option value="system">System Roles</option>
              <option value="custom">Custom Roles</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredRoles.map(role => {
              const theme = roleBadgeTheme(role.slug);
              const assignedUsersCount = userCountByRoleId.get(role.id) ?? 0;
              const grantedCount = role.role_permissions?.length ?? 0;
              const pct = totalPermissions > 0 ? Math.round((grantedCount / totalPermissions) * 100) : 0;
              const deleteDisabled = role.is_system || assignedUsersCount > 0 || busyId === role.id;
              const deleteTitle = role.is_system
                ? "System roles cannot be deleted"
                : assignedUsersCount > 0
                  ? "Reassign assigned users before deleting this role"
                  : "Delete custom role";

              return (
                <article
                  key={role.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#0F766E]/35 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${theme.iconBox}`}
                        >
                          <ShieldCheck size={18} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-base font-bold text-[#0F172A]">
                            {role.name}
                          </h3>
                          <p className="truncate font-mono text-xs text-slate-500">{role.slug}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        Active
                      </span>
                    </div>

                    <p className="mt-3.5 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-slate-600">
                      {role.description || "No description provided for this access policy."}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#F8FAFC] px-2.5 py-1 font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                        <Building2 size={12} aria-hidden="true" />
                        Fatma Hospital
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50/70 px-2.5 py-1 font-semibold text-[#0F766E] ring-1 ring-inset ring-teal-200/70">
                        <Users size={12} aria-hidden="true" />
                        {assignedUsersCount} {assignedUsersCount === 1 ? "user" : "users"}
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-500">Permissions Coverage</span>
                        <span className="font-numeric font-bold text-[#0F172A]">
                          {grantedCount} / {totalPermissions} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#0F766E] transition-all"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                      {role.is_system ? (
                        <>
                          <Lock size={12} aria-hidden="true" /> System Role
                        </>
                      ) : (
                        "Custom Role"
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Edit ${role.name}`}
                        onClick={() => setEditingRole(role)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E]"
                      >
                        <Pencil size={13} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deleteDisabled}
                        title={deleteTitle}
                        aria-label={`Delete ${role.name}`}
                        onClick={() => void handleDeleteRole(role)}
                        className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-[#DC2626] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredRoles.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No roles match your current search or filter.
            </div>
          )}
        </div>
      )}

      {/* Tab 2: User Role Assignments */}
      {activeTab === "assignments" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={assignSearch}
                onChange={e => setAssignSearch(e.target.value)}
                placeholder="Search by name, email, or code..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
              <select
                aria-label="Filter by role"
                value={assignRoleFilter}
                onChange={e => setAssignRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="all">All Roles</option>
                {roles.map(role => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={assignStatusFilter}
                onChange={e => setAssignStatusFilter(e.target.value as "all" | "active" | "inactive")}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              {canManageUsers && (
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59]"
                >
                  <UserPlus size={15} aria-hidden="true" />
                  Invite / Create User
                </button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      User / Member
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Assigned Role
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAssignments.map(member => {
                    const effectiveRoleId = optimisticRoles[member.id] ?? member.role_id;
                    const isSelf = member.id === currentStaffId;
                    const isBusy = busyId === member.id;
                    return (
                      <tr key={member.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                              {getInitials(member.full_name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-bold text-[#0F172A]">
                                {member.full_name}
                                {isSelf && (
                                  <span className="ml-2 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#0F766E]">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {member.email} · <span className="font-mono">{member.staff_code}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`Assigned role for ${member.full_name}`}
                            disabled={isBusy}
                            value={effectiveRoleId}
                            onChange={e => void handleReassignRole(member, e.target.value)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none disabled:opacity-60"
                          >
                            {roles.map(role => (
                              <option key={role.id} value={role.id}>
                                {role.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              member.is_active
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                member.is_active ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            {member.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {canManageUsers && (
                            <button
                              type="button"
                              disabled={isSelf || isBusy}
                              title={isSelf ? "You cannot deactivate your own account" : undefined}
                              onClick={() => void handleToggleActive(member)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {member.is_active ? "Deactivate" : "Activate"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredAssignments.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-500">No matching staff members found.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Access Matrix Grid */}
      {activeTab === "matrix" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F8FAFC]">
                <tr>
                  <th className="sticky left-0 z-10 bg-[#F8FAFC] px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Module &amp; Permission
                  </th>
                  {roles.map(role => (
                    <th
                      key={role.id}
                      className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-[#0F172A]"
                    >
                      {role.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {groupedPermissions.map(([moduleName, perms]) => (
                  <Fragment key={`group-${moduleName}`}>
                    <tr className="bg-slate-50/80">
                      <td
                        colSpan={roles.length + 1}
                        className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0F766E]"
                      >
                        {moduleName}
                      </td>
                    </tr>
                    {perms.map(permission => {
                      const display = getPermissionDisplay(permission.code, permission.description);
                      return (
                        <tr key={permission.id} className="hover:bg-slate-50/60">
                          <td className="sticky left-0 bg-white px-4 py-3">
                            <p className="text-xs font-semibold text-[#0F172A]">{display.title}</p>
                            <p className="text-xs text-slate-500">{display.description}</p>
                          </td>
                          {roles.map(role => {
                            const hasPerm = role.role_permissions?.some(
                              rp => rp.permission_id === permission.id || rp.permissions?.code === permission.code,
                            );
                            return (
                              <td key={role.id} className="px-4 py-3 text-center">
                                {hasPerm ? (
                                  <span
                                    aria-label="Granted"
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-50 text-[#0F766E]"
                                  >
                                    <Check size={14} strokeWidth={2.5} />
                                  </span>
                                ) : (
                                  <span aria-label="Not granted" className="text-slate-300">
                                    &mdash;
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Audit Activity Log */}
      {activeTab === "audit" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <Activity size={16} className="text-[#0F766E]" aria-hidden="true" />
              <span>Audit Trail</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAuditScopeChange("access")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  auditScope === "access"
                    ? "bg-[#0F766E] text-white"
                    : "border border-slate-200 bg-white text-slate-700"
                }`}
              >
                Access Management
              </button>
              <button
                type="button"
                onClick={() => onAuditScopeChange("all")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  auditScope === "all"
                    ? "bg-[#0F766E] text-white"
                    : "border border-slate-200 bg-white text-slate-700"
                }`}
              >
                All Modules
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Time (IST)
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Actor
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Action
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Target
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Summary
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activityLogs.map(entry => {
                    const metaPairs = Object.entries(entry.metadata ?? {})
                      .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== "")
                      .map(([k, v]) => `${k}: ${String(v)}`)
                      .join(" · ");
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/60">
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                          {formatIstTimestamp(entry.created_at, "Unknown")}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#0F172A]">
                          {entry.actor_name || "Hospital Admin"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                            {formatAuditAction(entry.action)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{entry.target_table}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{metaPairs || entry.module}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {activityLogs.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-500">No audit log events recorded yet.</p>
            )}
          </div>
        </div>
      )}

      {(createRoleOpen || editingRole) && (
        <RoleEditorModal
          role={editingRole}
          permissionCatalog={permissionCatalog}
          onClose={() => {
            setCreateRoleOpen(false);
            setEditingRole(null);
          }}
          onSaved={message => {
            setCreateRoleOpen(false);
            setEditingRole(null);
            showToast("ok", message);
            onRefresh();
          }}
        />
      )}

      {inviteOpen && (
        <InviteUserModal
          roles={roles}
          existingStaff={staff}
          onClose={() => setInviteOpen(false)}
          onCreated={() => {
            onRefresh();
          }}
        />
      )}
    </div>
  );
}

function RoleEditorModal({
  role,
  permissionCatalog,
  onClose,
  onSaved,
}: {
  role: RoleWithPermissions | null;
  permissionCatalog: Permission[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const isEdit = Boolean(role);
  const [name, setName] = useState(role?.name ?? "");
  const [slug, setSlug] = useState(role?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(role));
  const [description, setDescription] = useState(role?.description ?? "");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const rp of role?.role_permissions ?? []) {
      if (rp.permission_id) initial.add(rp.permission_id);
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const grouped = useMemo(() => groupPermissionsByModule(permissionCatalog), [permissionCatalog]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleNameChange(value: string) {
    setName(value);
    if (!isEdit && !slugEdited) {
      setSlug(
        value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, ""),
      );
    }
  }

  function applyPreset(preset: { codes: string[] | "ALL" | "NONE" }) {
    if (preset.codes === "ALL") {
      setSelectedIds(new Set(permissionCatalog.map(p => p.id)));
      return;
    }
    if (preset.codes === "NONE") {
      setSelectedIds(new Set());
      return;
    }
    const targetCodes = new Set(preset.codes);
    setSelectedIds(new Set(permissionCatalog.filter(p => targetCodes.has(p.code)).map(p => p.id)));
  }

  function togglePermission(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleModule(perms: Permission[]) {
    const allSelected = perms.every(p => selectedIds.has(p.id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      for (const perm of perms) {
        if (allSelected) next.delete(perm.id);
        else next.add(perm.id);
      }
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");
    if (!name.trim() || !slug.trim()) {
      setError("Role display name and identifier slug are required.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "role.upsert",
          id: role?.id,
          name: name.trim(),
          slug: role?.is_system ? role.slug : slug.trim(),
          description: description.trim(),
          is_system: role?.is_system ?? false,
          permission_ids: Array.from(selectedIds),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save role.");
      onSaved(isEdit ? `Updated role "${name.trim()}".` : `Created role "${name.trim()}".`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save role.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              ROLE CONFIGURATION
            </p>
            <h3 id="role-modal-title" className="mt-1 font-display text-lg font-extrabold text-[#0F172A]">
              {role ? `Edit Role: ${role.name}` : "Create New Role"}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close role dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-[#DC2626]">
              {error}
            </p>
          )}

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Role Display Name *
                <input
                  type="text"
                  required
                  placeholder="e.g., Front Desk Reception"
                  value={name}
                  onChange={e => handleNameChange(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                System Identifier Slug *
                <input
                  type="text"
                  required
                  disabled={Boolean(role?.is_system)}
                  placeholder="front_desk_reception"
                  value={slug}
                  onChange={e => {
                    setSlugEdited(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"));
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                />
              </label>
            </div>

            <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
              Description &amp; Responsibilities
              <textarea
                rows={2}
                placeholder="Describe what staff assigned to this role can manage..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Quick Preset Templates
              </p>
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E] ring-1 ring-inset ring-teal-200">
                Active Permissions: {selectedIds.size} / {permissionCatalog.length}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {ROLE_PRESETS.map(preset => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Granular Functionality Permissions
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {grouped.map(([moduleName, perms]) => {
                const selectedInModule = perms.filter(p => selectedIds.has(p.id)).length;
                const allSelected = selectedInModule === perms.length;
                return (
                  <div key={moduleName} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <h4 className="font-display text-sm font-bold text-[#0F172A]">{moduleName}</h4>
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {selectedInModule} / {perms.length} selected
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleModule(perms)}
                          className="text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                          {allSelected ? "Unselect All" : "Toggle All"}
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      {perms.map(perm => {
                        const checked = selectedIds.has(perm.id);
                        const display = getPermissionDisplay(perm.code, perm.description);
                        return (
                          <label
                            key={perm.id}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                              checked
                                ? "border-[#0F766E]/40 bg-teal-50/40"
                                : "border-slate-200/80 bg-[#F8FAFC] hover:border-slate-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(perm.id)}
                              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0F766E]"
                            />
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-[#0F172A]">
                                {display.title}
                              </span>
                              <span className="mt-0.5 block text-xs leading-4 text-slate-500">
                                {display.description}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F8FAFC] px-6 py-4">
          <p className="text-xs text-slate-500">
            Permissions apply to protected actions and active role checks immediately.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59] disabled:opacity-60"
            >
              {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Role"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
