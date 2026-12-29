"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ENQUIRY_STATUS_LABELS, ENQUIRY_TYPE_LABELS } from "@/lib/contactEnquiries";
import { ivfLabel } from "@/lib/ivf";
import type { Department, EnquiryMessage, EnquiryStatus, EnquiryType } from "@/types/adminSchema";
import PatientHistory from "./PatientHistory";
import type { PatientRequestHistory } from "@/types/adminSchema";

const PAGE_SIZE = 20;

const STATUS_BADGE_STYLES: Record<EnquiryStatus, string> = {
  new: "border-amber-200 bg-amber-50 text-amber-800",
  contacted: "border-teal-200 bg-teal-50 text-[#0F766E]",
  in_progress: "border-sky-200 bg-sky-50 text-sky-800",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  spam: "border-slate-200 bg-slate-100 text-slate-600",
};

const ENQUIRY_TYPE_ORDER: EnquiryType[] = [
  "general",
  "opd_appointment",
  "admission",
  "health_package",
  "insurance_tpa",
  "feedback",
  "hr_careers",
  "callback",
  "others",
];

const ENQUIRY_STATUS_ORDER: EnquiryStatus[] = ["new", "contacted", "in_progress", "resolved", "spam"];

const istDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function formatIstTimestamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return istDateFormatter
    .format(date)
    .replace(/\b(am|pm)\b/gi, match => match.toUpperCase());
}

function readableEnquiryType(entry: EnquiryMessage) {
  if (entry.enquiry_type === "callback" && entry.message === ivfLabel) {
    return ivfLabel;
  }
  if (entry.enquiry_type === "callback" && entry.message?.startsWith("Ayushman Bharat")) {
    return "Ayushman Bharat";
  }
  return ENQUIRY_TYPE_LABELS[entry.enquiry_type] ?? entry.enquiry_type;
}

