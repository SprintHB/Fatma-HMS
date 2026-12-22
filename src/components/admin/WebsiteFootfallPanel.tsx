"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Inbox,
  Loader2,
  Phone,
  RefreshCw,
  Search,
  Table2,
  X,
} from "lucide-react";

type Dataset = "all" | "bookings" | "enquiries" | "labs";
type Preset = "today" | "7d" | "month" | "30d" | "all" | "custom";
type ExportFormat = "xlsx" | "pdf" | "csv" | "json";
type TabTarget = "bookings" | "enquiries" | "lab-reports";

interface FootfallSummary {
  totalFootfall: number;
  bookingsTotal: number;
  bookingsPending: number;
  bookingsConfirmed: number;
  bookingsCompleted: number;
  bookingsWebsiteCount: number;
  enquiriesTotal: number;
  enquiriesNew: number;
  enquiriesResolved: number;
  labsTotal: number;
  labsDelivered: number;
}

interface FootfallItem {
  id: string;
  dataset: "bookings" | "enquiries" | "labs";
  reference: string;
  typeLabel: string;
  personName: string;
  phone: string;
  email: string;
  departmentId: string;
  topic: string;
  submittedAt: string;
  submittedIst: string;
  sourceLabel: string;
  status: string;
  statusLabel: string;
  assignedStaffName: string;
  notes: string;
}

interface FootfallResponse {
  summary: FootfallSummary;
  items: FootfallItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  allowedDatasets: ("bookings" | "enquiries" | "labs")[];
  departments: { id: string; name: string }[];
  truncated: boolean;
  error?: string;
}

const PRESET_OPTIONS: { id: Preset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 Days" },
  { id: "month", label: "This Month" },
  { id: "30d", label: "30 Days" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom" },
];

const STATUS_BADGE_STYLES: Record<string, string> = {
  new: "border-amber-200 bg-amber-50 text-amber-800",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  contacted: "border-sky-200 bg-sky-50 text-sky-800",
  in_progress: "border-sky-200 bg-sky-50 text-sky-800",
  under_verification: "border-sky-200 bg-sky-50 text-sky-800",
  confirmed: "border-teal-200 bg-teal-50 text-[#0F766E]",
  rescheduled: "border-teal-200 bg-teal-50 text-[#0F766E]",
  ready: "border-teal-200 bg-teal-50 text-[#0F766E]",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-800",
  cancelled: "border-red-200 bg-red-50 text-[#DC2626]",
  rejected: "border-red-200 bg-red-50 text-[#DC2626]",
  no_show: "border-slate-200 bg-slate-100 text-slate-600",
  spam: "border-slate-200 bg-slate-100 text-slate-600",
  closed: "border-slate-200 bg-slate-100 text-slate-600",
};

const DATASET_TYPE_BADGE: Record<FootfallItem["dataset"], string> = {
  bookings: "bg-teal-50 text-[#0F766E] border-teal-200",
  enquiries: "bg-sky-50 text-sky-800 border-sky-200",
  labs: "bg-slate-100 text-[#0F172A] border-slate-200",
};

const BOOKING_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "contacted", label: "Contacted" },
  { value: "confirmed", label: "Confirmed" },
  { value: "rescheduled", label: "Rescheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No Show" },
];

const ENQUIRY_STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "spam", label: "Spam" },
];

const LAB_STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "under_verification", label: "Under Verification" },
  { value: "not_ready", label: "Not Ready" },
  { value: "ready", label: "Ready" },
  { value: "patient_not_found", label: "Patient Not Found" },
  { value: "delivered", label: "Delivered" },
  { value: "rejected", label: "Rejected" },
  { value: "closed", label: "Closed" },
];

function extractAttachmentFilename(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const match = /filename="?([^";\n]+)"?/i.exec(header);
  return match?.[1]?.trim() || fallback;
}

