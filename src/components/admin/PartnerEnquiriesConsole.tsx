"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  GraduationCap,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  PARTNER_ENQUIRY_STATUSES,
  PARTNER_ENQUIRY_STATUS_LABELS,
} from "@/lib/partnerEnquiries";
import type { PartnerEnquiry, PartnerEnquiryStatus } from "@/types/adminSchema";

const PAGE_SIZE = 20;

const STATUS_BADGE_STYLES: Record<PartnerEnquiryStatus, string> = {
  new: "border-amber-200 bg-amber-50 text-amber-800",
  contacted: "border-teal-200 bg-teal-50 text-[#0F766E]",
  in_progress: "border-sky-200 bg-sky-50 text-sky-800",
  partnered: "border-emerald-200 bg-emerald-50 text-emerald-800",
  closed: "border-slate-200 bg-slate-100 text-slate-600",
  spam: "border-red-200 bg-red-50 text-[#DC2626]",
};

const istDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function formatIstTimestamp(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return istDateFormatter.format(date).replace(/\b(am|pm)\b/gi, match => match.toUpperCase());
}

function safeHttpHref(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

interface PartnerCounts {
  total: number;
  new: number;
  contacted: number;
  in_progress: number;
  partnered: number;
  closed: number;
  spam: number;
}

interface PartnerApiResponse {
  items: PartnerEnquiry[];
  total: number;
  page: number;
  pageSize: number;
  counts: PartnerCounts;
  assignees: { id: string; full_name: string; staff_code: string }[];
  error?: string;
}

export default function PartnerEnquiriesConsole({
  canManage,
  search,
  onSearchChange,
  refreshVersion,
  onSaved,
}: {
  canManage: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  refreshVersion: number;
  onSaved?: () => void;
}) {
  const [items, setItems] = useState<PartnerEnquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [counts, setCounts] = useState<PartnerCounts>({
    total: 0,
    new: 0,
    contacted: 0,
    in_progress: 0,
    partnered: 0,
    closed: 0,
    spam: 0,
  });
  const [assignees, setAssignees] = useState<{ id: string; full_name: string; staff_code: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadPartnerEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const response = await fetch(`/api/admin/partner-enquiries?${params.toString()}`, {
        cache: "no-store",
      });
      const result = (await response.json()) as PartnerApiResponse;
      if (!response.ok) {
        throw new Error(result.error || "Could not load partner enquiries.");
      }
      setItems(result.items || []);
      setTotal(result.total ?? 0);
      if (result.counts) setCounts(result.counts);
      setAssignees(result.assignees || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load partner enquiries.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadPartnerEnquiries();
  }, [loadPartnerEnquiries, refreshVersion]);

  const selectedEntry = useMemo(
    () => (selectedId ? items.find(item => item.id === selectedId) ?? null : null),
    [items, selectedId],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startIndex = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(total, (page - 1) * PAGE_SIZE + items.length);

  async function handleInlineStatusChange(entry: PartnerEnquiry, nextStatus: PartnerEnquiryStatus) {
    if (!canManage || nextStatus === entry.status) return;
    setError("");
    setBusyRowId(entry.id);
    try {
      const response = await fetch("/api/admin/partner-enquiries", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: entry.id, status: nextStatus }),
      });
      const result = (await response.json()) as PartnerEnquiry & { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Could not update partnership status.");
      }
      setItems(prev => prev.map(row => (row.id === entry.id ? result : row)));
      await loadPartnerEnquiries();
      onSaved?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update partnership status.");
    } finally {
      setBusyRowId(null);
    }
  }

  async function handleDelete(entry: PartnerEnquiry) {
    if (!canManage) return;
    if (
      !window.confirm(
        `Delete partnership enquiry ${entry.reference_code} from ${entry.institute_name}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setError("");
    setBusyRowId(entry.id);
    try {
      const response = await fetch(
        `/api/admin/partner-enquiries?id=${encodeURIComponent(entry.id)}`,
        { method: "DELETE" },
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Could not delete partner enquiry.");
      }
      if (selectedId === entry.id) setSelectedId(null);
      await loadPartnerEnquiries();
      onSaved?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete partner enquiry.");
    } finally {
      setBusyRowId(null);
    }
  }

  const summaryCards = [
    { label: "Total", value: counts.total, tone: "text-[#0F172A] bg-slate-100" },
    { label: "New", value: counts.new, tone: "text-amber-800 bg-amber-50" },
    { label: "Contacted", value: counts.contacted, tone: "text-[#0F766E] bg-teal-50" },
    { label: "In Progress", value: counts.in_progress, tone: "text-sky-800 bg-sky-50" },
    { label: "Partnered", value: counts.partnered, tone: "text-emerald-800 bg-emerald-50" },
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              ADMIN / PARTNER ENQUIRIES
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#0F172A]">
              Partner Enquiries
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Review college and institute requests for campus placement drives.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadPartnerEnquiries()}
            disabled={loading}
            aria-label="Refresh partner enquiries"
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E] disabled:opacity-60 lg:self-auto"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-[#0F766E]" : ""} aria-hidden="true" />
            Refresh
          </button>
        </div>

        {/* Status Summary Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {summaryCards.map(card => (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {card.label}
              </span>
              <span className={`rounded-lg px-2 py-0.5 font-numeric text-sm font-extrabold ${card.tone}`}>
                {card.value}
              </span>
            </div>
          ))}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={event => {
                onSearchChange(event.target.value);
                setPage(1);
              }}
              placeholder="Search institute, reference, TPO, contact person, email, or phone..."
              aria-label="Search partner enquiries"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <select
            aria-label="Filter by partnership status"
            value={statusFilter}
            onChange={event => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none sm:w-44"
          >
            <option value="all">All Statuses</option>
            {PARTNER_ENQUIRY_STATUSES.map(status => (
              <option key={status} value={status}>
                {PARTNER_ENQUIRY_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Institute / Ref
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Submitted By
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  TPO &amp; Placement
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Official Contact
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Submitted (IST)
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map(entry => {
                const isBusy = busyRowId === entry.id;
                const badgeStyle = STATUS_BADGE_STYLES[entry.status] ?? STATUS_BADGE_STYLES.new;
                return (
                  <tr key={entry.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-bold text-[#0F172A]">{entry.institute_name}</p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">{entry.reference_code}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-[#0F172A]">{entry.contact_person_name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{entry.contact_designation}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-[#0F172A]">{entry.tpo_name}</p>
                      <a
                        href={`tel:${entry.placement_cell_phone}`}
                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
                      >
                        <Phone size={12} className="shrink-0" aria-hidden="true" />
                        {entry.placement_cell_phone}
                      </a>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="space-y-1 text-xs">
                        <a
                          href={`tel:${entry.official_phone}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] hover:underline"
                        >
                          <Phone size={12} className="shrink-0" aria-hidden="true" />
                          {entry.official_phone}
                        </a>
                        <a
                          href={`mailto:${entry.official_email}`}
                          className="flex items-center gap-1.5 text-slate-600 hover:text-[#0F766E] hover:underline"
                        >
                          <Mail size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                          <span className="max-w-[200px] truncate">{entry.official_email}</span>
                        </a>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs font-medium text-slate-600">
                      {formatIstTimestamp(entry.created_at)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <select
                        aria-label={`Status for ${entry.reference_code}`}
                        value={entry.status}
                        disabled={!canManage || isBusy}
                        onChange={event =>
                          void handleInlineStatusChange(entry, event.target.value as PartnerEnquiryStatus)
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 disabled:cursor-not-allowed disabled:opacity-70 ${badgeStyle}`}
                      >
                        {PARTNER_ENQUIRY_STATUSES.map(status => (
                          <option key={status} value={status} className="bg-white text-[#0F172A]">
                            {PARTNER_ENQUIRY_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-top">
                      <div className="flex flex-nowrap items-center justify-end gap-2 whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`View partner enquiry ${entry.reference_code}`}
                          onClick={() => setSelectedId(entry.id)}
                          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition hover:border-[#0F766E] hover:text-[#0F766E]"
                        >
                          <Eye size={15} aria-hidden="true" />
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Delete partner enquiry ${entry.reference_code}`}
                            onClick={() => void handleDelete(entry)}
                            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-[#DC2626] transition hover:bg-red-50 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 size={15} aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-teal-50 text-[#0F766E]">
              <GraduationCap size={20} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#0F172A]">
              {loading ? "Loading partner enquiries..." : "No partner enquiries found"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              College and institute placement drive partnership requests will appear here.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-600">
          <p>
            Showing <strong className="text-[#0F172A]">{startIndex}</strong>&ndash;
            <strong className="text-[#0F172A]">{endIndex}</strong> of{" "}
            <strong className="text-[#0F172A]">{total}</strong> results
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] transition hover:border-[#0F766E] disabled:opacity-45"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Prev
            </button>
            <span className="px-2 font-medium text-slate-700">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] transition hover:border-[#0F766E] disabled:opacity-45"
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {selectedEntry && (
        <PartnerEnquiryDetailModal
          entry={selectedEntry}
          assignees={assignees}
          canManage={canManage}
          onClose={() => setSelectedId(null)}
          onSaved={updated => {
            setItems(prev => prev.map(row => (row.id === updated.id ? updated : row)));
            void loadPartnerEnquiries();
            onSaved?.();
          }}
        />
      )}
    </div>
  );
}

function PartnerEnquiryDetailModal({
  entry,
  assignees,
  canManage,
  onClose,
  onSaved,
}: {
  entry: PartnerEnquiry;
  assignees: { id: string; full_name: string; staff_code: string }[];
  canManage: boolean;
  onClose: () => void;
  onSaved: (updated: PartnerEnquiry) => void;
}) {
  const [status, setStatus] = useState<PartnerEnquiryStatus>(entry.status);
  const [assignedTo, setAssignedTo] = useState(entry.assigned_to_staff_id ?? "");
  const [internalNotes, setInternalNotes] = useState(entry.internal_notes ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setStatus(entry.status);
    setAssignedTo(entry.assigned_to_staff_id ?? "");
    setInternalNotes(entry.internal_notes ?? "");
    setSaveError("");
    setSavedNotice(false);
  }, [entry]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSave() {
    if (!canManage || saving) return;
    setSaving(true);
    setSaveError("");
    setSavedNotice(false);
    try {
      const response = await fetch("/api/admin/partner-enquiries", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: entry.id,
          status,
          assigned_to_staff_id: assignedTo || null,
          internal_notes: internalNotes,
        }),
      });
      const result = (await response.json()) as PartnerEnquiry & { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Could not save partner enquiry updates.");
      }
      setSavedNotice(true);
      onSaved(result);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Could not save partner enquiry updates.");
    } finally {
      setSaving(false);
    }
  }

  const websiteHref = safeHttpHref(entry.official_website);
  const rawPayload = JSON.stringify(
    {
      reference_code: entry.reference_code,
      institute_name: entry.institute_name,
      contact_person_name: entry.contact_person_name,
      contact_designation: entry.contact_designation,
      official_phone: entry.official_phone,
      official_email: entry.official_email,
      institute_address: entry.institute_address,
      official_website: entry.official_website,
      placement_cell_phone: entry.placement_cell_phone,
      tpo_name: entry.tpo_name,
      dpdp_consent: entry.dpdp_consent,
      created_at: entry.created_at,
    },
    null,
    2,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              PARTNER ENQUIRY · {entry.reference_code}
            </p>
            <h3 id="partner-detail-title" className="mt-1 font-display text-xl font-extrabold text-[#0F172A]">
              {entry.institute_name}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close partner enquiry details"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Institute Name
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">{entry.institute_name}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Submitted (IST)
              </p>
              <p className="mt-1 text-sm text-[#0F172A]">{formatIstTimestamp(entry.created_at)}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Filled By
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">{entry.contact_person_name}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Designation
              </p>
              <p className="mt-1 text-sm text-[#0F172A]">{entry.contact_designation}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Official Contact No.
              </p>
              <a
                href={`tel:${entry.official_phone}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
              >
                <Phone size={13} aria-hidden="true" />
                {entry.official_phone}
              </a>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Official Email
              </p>
              <a
                href={`mailto:${entry.official_email}`}
                className="mt-1 inline-flex items-center gap-1.5 break-all text-sm font-medium text-[#0F766E] hover:underline"
              >
                <Mail size={13} aria-hidden="true" />
                {entry.official_email}
              </a>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Placement Cell Contact No.
              </p>
              <a
                href={`tel:${entry.placement_cell_phone}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
              >
                <Phone size={13} aria-hidden="true" />
                {entry.placement_cell_phone}
              </a>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                TPO Name
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">{entry.tpo_name}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Official Institute Address
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-[#0F172A]">
                {entry.institute_address}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Official Website
              </p>
              {websiteHref ? (
                <a
                  href={websiteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 break-all text-sm font-semibold text-[#0F766E] hover:underline"
                >
                  {websiteHref}
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-1 text-sm text-slate-500">Not provided</p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                DPDP Consent
              </p>
              <span
                className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  entry.dpdp_consent
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {entry.dpdp_consent ? (
                  <>
                    Consented <Check size={12} aria-hidden="true" />
                  </>
                ) : (
                  "Not recorded"
                )}
              </span>
            </div>
          </div>

          {canManage && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Status
                  <select
                    value={status}
                    onChange={event => {
                      setStatus(event.target.value as PartnerEnquiryStatus);
                      setSavedNotice(false);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  >
                    {PARTNER_ENQUIRY_STATUSES.map(item => (
                      <option key={item} value={item}>
                        {PARTNER_ENQUIRY_STATUS_LABELS[item]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Assigned Staff
                  <select
                    value={assignedTo}
                    onChange={event => {
                      setAssignedTo(event.target.value);
                      setSavedNotice(false);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {assignees.map(staff => (
                      <option key={staff.id} value={staff.id}>
                        {staff.full_name} ({staff.staff_code})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="grid gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Internal Notes
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={event => {
                    setInternalNotes(event.target.value);
                    setSavedNotice(false);
                  }}
                  placeholder="Record campus drive discussion notes, follow-up dates, or coordination remarks..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-normal text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </label>

              {saveError && (
                <p role="alert" className="text-sm font-medium text-[#DC2626]">
                  {saveError}
                </p>
              )}
              {savedNotice && (
                <p role="status" className="text-sm font-semibold text-[#0F766E]">
                  Updates saved.
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59] disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                  {saving ? "Saving..." : "Save Updates"}
                </button>
              </div>
            </div>
          )}

          <details className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs text-slate-600">
            <summary className="cursor-pointer font-semibold text-[#0F172A]">
              Raw submitted payload
            </summary>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-[11px] leading-5 text-slate-700">
              {rawPayload}
            </pre>
          </details>
        </div>
      </div>
    </div>
  );
}
