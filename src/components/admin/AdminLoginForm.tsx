"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#F8FAFC] px-4 py-10">
      <section className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-[#0F766E] px-7 py-8 text-white">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-teal-100">Fatma Hospital</p>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-white">Admin sign in</h1>
          <p className="mt-2 text-sm text-teal-50">Authorized hospital staff only.</p>
        </div>
        <form onSubmit={submit} className="grid gap-5 p-7">
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <label className="text-sm font-semibold text-[#0F172A]">
            Email Address
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={event => setEmail(event.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-3 font-normal focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </label>
          <label className="text-sm font-semibold text-[#0F172A]">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={event => setPassword(event.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-3 font-normal focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </label>
          <button type="submit" disabled={pending} className="rounded-xl bg-[#0F766E] px-4 py-3 font-bold text-white transition hover:bg-[#115E59] disabled:cursor-wait disabled:opacity-60">
            {pending ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