export default function WebsiteFootfallPanel({
  permissions,
  refreshVersion = 0,
  onNavigate,
}: {
  permissions: string[];
  refreshVersion?: number;
  onNavigate: (tab: TabTarget) => void;
}) {
  const canBookings =
    permissions.includes("bookings.view") || permissions.includes("bookings.assigned");
  const canEnquiries =
    permissions.includes("enquiries.view") || permissions.includes("enquiries.manage");
  const canLabs = permissions.includes("labs.view") || permissions.includes("labs.assigned");
  const permittedCount = Number(canBookings) + Number(canEnquiries) + Number(canLabs);

  const [dataset, setDataset] = useState<Dataset>("all");
  const [preset, setPreset] = useState<Preset>("7d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<FootfallResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [exportBanner, setExportBanner] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (exportOpen && exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExportOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exportOpen]);

  const effectiveDataset: Dataset = useMemo(() => {
    if (dataset !== "all") return dataset;
    if (permittedCount === 1) {
      if (canBookings) return "bookings";
      if (canEnquiries) return "enquiries";
      if (canLabs) return "labs";
    }
    return "all";
  }, [canBookings, canEnquiries, canLabs, dataset, permittedCount]);

  const buildQueryString = useCallback(
    (includePagination: boolean) => {
      const params = new URLSearchParams({
        dataset: effectiveDataset,
        preset,
      });
      if (preset === "custom") {
        if (fromDate) params.set("from", fromDate);
        if (toDate) params.set("to", toDate);
      }
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (departmentFilter !== "all" && effectiveDataset !== "labs") {
        params.set("departmentId", departmentFilter);
      }
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (includePagination) {
        params.set("page", String(page));
        params.set("pageSize", "20");
      }
      return params.toString();
    },
    [debouncedSearch, departmentFilter, effectiveDataset, fromDate, page, preset, statusFilter, toDate],
  );

  const fetchFootfall = useCallback(async () => {
    if (permittedCount === 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/reports/footfall?${buildQueryString(true)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as FootfallResponse;
      if (!res.ok) throw new Error(json.error || "Could not load website footfall register.");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load website footfall register.");
    } finally {
      setLoading(false);
    }
  }, [buildQueryString, permittedCount]);

  useEffect(() => {
    void fetchFootfall();
  }, [fetchFootfall, refreshVersion]);

  async function handleExport(format: ExportFormat) {
    setExportOpen(false);
    if (exportingFormat) return;
    if ((data?.totalCount ?? 0) === 0) {
      setExportBanner({
        kind: "error",
        text: "No matching records in the selected period to export.",
      });
      return;
    }

    setExportingFormat(format);
    setExportBanner(null);
    try {
      const res = await fetch(
        `/api/admin/reports/export?format=${format}&${buildQueryString(false)}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || "Export failed. Please try again.");
      }
      const blob = await res.blob();
      const fallbackName = `fatma-hospital-footfall.${format}`;
      const filename = extractAttachmentFilename(res.headers.get("content-disposition"), fallbackName);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setExportBanner({
        kind: "ok",
        text: `Downloaded ${filename} (${data?.totalCount ?? 0} matching records).`,
      });
    } catch (err) {
      setExportBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not export footfall report.",
      });
    } finally {
      setExportingFormat(null);
    }
  }

  const statusOptions = useMemo(() => {
    if (effectiveDataset === "bookings") return BOOKING_STATUS_OPTIONS;
    if (effectiveDataset === "enquiries") return ENQUIRY_STATUS_OPTIONS;
    if (effectiveDataset === "labs") return LAB_STATUS_OPTIONS;
    const seen = new Set<string>();
    const combined: { value: string; label: string }[] = [];
    for (const item of [
      ...(canBookings ? BOOKING_STATUS_OPTIONS : []),
      ...(canEnquiries ? ENQUIRY_STATUS_OPTIONS : []),
      ...(canLabs ? LAB_STATUS_OPTIONS : []),
    ]) {
      if (!seen.has(item.value)) {
        seen.add(item.value);
        combined.push(item);
      }
    }
    return combined;
  }, [canBookings, canEnquiries, canLabs, effectiveDataset]);

  if (permittedCount === 0) {
    return null;
  }

  const summary = data?.summary;
  const totalCount = data?.totalCount ?? 0;
  const pageSize = data?.pageSize ?? 20;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(totalCount, page * pageSize);

  const summaryTiles = [
    {
      label: "Total Footfall",
      value: summary?.totalFootfall ?? 0,
      helper:
        preset === "all"
          ? "All recorded IST traffic"
          : `${PRESET_OPTIONS.find(p => p.id === preset)?.label || "Selected"} window`,
      icon: Activity,
      tone: "bg-slate-100 text-[#0F172A]",
    },
    ...(canBookings
      ? [
          {
            label: "Patient Bookings",
            value: summary?.bookingsTotal ?? 0,
            helper: `${summary?.bookingsConfirmed ?? 0} confirmed · ${summary?.bookingsPending ?? 0} pending`,
            icon: CalendarRange,
            tone: "bg-teal-50 text-[#0F766E]",
          },
        ]
      : []),
    ...(canEnquiries
      ? [
          {
            label: "Enquiry Messages",
            value: summary?.enquiriesTotal ?? 0,
            helper: `${summary?.enquiriesResolved ?? 0} resolved · ${summary?.enquiriesNew ?? 0} new`,
            icon: Inbox,
            tone: "bg-sky-50 text-sky-700",
          },
        ]
      : []),
    ...(canLabs
      ? [
          {
            label: "Lab Requests",
            value: summary?.labsTotal ?? 0,
            helper: `${summary?.labsDelivered ?? 0} delivered`,
            icon: FlaskConical,
            tone: "bg-emerald-50 text-emerald-700",
          },
        ]
      : []),
  ];

  return (
    <section
      aria-labelledby="website-footfall-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
            OPERATIONS REGISTER · IST
          </p>
          <h2
            id="website-footfall-heading"
            className="mt-1 font-display text-xl font-extrabold text-[#0F172A]"
          >
            Website Footfall: Bookings &amp; Enquiries
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track website bookings, enquiry messages, and lab requests in IST and export filtered reports.
          </p>
        </div>

        <div ref={exportMenuRef} className="relative self-start lg:self-auto">
          <button
            type="button"
            disabled={Boolean(exportingFormat)}
            aria-haspopup="menu"
            aria-expanded={exportOpen}
            onClick={() => setExportOpen(v => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59] disabled:opacity-65"
          >
            {exportingFormat ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Download size={16} aria-hidden="true" />
            )}
            <span>
              {exportingFormat ? `Exporting ${exportingFormat.toUpperCase()}...` : "Export Report"}
            </span>
            <ChevronDown size={15} aria-hidden="true" />
          </button>

          {exportOpen && (
            <div
              role="menu"
              aria-label="Export report formats"
              className="absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExport("xlsx")}
                className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F8FAFC]"
              >
                <FileSpreadsheet size={18} className="mt-0.5 shrink-0 text-[#0F766E]" />
                <span>
                  <span className="block text-sm font-bold text-[#0F172A]">
                    Export as Excel (.xlsx)
                  </span>
                  <span className="block text-xs text-slate-500">
                    Multi-sheet workbook with summary
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExport("pdf")}
                className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F8FAFC]"
              >
                <FileText size={18} className="mt-0.5 shrink-0 text-[#DC2626]" />
                <span>
                  <span className="block text-sm font-bold text-[#0F172A]">Export as PDF (.pdf)</span>
                  <span className="block text-xs text-slate-500">Print-ready hospital report</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExport("csv")}
                className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F8FAFC]"
              >
                <Table2 size={18} className="mt-0.5 shrink-0 text-sky-700" />
                <span>
                  <span className="block text-sm font-bold text-[#0F172A]">Export as CSV (.csv)</span>
                  <span className="block text-xs text-slate-500">
                    Spreadsheet-compatible flat file
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExport("json")}
                className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F8FAFC]"
              >
                <FileCode2 size={18} className="mt-0.5 shrink-0 text-slate-600" />
                <span>
                  <span className="block text-sm font-bold text-[#0F172A]">Export as JSON (.json)</span>
                  <span className="block text-xs text-slate-500">Structured data backup</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Period Summary Strip */}
      <div
        className={`mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          summaryTiles.length === 4 ? "lg:grid-cols-4" : summaryTiles.length === 3 ? "lg:grid-cols-3" : ""
        }`}
      >
        {summaryTiles.map(tile => {
          const TileIcon = tile.icon;
          return (
            <div
              key={tile.label}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {tile.label}
                </span>
                <span className={`grid h-7 w-7 place-items-center rounded-lg ${tile.tone}`}>
                  <TileIcon size={14} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-numeric text-2xl font-extrabold text-[#0F172A]">
                {tile.value}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{tile.helper}</p>
            </div>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Dataset Segmented Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {permittedCount > 1 && (
              <button
                type="button"
                onClick={() => {
                  setDataset("all");
                  setStatusFilter("all");
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  effectiveDataset === "all"
                    ? "bg-[#0F172A] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                All
              </button>
            )}
            {canBookings && (
              <button
                type="button"
                onClick={() => {
                  setDataset("bookings");
                  setStatusFilter("all");
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  effectiveDataset === "bookings"
                    ? "bg-[#0F766E] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Bookings
              </button>
            )}
            {canEnquiries && (
              <button
                type="button"
                onClick={() => {
                  setDataset("enquiries");
                  setStatusFilter("all");
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  effectiveDataset === "enquiries"
                    ? "bg-[#0F766E] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Enquiries
              </button>
            )}
            {canLabs && (
              <button
                type="button"
                onClick={() => {
                  setDataset("labs");
                  setStatusFilter("all");
                  setDepartmentFilter("all");
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  effectiveDataset === "labs"
                    ? "bg-[#0F766E] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Lab Requests
              </button>
            )}
          </div>

          {/* Date-Range Quick Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_OPTIONS.map(option => (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setPreset(option.id);
                  setPage(1);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  preset === option.id
                    ? "border-[#0F766E] bg-teal-50 text-[#0F766E]"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              From (IST)
              <input
                type="date"
                value={fromDate}
                onChange={e => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              To (IST)
              <input
                type="date"
                value={toDate}
                onChange={e => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </label>
          </div>
        )}

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Search reference, patient name, phone, or department..."
              aria-label="Search website footfall records"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            {effectiveDataset !== "labs" && (data?.departments?.length ?? 0) > 0 && (
              <select
                aria-label="Filter by department"
                value={departmentFilter}
                onChange={e => {
                  setDepartmentFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="all">All Departments</option>
                {data?.departments.map(dept => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {statusOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void fetchFootfall()}
              disabled={loading}
              aria-label="Refresh website footfall"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E] disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? "animate-spin text-[#0F766E]" : ""} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {exportBanner && (
        <div
          role={exportBanner.kind === "error" ? "alert" : "status"}
          className={`mt-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium ${
            exportBanner.kind === "error"
              ? "border-red-200 bg-red-50 text-[#DC2626]"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <span>{exportBanner.text}</span>
          <button type="button" onClick={() => setExportBanner(null)} className="rounded p-1 hover:bg-black/5">
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </p>
      )}

      {/* Activity Table */}
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Reference
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Type
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Patient / Sender
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Department / Topic
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Date &amp; Time (IST)
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Source
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && !data ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                    <Loader2 size={20} className="mx-auto mb-2 animate-spin text-[#0F766E]" />
                    Loading website footfall records...
                  </td>
                </tr>
              ) : (data?.items.length ?? 0) === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-400">
                        <Activity size={18} aria-hidden="true" />
                      </span>
                      <p className="mt-2.5 text-sm font-bold text-[#0F172A]">
                        No matching footfall records
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Try expanding the IST date range or clearing the status and search filters.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                data?.items.map(item => {
                  const targetTab: TabTarget =
                    item.dataset === "bookings"
                      ? "bookings"
                      : item.dataset === "enquiries"
                        ? "enquiries"
                        : "lab-reports";
                  const statusStyle =
                    STATUS_BADGE_STYLES[item.status] || "border-slate-200 bg-slate-100 text-slate-700";

                  return (
                    <tr key={`${item.dataset}-${item.id}`} className="transition-colors hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-[#0F172A]">
                        {item.reference}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${DATASET_TYPE_BADGE[item.dataset]}`}
                        >
                          {item.typeLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0F172A]">{item.personName}</p>
                        <a
                          href={`tel:${item.phone}`}
                          className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                        >
                          <Phone size={11} aria-hidden="true" />
                          {item.phone}
                        </a>
                      </td>
                      <td className="max-w-[260px] px-4 py-3">
                        <p className="truncate font-medium text-[#0F172A]" title={item.topic}>
                          {item.topic}
                        </p>
                        {item.assignedStaffName !== "Unassigned" && (
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            Assigned: {item.assignedStaffName}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        {item.submittedIst}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-600">
                        {item.sourceLabel}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle}`}
                        >
                          {item.statusLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate(targetTab)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E]"
                        >
                          Open
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Note */}
        <div className="flex flex-col gap-2 border-t border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <div>
            Showing <strong className="text-[#0F172A]">{startRow}–{endRow}</strong> of{" "}
            <strong className="text-[#0F172A]">{totalCount}</strong> records
            {data?.truncated ? " (truncated at 5,000 rows per module)" : ""}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0F172A] hover:border-[#0F766E] disabled:opacity-45"
              >
                <ChevronLeft size={13} />
                Prev
              </button>
              <span className="px-2 font-semibold text-[#0F172A]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0F172A] hover:border-[#0F766E] disabled:opacity-45"
              >
                Next
                <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Website footfall tracks online and desk-logged requests in IST (Asia/Kolkata). Exports include only records permitted for your role.
      </p>
    </section>
  );
}
