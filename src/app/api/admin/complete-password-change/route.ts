import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    validOrigin = !!origin && new URL(origin).host === request.headers.get("host");
  } catch {
    validOrigin = false;
  }
  if (!validOrigin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403, headers: NO_STORE_HEADERS });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Sign in again." }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { data: staff, error: staffError } = await supabaseAdmin
      .from("staff_users")
      .select("id,staff_code,is_active")
      .eq("auth_user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (staffError) {
      return NextResponse.json({ error: "Could not verify staff access." }, { status: 500, headers: NO_STORE_HEADERS });
    }
    if (!staff) {
      return NextResponse.json({ error: "Staff account is inactive or unauthorized." }, { status: 403, headers: NO_STORE_HEADERS });
    }

    const existingAppMetadata = user.app_metadata ?? {};
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      app_metadata: {
        ...existingAppMetadata,
        must_change_password: false,
      },
    });
    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500, headers: NO_STORE_HEADERS });
    }

    const { error: logError } = await supabaseAdmin.from("activity_logs").insert({
      actor_id: staff.id,
      module: "Access Management",
      action: "staff.password_changed",
      target_table: "staff_users",
      target_id: staff.id,
      metadata: { staff_code: staff.staff_code },
    });
    if (logError) {
      console.error("Failed to log staff password change:", logError.message);
    }

    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not complete password setup." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
