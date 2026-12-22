import { NextResponse } from "next/server";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import {
  generateFootfallCsv,
  generateFootfallJson,
  generateFootfallPdf,
  generateFootfallXlsx,
  getIstYmd,
  hasAnyFootfallAccess,
  parseFootfallParams,
  queryFootfallReport,
  type FootfallExportFormat,
} from "@/lib/footfallReports";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

const ALLOWED_FORMATS = new Set<FootfallExportFormat>(["xlsx", "pdf", "csv", "json"]);

export async function GET(request: Request) {
  const actor = await getCurrentStaffActor();
  if (!actor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401, headers: PRIVATE_HEADERS });
  }
  if (actor.mustChangePassword) {
    return NextResponse.json(
      { error: "Password change required before exporting hospital reports." },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }
  if (!hasAnyFootfallAccess(actor)) {
    return NextResponse.json(
      { error: "You do not have permission to export website footfall reports." },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }

  const url = new URL(request.url);
  const formatRaw = (url.searchParams.get("format") || "xlsx").trim().toLowerCase() as FootfallExportFormat;
  if (!ALLOWED_FORMATS.has(formatRaw)) {
    return NextResponse.json(
      { error: "Unsupported export format. Choose xlsx, pdf, csv, or json." },
      { status: 400, headers: PRIVATE_HEADERS },
    );
  }

  try {
    const params = parseFootfallParams(url.searchParams);
    // Export full filtered dataset up to MAX_FOOTFALL_EXPORT_ROWS
    const report = await queryFootfallReport(actor, { ...params, page: 1, pageSize: 5000 });
    const exportedBy = `${actor.staffUser.full_name} (${actor.role.name})`;
    const dateSlug = getIstYmd(new Date()).replace(/-/g, "");
    const filename = `fatma-hospital-footfall-${dateSlug}.${formatRaw}`;

    const rowCount = report.bookings.length + report.enquiries.length + report.labs.length;
    const { error: logError } = await supabaseAdmin.from("activity_logs").insert({
      actor_id: actor.staffUser.id,
      module: "reports",
      action: "report.exported",
      target_table: "reports",
      target_id: filename,
      metadata: {
        format: formatRaw,
        dataset: report.filters.dataset,
        preset: report.filters.preset,
        from: report.filters.from || null,
        to: report.filters.to || null,
        rowCount,
      },
    });
    if (logError) {
      console.error("Failed to record report export audit log:", logError.message);
    }

    if (formatRaw === "xlsx") {
      const bytes = await generateFootfallXlsx(report, exportedBy);
      return new NextResponse(Buffer.from(bytes), {
        status: 200,
        headers: {
          ...PRIVATE_HEADERS,
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    if (formatRaw === "pdf") {
      const bytes = generateFootfallPdf(report, exportedBy);
      return new NextResponse(Buffer.from(bytes), {
        status: 200,
        headers: {
          ...PRIVATE_HEADERS,
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    if (formatRaw === "csv") {
      const csv = generateFootfallCsv(report);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          ...PRIVATE_HEADERS,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    const json = generateFootfallJson(report, exportedBy);
    return new NextResponse(json, {
      status: 200,
      headers: {
        ...PRIVATE_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Failed to export website footfall report:", error);
    return NextResponse.json(
      { error: "Could not generate report export." },
      { status: 500, headers: PRIVATE_HEADERS },
    );
  }
}
