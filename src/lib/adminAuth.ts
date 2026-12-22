import "server-only";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Role, StaffUser } from "@/types/adminSchema";

export interface StaffActor {
  user: { id: string; email?: string };
  staffUser: StaffUser;
  role: Role;
  permissions: string[];
  mustChangePassword: boolean;
}

type StaffJoin = StaffUser & {
  roles: Role & {
    role_permissions: { permissions: { code: string } | { code: string }[] | null }[];
  } | null;
};

export async function getCurrentStaffActor(): Promise<StaffActor | null> {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const bannedUntil = (user as { banned_until?: string | null }).banned_until;
  if (bannedUntil && Date.parse(bannedUntil) > Date.now()) {
    return null;
  }

  const { data, error } = await supabaseAdmin
    .from("staff_users")
    .select("*, roles(id,slug,name,description,is_system,created_at,updated_at,role_permissions(permissions(code)))")
    .eq("auth_user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(`Could not load staff access: ${error.message}`);
  if (!data) return null;

  const record = data as unknown as StaffJoin;
  if (!record.roles) return null;
  const permissions = record.roles.role_permissions.flatMap(({ permissions: permission }) =>
    Array.isArray(permission)
      ? permission.map(item => item.code)
      : permission ? [permission.code] : [],
  );
  const { roles: joinedRole, ...staffUser } = record;
  return {
    user: { id: user.id, email: user.email },
    staffUser,
    role: joinedRole,
    permissions,
    mustChangePassword: user.app_metadata?.must_change_password === true,
  };
}

export async function requireStaffPermission(permissionCode: string): Promise<StaffActor> {
  return requireAnyStaffPermission([permissionCode]);
}

export async function requireAnyStaffPermission(permissionCodes: string[]): Promise<StaffActor> {
  const actor = await getCurrentStaffActor();
  if (!actor) redirect("/admin/login?error=unauthorized");
  if (actor.mustChangePassword) redirect("/admin/change-password");
  if (!permissionCodes.some(code => actor.permissions.includes(code))) {
    redirect("/admin/login?error=unauthorized");
  }
  return actor;
}

export async function requireStaffActor(): Promise<StaffActor> {
  const actor = await getCurrentStaffActor();
  if (!actor) redirect("/admin/login?error=unauthorized");
  if (actor.mustChangePassword) redirect("/admin/change-password");
  return actor;
}
