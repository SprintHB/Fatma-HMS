import { NextResponse } from "next/server";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ isAuthenticated: false }, { headers: NO_STORE_HEADERS });
    }

    const actor = await getCurrentStaffActor();
    if (!actor) {
      return NextResponse.json({ isAuthenticated: false }, { headers: NO_STORE_HEADERS });
    }

    return NextResponse.json(
      {
        isAuthenticated: true,
        roleName: actor.role.name,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json({ isAuthenticated: false }, { headers: NO_STORE_HEADERS });
  }
}
