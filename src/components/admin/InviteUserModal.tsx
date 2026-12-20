"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Sparkles, X } from "lucide-react";
import type { Role, StaffUser } from "@/types/adminSchema";
import { generateStrongPassword, suggestNextStaffCode } from "./accessUtils";

export default function InviteUserModal({
  roles,
  existingStaff,
  onClose,
  onCreated,
}: {
  roles: Role[];
  existingStaff: StaffUser[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");
  const [staffCode, setStaffCode] = useState(() => suggestNextStaffCode(existingStaff));
  const [roleId, setRoleId] = useState(() => roles[0]?.id ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    fullName: string;
    email: string;
    password: string;
    roleName: string;
    staffCode: string;
  } | null>(null);

  useEffect(() => {
    if (!roleId && roles[0]?.id) setRoleId(roles[0].id);
  }, [roles, roleId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    if (!roleId) {
      setError("Select an assigned role.");
      return;
    }
    if (password.length < 8) {
      setError("Temporary password must be at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "staff.create",
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          designation: designation.trim(),
          staff_code: staffCode.trim(),
          role_id: roleId,
          password,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not create staff user.");
      }
      const assignedRoleName = roles.find(r => r.id === roleId)?.name ?? "Assigned Role";
      setCreatedCredentials({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        roleName: assignedRoleName,
        staffCode: staffCode.trim(),
      });
      onCreated();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create staff user.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyCredentials() {
    if (!createdCredentials) return;
    const text = [
      "Fatma Hospital Admin Login",
      `Staff: ${createdCredentials.fullName} (${createdCredentials.staffCode})`,
      `Role: ${createdCredentials.roleName}`,
      `Email: ${createdCredentials.email}`,
      `Temporary Password: ${createdCredentials.password}`,
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-user-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              STAFF ONBOARDING
            </p>
            <h3 id="invite-user-title" className="mt-1 font-display text-lg font-extrabold text-[#0F172A]">
              {createdCredentials ? "Staff Account Ready" : "Invite / Create Staff User"}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {createdCredentials ? (
          <div className="space-y-5 p-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck size={18} className="text-emerald-700" aria-hidden="true" />
                Account created and linked to Supabase Auth
              </div>
              <p className="mt-1 text-xs text-emerald-800">
                Share these login credentials securely with{" "}
                <strong>{createdCredentials.fullName}</strong>. They can sign in at{" "}
                <code className="rounded bg-white/80 px-1">/admin/login</code>.
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Staff Code</span>
                <span className="font-mono font-semibold text-[#0F172A]">{createdCredentials.staffCode}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold text-[#0F766E]">{createdCredentials.roleName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-[#0F172A]">{createdCredentials.email}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Temporary Password</span>
                <span className="font-mono font-semibold text-[#0F172A]">{createdCredentials.password}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => void copyCredentials()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E]"
              >
                {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                {copied ? "Copied Credentials" : "Copy Login Credentials"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#115E59]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 p-6">
            {/* Hidden decoy inputs prevent Chrome from autofilling the logged-in admin's credentials */}
            <input type="text" name="prevent_autofill_user" autoComplete="username" className="hidden" tabIndex={-1} />
            <input type="password" name="prevent_autofill_pass" autoComplete="current-password" className="hidden" tabIndex={-1} />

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
                autoComplete="off"
                placeholder="e.g., Priya Kumari"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </label>

            <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
              Email *
              <input
                type="email"
                name="staff_invite_email"
                required
                autoComplete="off"
                placeholder="name@fatmahospitalpurnea.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Phone *
                <input
                  type="tel"
                  required
                  autoComplete="off"
                  placeholder="9876543210"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Designation *
                <input
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="OPD Coordinator"
                  value={designation}
                  onChange={e => setDesignation(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Staff Code *
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={staffCode}
                  onChange={e => setStaffCode(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Assigned Role *
                <select
                  required
                  value={roleId}
                  onChange={e => setRoleId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                >
                  {roles.map(role => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-1">
              <div className="flex items-center justify-between">
                <label htmlFor="invite-temp-password" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Temporary Password *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generateStrongPassword(12));
                    setShowPassword(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#115E59]"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  Generate
                </button>
              </div>
              <div className="relative flex items-center">
                <KeyRound size={15} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
                <input
                  id="invite-temp-password"
                  name="staff_invite_temp_password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-10 font-mono text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-2.5 rounded-lg p-1 text-slate-400 hover:text-[#0F172A]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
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
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59] disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                {submitting ? "Creating..." : "Create Staff Account"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
