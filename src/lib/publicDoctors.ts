import "server-only";

import { unstable_noStore as noStore } from "next/cache";
import type { Content } from "@/lib/catalog";
import { doctorOptions } from "@/lib/doctorServices";
import type { Doctor as DbDoctor, DoctorTeamGroup } from "@/types/adminSchema";

function mapTeamGroup(teamGroup: DoctorTeamGroup | string | null | undefined): "consultant" | "resident" | "intensivist" {
  if (teamGroup === "rmo") return "resident";
  if (teamGroup === "intensivist") return "intensivist";
  return "consultant";
}

export function mapDbDoctorToPublic(row: DbDoctor): Content["DOCTORS"][number] {
  const roleBadge = row.role_badge?.trim();
  const highlight = row.highlight?.trim();
  return {
    ...doctorOptions,
    id: row.id,
    name: row.full_name,
    title: row.specialty_label,
    qualification: row.qualifications,
    departmentId: row.department_id,
    image: row.portrait_url?.trim() || null,
    ...(roleBadge ? { role: roleBadge } : {}),
    medicalTeam: mapTeamGroup(row.team_group),
    onlineBooking: Boolean(row.online_booking_enabled),
    showInDirectory: true,
    showOnHomepage: true,
    published: true,
    archived: false,
    schedule: row.opd_schedule || "",
    highlights: highlight ? [highlight] : [],
  };
}

/**
 * Loads active hospital doctors from Supabase for public pages.
 * Returns null when Supabase service-role credentials are unconfigured or on transient error
 * so callers gracefully fall back to bundled hospitalData.ts.
 */
export async function getDynamicPublicDoctors(): Promise<Content["DOCTORS"] | null> {
  noStore();

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  try {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const { data, error } = await supabaseAdmin
      .from("doctors")
      .select(
        "id, slug, department_id, full_name, qualifications, specialty_label, role_badge, opd_schedule, portrait_url, online_booking_enabled, is_active, display_order, team_group, highlight, created_at, updated_at",
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("full_name", { ascending: true });

    if (error) {
      console.error("Failed to load dynamic public doctors from Supabase:", error.message);
      return null;
    }

    const rows = ((data ?? []) as DbDoctor[]).filter(
      (doc) => doc.is_active && doc.id !== "dr-sumit-kumar",
    );
    return rows.map(mapDbDoctorToPublic);
  } catch (error) {
    console.error(
      "Unexpected error loading dynamic public doctors from Supabase:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
