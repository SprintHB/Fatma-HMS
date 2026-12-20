import { redirect } from "next/navigation";
import { getCurrentStaffActor } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff portal | Fatma Hospital", robots: { index: false, follow: false } };

export default async function Page() {
  let actor: Awaited<ReturnType<typeof getCurrentStaffActor>> = null;
  try {
    actor = await getCurrentStaffActor();
  } catch {
    actor = null;
  }
  redirect(actor ? "/admin" : "/admin/login");
}