export default function EnquiriesConsole({
  items,
  total,
  page,
  search,
  typeFilter,
  statusFilter,
  viewFilter,
  loading,
  departments,
  assignees,
  canManage,
  onSearchChange,
  onTypeFilterChange,
  onStatusFilterChange,
  onViewFilterChange,
  onPageChange,
  onRefresh,
  onRowUpdated,
  onRowDeleted,
}: {
  items: EnquiryMessage[];
  total: number;
  page: number;
  search: string;
  typeFilter: string;
  statusFilter: string;
  viewFilter: string;
  loading: boolean;
  departments: Department[];
  assignees: { id: string; full_name: string }[];
  canManage: boolean;
  onSearchChange: (value: string) => void;
  onTypeFilterChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onViewFilterChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
  onRowUpdated: (updated: EnquiryMessage) => void;
  onRowDeleted: (id: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const departmentMap = useMemo(
    () => new Map(departments.map(dept => [dept.id, dept.name])),
    [departments],
  );

  const selectedEnquiry = useMemo(
    () => (selectedId ? items.find(item => item.id === selectedId) ?? null : null),
    [items, selectedId],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startIndex = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(total, (page - 1) * PAGE_SIZE + items.length);

  async function handleInlineStatusChange(entry: EnquiryMessage, nextStatus: EnquiryStatus) {
    if (!canManage || nextStatus === entry.status) return;
    setActionError("");
    setBusyRowId(entry.id);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "enquiry.status_update",
          id: entry.id,
          status: nextStatus,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not update enquiry status.");
      }
      onRowUpdated(result as EnquiryMessage);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update enquiry status.");
    } finally {
      setBusyRowId(null);
    }
  }

  async function handleDelete(entry: EnquiryMessage) {
    if (!canManage) return;
    if (
      !window.confirm(
        `Delete enquiry ${entry.reference_code} from ${entry.sender_name}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setActionError("");
    setBusyRowId(entry.id);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "enquiry.delete",
          id: entry.id,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not delete enquiry.");
      }
      if (selectedId === entry.id) setSelectedId(null);
      onRowDeleted(entry.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete enquiry.");
    } finally {
      setBusyRowId(null);
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              ADMIN / ENQUIRY MSG
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#0F172A]">
              Enquiry Messages
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Review website contact messages, callback requests, and follow-up status.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh enquiries"
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A] transition hover:border-[#0F766E] hover:text-[#0F766E] disabled:opacity-60 lg:self-auto"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={event => onSearchChange(event.target.value)}
              placeholder="Search reference, name, phone, email, or message..."
              aria-label="Search enquiries"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
            <select
              aria-label="Filter by enquiry type"
              value={typeFilter}
              onChange={event => onTypeFilterChange(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none sm:w-48"
            >
              <option value="all">All Types</option>
              {ENQUIRY_TYPE_ORDER.map(type => (
                <option key={type} value={type}>
                  {ENQUIRY_TYPE_LABELS[type]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={event => onStatusFilterChange(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none sm:w-40"
            >
              <option value="all">All Statuses</option>
              {ENQUIRY_STATUS_ORDER.map(status => (
                <option key={status} value={status}>
                  {ENQUIRY_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <select
              aria-label="View"
              value={viewFilter}
              onChange={event => onViewFilterChange(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none sm:w-52"
            >
              <option value="all">All Requests</option>
              <option value="unique">Unique Patients (Latest)</option>
              <option value="duplicates">Possible Duplicates</option>
              <option value="returning">Returning Patients</option>
            </select>
          </div>
        </div>
      </section>

      {actionError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {actionError}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sender / Ref
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Contact
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Enquiry Type / Callback
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Submitted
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
                      <p className="font-bold text-[#0F172A]">{entry.sender_name}</p>
                      {entry.is_possible_duplicate ? (
                        <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Possible Duplicate
                        </span>
                      ) : (entry.repeat_count ?? 1) > 1 ? (
                        <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Repeat · {entry.repeat_count}
                        </span>
                      ) : null}
                      <p className="mt-0.5 font-mono text-xs text-slate-500">{entry.reference_code}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="space-y-1 text-xs">
                        {entry.sender_email && (
                          <p className="flex items-center gap-1.5 text-slate-600">
                            <Mail size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                            <span className="truncate max-w-[200px]">{entry.sender_email}</span>
                          </p>
                        )}
                        <a
                          href={`tel:${entry.sender_phone}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] hover:underline"
                        >
                          <Phone size={13} className="shrink-0" aria-hidden="true" />
                          {entry.sender_phone}
                        </a>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-flex items-center rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                        {readableEnquiryType(entry)}
                      </span>
                      <p className="mt-1 text-xs text-slate-500">
                        {entry.preferred_callback_time || "No callback preference"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs font-medium text-slate-600">
                      {formatIstTimestamp(entry.created_at)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <select
                        aria-label={`Status for ${entry.reference_code}`}
                        value={entry.status}
                        disabled={!canManage || isBusy}
                        onChange={event =>
                          void handleInlineStatusChange(entry, event.target.value as EnquiryStatus)
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 disabled:cursor-not-allowed disabled:opacity-70 ${badgeStyle}`}
                      >
                        {ENQUIRY_STATUS_ORDER.map(status => (
                          <option key={status} value={status} className="bg-white text-[#0F172A]">
                            {ENQUIRY_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`View enquiry ${entry.reference_code}`}
                          onClick={() => setSelectedId(entry.id)}
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition hover:border-[#0F766E] hover:text-[#0F766E]"
                        >
                          <Eye size={15} aria-hidden="true" />
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Delete enquiry ${entry.reference_code}`}
                            onClick={() => void handleDelete(entry)}
                            className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-[#DC2626] transition hover:bg-red-50 disabled:opacity-50"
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
              <Inbox size={20} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#0F172A]">
              {loading ? "Loading enquiry messages..." : "No enquiry messages found"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search or status filter, or refresh to check for new website submissions.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-600">
          <p>
            Showing <strong className="text-[#0F172A]">{startIndex}</strong>&ndash;
            <strong className="text-[#0F172A]">{endIndex}</strong> of{" "}
            <strong className="text-[#0F172A]">{total}</strong> results
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] transition hover:border-[#0F766E] disabled:opacity-45"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Prev
            </button>
            <span className="px-1 font-medium text-slate-500">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] transition hover:border-[#0F766E] disabled:opacity-45"
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {selectedEnquiry && (
        <EnquiryDetailModal
          entry={selectedEnquiry}
          departmentName={
            selectedEnquiry.department_id
              ? departmentMap.get(selectedEnquiry.department_id) ?? selectedEnquiry.department_id
              : "General"
          }
          assignees={assignees}
          canManage={canManage}
          onClose={() => setSelectedId(null)}
          onSaved={updated => {
            onRowUpdated(updated);
          }}
        />
      )}
    </div>
  );
}

function EnquiryDetailModal({
  entry,
  departmentName,
  assignees,
  canManage,
  onClose,
  onSaved,
}: {
  entry: EnquiryMessage;
  departmentName: string;
  assignees: { id: string; full_name: string }[];
  canManage: boolean;
  onClose: () => void;
  onSaved: (updated: EnquiryMessage) => void;
}) {
  const [status, setStatus] = useState<EnquiryStatus>(entry.status);
  const [assignedTo, setAssignedTo] = useState<string>(entry.assigned_to_staff_id ?? "");
  const [internalNotes, setInternalNotes] = useState<string>(entry.internal_notes ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [patientHistory, setPatientHistory] = useState<PatientRequestHistory>();
  const [patientHistoryLoading, setPatientHistoryLoading] = useState(!!entry.patient_id);
  const [patientHistoryError, setPatientHistoryError] = useState("");

  useEffect(() => {
    setStatus(entry.status);
    setAssignedTo(entry.assigned_to_staff_id ?? "");
    setInternalNotes(entry.internal_notes ?? "");
    setSaveError("");
    setSavedNotice(false);
  }, [entry]);

  useEffect(() => {
    if (!entry.patient_id) {
      setPatientHistory(undefined);
      setPatientHistoryError("");
      setPatientHistoryLoading(false);
      return;
    }
    setPatientHistory(undefined);
    setPatientHistoryError("");
    setPatientHistoryLoading(true);
    const params = new URLSearchParams({
      module: "patient_history",
      patient_id: entry.patient_id,
      current_id: entry.id,
      current_table: "enquiry_messages",
    });
    fetch(`/api/admin?${params}`)
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Patient history unavailable.");
        setPatientHistory(result as PatientRequestHistory);
      })
      .catch(() => setPatientHistoryError("Patient history unavailable."))
      .finally(() => setPatientHistoryLoading(false));
  }, [entry.id, entry.patient_id]);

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
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "enquiry.update",
          id: entry.id,
          status,
          assigned_to_staff_id: assignedTo || null,
          internal_notes: internalNotes,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not save enquiry updates.");
      }
      onSaved(result as EnquiryMessage);
      setSavedNotice(true);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save enquiry updates.");
    } finally {
      setSaving(false);
    }
  }

  const rawPayload = useMemo(
    () =>
      JSON.stringify(
        {
          reference_code: entry.reference_code,
          enquiry_type: entry.enquiry_type,
          sender_name: entry.sender_name,
          sender_phone: entry.sender_phone,
          sender_email: entry.sender_email,
          preferred_callback_time: entry.preferred_callback_time,
          department_id: entry.department_id,
          message: entry.message,
          dpdp_consent: entry.dpdp_consent,
          created_at: entry.created_at,
        },
        null,
        2,
      ),
    [entry],
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              ENQUIRY MESSAGE · {entry.reference_code}
            </p>
            <h3 id="enquiry-modal-title" className="mt-1 font-display text-xl font-extrabold text-[#0F172A]">
              {entry.sender_name}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close enquiry detail"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Full Name</p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">{entry.sender_name}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Email</p>
              <p className="mt-1 break-all text-sm text-[#0F172A]">
                {entry.sender_email || "Not provided"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Phone</p>
              <a
                href={`tel:${entry.sender_phone}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline"
              >
                <Phone size={14} aria-hidden="true" />
                {entry.sender_phone}
              </a>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Preferred Callback Time
              </p>
              <p className="mt-1 text-sm text-[#0F172A]">
                {entry.preferred_callback_time || "No preference"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Enquiry Type</p>
              <span className="mt-1 inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                {readableEnquiryType(entry)}
              </span>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Submitted (IST)
              </p>
              <p className="mt-1 text-sm text-[#0F172A]">{formatIstTimestamp(entry.created_at)}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Department</p>
              <p className="mt-1 text-sm font-medium text-[#0F172A]">{departmentName}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">DPDP Consent</p>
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

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Message</p>
            <div className="mt-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm leading-6 text-[#0F172A] whitespace-pre-wrap">
              {entry.message || "No additional message text provided."}
            </div>
          </div>

          <PatientHistory
            history={patientHistory}
            loading={patientHistoryLoading}
            error={patientHistoryError}
          />

          {canManage && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Status
                  <select
                    value={status}
                    onChange={event => {
                      setStatus(event.target.value as EnquiryStatus);
                      setSavedNotice(false);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  >
                    {ENQUIRY_STATUS_ORDER.map(item => (
                      <option key={item} value={item}>
                        {ENQUIRY_STATUS_LABELS[item]}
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
                        {staff.full_name}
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
                  placeholder="Add follow-up notes for desk coordination..."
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
