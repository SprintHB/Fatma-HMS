"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Home, Loader2, ShieldCheck } from "lucide-react";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const authorizationErrors: Record<string, string> = {
  unauthorized: "This account is not authorized for the hospital admin workspace.",
  inactive: "This staff account is inactive. Contact a hospital administrator.",
  configuration: "Admin sign-in is temporarily unavailable. Contact support.",
};

export default function AdminLoginForm({ initialError }: { initialError?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(authorizationErrors[initialError || ""] || "");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setError(authorizationErrors[initialError || ""] || "");
    setPending(false);
  }, [initialError]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(signInError.message);
        setPending(false);
        return;
      }
      const nextRoute =
        signInData.user?.app_metadata?.must_change_password === true
          ? "/admin/change-password"
          : "/admin";
      router.replace(nextRoute);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed. Please try again.");
      setPending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-16">
      <div className="absolute right-4 top-4 sm:right-8 sm:top-6">
        <Link
          prefetch={false}
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] shadow-sm transition-colors hover:border-[#0F766E] hover:text-[#0F766E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <Home size={16} aria-hidden="true" />
          Go Home
        </Link>
      </div>

      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-start">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F766E]">
            <ShieldCheck size={13} aria-hidden="true" />
            Admin Portal
          </span>
          <div className="mt-5">
            <BrandEmblem />
          </div>
          <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Sign in to Fatma Hospital
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Authorized hospital personnel only.
          </p>
        </div>

        <form onSubmit={submit} className="mt-7 grid gap-5">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-[#DC2626]"
            >
              {error}
            </p>
          )}
          <label className="text-sm font-semibold text-[#0F172A]">
            Email Address
            <input
              type="email"
              autoComplete="username"
              required
              placeholder="admin@fatmahospitalpurnea.com"
              value={email}
              onChange={event => setEmail(event.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
          </label>
          <label className="text-sm font-semibold text-[#0F172A]">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#115E59] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Authenticating...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
          <p className="text-center text-xs leading-5 text-slate-500">
            Hospital staff and admins sign in here. First-time staff will be prompted to set a personal password.
          </p>
        </form>
      </section>
    </main>
  );
}
