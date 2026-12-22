"use client";

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { Role } from "@/types/adminSchema";
import InviteUserModal from "./InviteUserModal";
import {
  formatIstTimestamp,
  generateStrongPassword,
  getInitials,
  roleBadgeTheme,
  type StaffWithRole,
} from "./accessUtils";

export default function StaffDirectoryConsole({
  staff,
  roles,
  search,
  currentStaffId,
  loading,
  onSearchChange,
  onRefresh,
}: {
  staff: StaffWithRole[];
  roles: Role[];
  search: string;
  currentStaffId: string;
  loading: boolean;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
}) {
  const [roleFilter, setRoleFilter] = useState("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffWithRole | null>(null);
  const [resettingStaff, setResettingStaff] = useState<StaffWithRole | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const roleMap = useMemo(() => new Map(roles.map(r => [r.id, r])), [roles]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter(member => {
      if (roleFilter !== "all" && member.role_id !== roleFilter) return false;
      if (!q) return true;
      return (
        member.full_name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.staff_code.toLowerCase().includes(q) ||
        member.phone.toLowerCase().includes(q) ||
        member.designation.toLowerCase().includes(q)
      );
    });
  }, [staff, roleFilter, search]);

  function showToast(kind: "ok" | "error", text: string) {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast(current => (current?.text === text ? null : current));
    }, 3500);
  }

  async function handleToggleActive(member: StaffWithRole) {
    if (member.id === currentStaffId) return;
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
      if (!response.ok) throw new Error(result.error || "Could not update staff status.");
      showToast("ok", `${member.full_name} is now ${nextActive ? "Active" : "Inactive"}.`);
      onRefresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not update staff status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteStaff(member: StaffWithRole) {
    if (member.id === currentStaffId) return;
    if (
      !window.confirm(
        `Delete staff account for ${member.full_name} (${member.staff_code})? This permanently removes their Supabase Auth login.`,
      )
    ) {
      return;
    }
    setBusyId(member.id);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "staff.delete",
          id: member.id,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete staff account.");
      showToast("ok", `Removed ${member.full_name} (${member.staff_code}).`);
      onRefresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not delete staff account.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              PEOPLE &amp; ACCESS
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#0F172A]">
              Staff &amp; User Directory
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage hospital staff accounts, assigned roles, and account security.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
            <Users size={13} aria-hidden="true" />
            {staff.length} {staff.length === 1 ? "account" : "accounts"}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Search by name, email, or staff code..."
              aria-label="Search staff directory"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
            <select
              aria-label="Filter by assigned role"
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none sm:w-48"
            >
              <option value="all">All roles</option>
              {roles.map(role => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59]"
            >
              <UserPlus size={15} aria-hidden="true" />
              Invite / Create User
            </button>
          </div>
        </div>
      </section>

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

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Staff Member
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Contact
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Assigned Role
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Last Login
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStaff.map(member => {
                const resolvedRole = roleMap.get(member.role_id);
                const roleName = member.roles?.name ?? resolvedRole?.name ?? "Staff Role";
                const roleSlug = member.roles?.slug ?? resolvedRole?.slug ?? "staff";
                const theme = roleBadgeTheme(roleSlug);
                const isSelf = member.id === currentStaffId;
                const isBusy = busyId === member.id;

                return (
                  <tr key={member.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                          {getInitials(member.full_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#0F172A]">
                            {member.full_name}
                            {isSelf && (
                              <span className="ml-2 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#0F766E]">
                                Current Session
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-slate-500">{member.email}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            <span className="font-mono font-semibold text-slate-700">
                              {member.staff_code}
                            </span>{" "}
                            · {member.designation}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap text-xs font-medium text-slate-700">
                      <a
                        href={`tel:${member.phone}`}
                        className="inline-flex items-center gap-1.5 text-[#0F766E] hover:underline"
                      >
                        <Phone size={13} aria-hidden="true" />
                        {member.phone}
                      </a>
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${theme.pill}`}
                      >
                        {roleName}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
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
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap text-xs text-slate-500">
                      {formatIstTimestamp(member.last_login_at, "Never signed in")}
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingStaff(member)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E]"
                        >
                          <Pencil size={13} aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setResettingStaff(member)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E]"
                        >
                          <KeyRound size={13} aria-hidden="true" />
                          Reset Password
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          title={isSelf ? "You cannot deactivate your own active account" : undefined}
                          onClick={() => void handleToggleActive(member)}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#0F766E] hover:text-[#0F766E] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {member.is_active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          title={isSelf ? "You cannot delete your own active account" : "Delete staff user"}
                          aria-label={`Delete ${member.full_name}`}
                          onClick={() => void handleDeleteStaff(member)}
                          className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-[#DC2626] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredStaff.length === 0 && (
          <div className="p-10 text-center text-sm text-slate-500">
            {loading ? "Loading staff directory..." : "No staff accounts match your filters."}
          </div>
        )}
      </section>

      {inviteOpen && (
        <InviteUserModal
          roles={roles}
          existingStaff={staff}
          onClose={() => setInviteOpen(false)}
          onCreated={() => onRefresh()}
        />
      )}

      {editingStaff && (
        <EditStaffModal
          member={editingStaff}
          roles={roles}
          isSelf={editingStaff.id === currentStaffId}
          onClose={() => setEditingStaff(null)}
          onSaved={msg => {
            setEditingStaff(null);
            showToast("ok", msg);
            onRefresh();
          }}
        />
      )}

      {resettingStaff && (
        <ResetPasswordModal
          member={resettingStaff}
          onClose={() => setResettingStaff(null)}
          onSaved={msg => {
            setResettingStaff(null);
            showToast("ok", msg);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}

function EditStaffModal({
  member,
  roles,
  isSelf,
  onClose,
  onSaved,
}: {
  member: StaffWithRole;
  roles: Role[];
  isSelf: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [fullName, setFullName] = useState(member.full_name);
  const [phone, setPhone] = useState(member.phone);
  const [designation, setDesignation] = useState(member.designation);
  const [roleId, setRoleId] = useState(member.role_id);
  const [isActive, setIsActive] = useState(member.is_active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "staff.update",
          id: member.id,
          full_name: fullName.trim(),
          phone: phone.trim(),
          designation: designation.trim(),
          role_id: roleId,
          is_active: isActive,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update staff account.");
      onSaved(`Updated profile for ${fullName.trim()}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update staff account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-staff-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              STAFF PROFILE · {member.staff_code}
            </p>
            <h3 id="edit-staff-title" className="mt-1 font-display text-lg font-extrabold text-[#0F172A]">
              Edit {member.full_name}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-[#DC2626]">
              {error}
            </p>
          )}

          <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
            Full Name *
            <input
              type="text"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
              Phone *
              <input
                type="tel"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </label>

            <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
              Designation *
              <input
                type="text"
                required
                value={designation}
                onChange={e => setDesignation(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </label>
          </div>

          <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
            Assigned Role *
            <select
              value={roleId}
              onChange={e => setRoleId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              {roles.map(role => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-3 text-sm font-medium text-[#0F172A]">
            <input
              type="checkbox"
              checked={isActive}
              disabled={isSelf}
              onChange={e => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#0F766E] disabled:opacity-50"
            />
            <span>Active staff account</span>
            {isSelf && <span className="text-xs text-slate-400">(Cannot deactivate current session)</span>}
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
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
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ResetPasswordModal({
  member,
  onClose,
  onSaved,
}: {
  member: StaffWithRole;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [accessKey, setAccessKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [resetDone, setResetDone] = useState<{
    password: string;
    loginUrl: string;
  } | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copyResetCredentials() {
    if (!resetDone) return;
    const text = [
      "Fatma Hospital Admin Login (Password Reset)",
      `Login URL: ${resetDone.loginUrl}`,
      `Staff: ${member.full_name} (${member.staff_code})`,
      `Email: ${member.email}`,
      `Temporary Password: ${resetDone.password}`,
      "Note: You will be prompted to set a personal password on next sign-in.",
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  async function copyDraftPassword() {
    if (!accessKey) return;
    await navigator.clipboard.writeText(accessKey);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function handleResetSubmit() {
    if (saving) return;
    setError("");
    if (accessKey.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "staff.password",
          id: member.id,
          password: accessKey,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not reset password.");
      const loginUrl =
        typeof window !== "undefined" ? `${window.location.origin}/admin/login` : "/admin/login";
      setCopied(false);
      setResetDone({ password: accessKey, loginUrl });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not reset password.");
    } finally {
      setSaving(false);
    }
  }

  const maskedStyle: CSSProperties | undefined = showKey
    ? undefined
    : ({ WebkitTextSecurity: "disc" } as CSSProperties);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-pw-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onMouseDown={event => {
        if (event.target === event.currentTarget) {
          if (resetDone) onSaved(`Password updated for ${member.full_name}.`);
          else onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              ACCOUNT SECURITY
            </p>
            <h3 id="reset-pw-title" className="mt-1 font-display text-lg font-extrabold text-[#0F172A]">
              {resetDone ? "Password Reset Ready" : "Reset Password"}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {member.full_name} ({member.email})
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => {
              if (resetDone) onSaved(`Password updated for ${member.full_name}.`);
              else onClose();
            }}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X size={20} />
          </button>
        </div>

        {resetDone ? (
          <div className="space-y-4 p-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck size={18} className="text-emerald-700" aria-hidden="true" />
                Temporary password set
              </div>
              <p className="mt-1 text-xs text-emerald-800">
                <strong>{member.full_name}</strong> will be prompted to set a personal password on
                next sign-in. Recommend using their own browser or an Incognito window.
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Login URL</span>
                <span className="truncate font-mono text-xs font-semibold text-[#0F766E]">
                  {resetDone.loginUrl}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-[#0F172A]">{member.email}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Temporary Password</span>
                <span className="font-mono font-semibold text-[#0F172A]">{resetDone.password}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => void copyResetCredentials()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E]"
              >
                {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                {copied ? "Copied Credentials" : "Copy Login Credentials"}
              </button>
              <button
                type="button"
                onClick={() => onSaved(`Password updated for ${member.full_name}.`)}
                className="rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#115E59]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form
            noValidate
            autoComplete="off"
            onSubmit={event => event.preventDefault()}
            className="space-y-4 p-6"
          >
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-[#DC2626]">
                {error}
              </p>
            )}

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="reset-staff-temp-code" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  New Password *
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setAccessKey(generateStrongPassword(12));
                      setShowKey(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#115E59]"
                  >
                    <Sparkles size={13} />
                    Generate
                  </button>
                  {accessKey && (
                    <button
                      type="button"
                      onClick={() => void copyDraftPassword()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0F172A]"
                    >
                      {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
              </div>
              <div className="relative flex items-center">
                <KeyRound size={15} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
                <input
                  id="reset-staff-temp-code"
                  name="staff_reset_access_key"
                  type="text"
                  required
                  minLength={8}
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-form-type="other"
                  placeholder="Minimum 8 characters"
                  value={accessKey}
                  style={maskedStyle}
                  onChange={e => setAccessKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-10 font-mono text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showKey ? "Hide new password" : "Show new password"}
                  onClick={() => setShowKey(v => !v)}
                  className="absolute right-2.5 rounded-lg p-1 text-slate-400 hover:text-[#0F172A]"
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleResetSubmit()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59] disabled:opacity-60"
              >
                {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                {saving ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
