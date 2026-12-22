import { redirect } from "next/navigation";
import ChangePasswordForm from "@/components/admin/ChangePasswordForm";
import { getCurrentStaffActor } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Set personal password | Fatma Hospital",
  robots: { index: false, follow: false },
};

export default async function AdminChangePasswordPage() {
  const actor = await getCurrentStaffActor();
  if (!actor) redirect("/admin/login?error=unauthorized");
  if (!actor.mustChangePassword) redirect("/admin");

  return (
    <ChangePasswordForm
      staffName={actor.staffUser.full_name}
      email={actor.staffUser.email}
      roleName={actor.role.name}
    />
  );
}
