"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldCheck } from "lucide-react";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function getPasswordStrength(password: string) {
  if (!password) return { label: "Minimum 8 characters", score: 0 };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  if (score <= 1) return { label: "Weak — add uppercase, numbers, or symbols", score: 1 };
  if (score === 2) return { label: "Fair — consider adding a symbol or number", score: 2 };
  if (score === 3) return { label: "Good password strength", score: 3 };
  return { label: "Strong password", score: 4 };
}

export default function ChangePasswordForm({
  staffName,
  email,
  roleName,
}: {
  staffName: string;
  email: string;
  roleName: string;
}) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(newPassword);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await Promise.allSettled([
        supabase.auth.signOut({ scope: "local" }),
        fetch("/api/admin/signout", { method: "POST" }),
      ]);
    } finally {
      window.location.replace("/admin/login");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");

    if (newPassword.length < 8) {
      setError("Personal password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please re-enter carefully.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authUpdateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (authUpdateError) {
        throw new Error(authUpdateError.message);
      }

      const completionResponse = await fetch("/api/admin/complete-password-change", {
        method: "POST",
      });
      const completionBody = (await completionResponse.json().catch(() => ({}))) as { error?: string };
      if (!completionResponse.ok) {
        throw new Error(completionBody.error || "Could not finalize password setup.");
      }

      await supabase.auth.refreshSession().catch(() => {});
      window.location.replace("/admin");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your password.");
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-16">
      <div className="absolute right-4 top-4 sm:right-8 sm:top-6">
        <button
          type="button"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] shadow-sm transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-60"
        >
          {signingOut ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <LogOut size={15} aria-hidden="true" />
          )}
          {signingOut ? "Signing out..." : "Sign Out"}
        </button>
      </div>

      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-start">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F766E]">
            <ShieldCheck size={13} aria-hidden="true" />
            Security Setup
          </span>
          <div className="mt-5">
            <BrandEmblem />
          </div>
          <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Set your personal password
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Welcome, <strong className="text-[#0F172A]">{staffName}</strong> ({roleName}). Replace
            your temporary password before entering the Fatma Hospital portal.
          </p>
          <p className="mt-1 text-xs text-slate-400">{email}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-[#DC2626]"
            >
              {error}
            </p>
          )}

          <div>
            <label htmlFor="new-personal-password" className="block text-sm font-semibold text-[#0F172A]">
              New Password
            </label>
            <div className="relative mt-1.5 flex items-center">
              <KeyRound size={16} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
              <input
                id="new-personal-password"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              />
              <button
                type="button"
                aria-label={showNew ? "Hide new password" : "Show new password"}
                onClick={() => setShowNew(v => !v)}
                className="absolute right-2.5 rounded-lg p-1 text-slate-400 hover:text-[#0F172A]"
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="mt-2 space-y-1.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map(bar => (
                  <span
                    key={bar}
                    className={`h-1 rounded-full transition-colors ${
                      strength.score >= bar
                        ? strength.score <= 1
                          ? "bg-amber-500"
                          : strength.score === 2
                            ? "bg-sky-500"
                            : "bg-[#0F766E]"
                        : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-slate-500">{strength.label}</p>
            </div>
          </div>

          <div>
            <label htmlFor="confirm-personal-password" className="block text-sm font-semibold text-[#0F172A]">
              Confirm New Password
            </label>
            <div className="relative mt-1.5 flex items-center">
              <CheckCircle2 size={16} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
              <input
                id="confirm-personal-password"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              />
              <button
                type="button"
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                onClick={() => setShowConfirm(v => !v)}
                className="absolute right-2.5 rounded-lg p-1 text-slate-400 hover:text-[#0F172A]"
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#115E59] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Updating Password...
              </>
            ) : (
              <>
                Save Password &amp; Continue
                <ArrowRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </section>
    </main>
  );
}
