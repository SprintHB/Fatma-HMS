import { NextResponse } from "next/server";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import {
  hasAnyFootfallAccess,
  parseFootfallParams,
  queryFootfallReport,
} from "@/lib/footfallReports";

export const dynamic = "force-dynamic";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(request: Request) {
  const actor = await getCurrentStaffActor();
  if (!actor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401, headers: PRIVATE_HEADERS });
  }
  if (actor.mustChangePassword) {
    return NextResponse.json(
      { error: "Password change required before accessing hospital operations." },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }
  if (!hasAnyFootfallAccess(actor)) {
    return NextResponse.json(
      { error: "You do not have permission to view website footfall reports." },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }

  try {
    const url = new URL(request.url);
    const params = parseFootfallParams(url.searchParams);
    const report = await queryFootfallReport(actor, params);

    return NextResponse.json(
      {
        summary: report.summary,
        dailyBreakdown: report.dailyBreakdown,
        items: report.items,
        totalCount: report.totalCount,
        page: report.page,
        pageSize: report.pageSize,
        allowedDatasets: report.allowedDatasets,
        departments: report.departments,
        filters: report.filters,
        truncated: report.truncated,
      },
      { headers: PRIVATE_HEADERS },
    );
  } catch (error) {
    console.error("Failed to load website footfall report:", error);
    return NextResponse.json(
      { error: "Could not load website footfall data." },
      { status: 500, headers: PRIVATE_HEADERS },
    );
  }
}
