import AdminWorkspace from "@/components/admin/AdminWorkspace";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Website administration | Fatma Hospital",
  robots: { index: false, follow: false },
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; sub?: string }>;
}) {
  const { tab, sub } = await searchParams;
  let actor: Awaited<ReturnType<typeof getCurrentStaffActor>>;
  try {
    actor = await getCurrentStaffActor();
  } catch (error) {
    console.error("Admin staff access lookup failed.", error);
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <section className="max-w-lg rounded-2xl border border-red-200 bg-white p-6 text-slate-900 shadow-sm">
          <h1 className="text-xl font-bold">Admin access is temporarily unavailable</h1>
          <p role="alert" className="mt-3 text-sm text-slate-700">
            Staff access could not be verified. Confirm the Supabase service-role permissions in
            <code className="mx-1 rounded bg-slate-100 px-1">supabase/admin_grants.sql</code>
            have been applied, then reload this page.
          </p>
        </section>
      </main>
    );
  }
  if (!actor) redirect("/admin/login?error=unauthorized");
  if (actor.mustChangePassword) redirect("/admin/change-password");

  if (UUID_PATTERN.test(actor.staffUser.id ?? "")) {
    const lastLogin = actor.staffUser.last_login_at ? Date.parse(actor.staffUser.last_login_at) : 0;
    if (!lastLogin || Date.now() - lastLogin > 15 * 60 * 1000) {
      try {
        await supabaseAdmin
          .from("staff_users")
          .update({ last_login_at: new Date().toISOString() })
          .eq("id", actor.staffUser.id);
      } catch {
        // Non-blocking login timestamp refresh.
      }
    }
  }

  return (
    <AdminWorkspace
      mediaEnabled={process.env.HMS_MEDIA_STORAGE === "supabase"}
      initialTab={tab}
      initialSub={sub}
      permissions={actor.permissions}
      staffName={actor.staffUser.full_name}
      roleName={actor.role.name}
      currentStaffId={actor.staffUser.id}
    />
  );
}
