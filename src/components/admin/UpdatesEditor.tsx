"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  ExternalLink,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  EVENT_CATEGORIES,
  UPDATE_CATEGORIES,
  formatIstDateTime,
  fromIstDateTimeLocal,
  getCategoryLabel,
  getSectionGroupForCategory,
  slugifyText,
  toIstDateTimeLocal,
} from "@/lib/announcements";
import type { HospitalAnnouncement } from "@/types/adminSchema";

type DisplayState = "Active" | "Scheduled" | "Draft" | "Expired" | "Archived";

const STATE_STYLES: Record<DisplayState, string> = {
  Active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Scheduled: "border-blue-200 bg-blue-50 text-blue-800",
  Draft: "border-slate-200 bg-slate-100 text-slate-700",
  Expired: "border-amber-200 bg-amber-50 text-amber-800",
  Archived: "border-slate-200 bg-slate-100 text-slate-500",
};

function computeDisplayState(item: HospitalAnnouncement, nowMs: number): DisplayState {
  if (item.status === "draft") return "Draft";
  if (item.status === "archived") return "Archived";
  const startMs = item.starts_at ? Date.parse(item.starts_at) : null;
  const endMs = item.ends_at ? Date.parse(item.ends_at) : null;
  if (endMs !== null && Number.isFinite(endMs) && endMs <= nowMs) return "Expired";
  if (
    item.status === "scheduled" ||
    (startMs !== null && Number.isFinite(startMs) && startMs > nowMs)
  ) {
    return "Scheduled";
  }
  return "Active";
}

interface FormState {
  id: string;
  title: string;
  slug: string;
  slugTouched: boolean;
  category: string;
  priority: number;
  status: HospitalAnnouncement["status"];
  summary: string;
  body: string;
  venue: string;
  image_url: string;
  attachment_url: string;
  cta_label: string;
  cta_url: string;
  starts_at_local: string;
  ends_at_local: string;
  is_pinned: boolean;
  show_in_ticker: boolean;
}

const emptyForm = (): FormState => ({
  id: "",
  title: "",
  slug: "",
  slugTouched: false,
  category: "hospital_updates",
  priority: 0,
  status: "draft",
  summary: "",
  body: "",
  venue: "",
  image_url: "",
  attachment_url: "",
  cta_label: "",
  cta_url: "",
  starts_at_local: "",
  ends_at_local: "",
  is_pinned: false,
  show_in_ticker: true,
});

function formFromItem(item: HospitalAnnouncement): FormState {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    slugTouched: true,
    category: item.category || "hospital_updates",
    priority: Number.isFinite(item.priority) ? item.priority : 0,
    status: item.status,
    summary: item.summary || "",
    body: item.body || "",
    venue: item.venue || "",
    image_url: item.image_url || "",
    attachment_url: item.attachment_url || "",
    cta_label: item.cta_label || "",
    cta_url: item.cta_url || "",
    starts_at_local: toIstDateTimeLocal(item.starts_at),
    ends_at_local: toIstDateTimeLocal(item.ends_at),
    is_pinned: Boolean(item.is_pinned),
    show_in_ticker: Boolean(item.show_in_ticker),
  };
}

export default function UpdatesEditor({ publish }: { publish: boolean }) {
  const [items, setItems] = useState<HospitalAnnouncement[]>([]);
  const [canPublish, setCanPublish] = useState(publish);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/announcements", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load announcements.");
      setItems(Array.isArray(data.items) ? data.items : []);
      if (typeof data.canPublish === "boolean") setCanPublish(data.canPublish);
      setNowMs(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load announcements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  useEffect(() => {
    if (!modalOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [modalOpen]);

  const rowsWithState = useMemo(
    () => items.map((item) => ({ item, state: computeDisplayState(item, nowMs) })),
    [items, nowMs],
  );

  const counts = useMemo(() => {
    return {
      total: rowsWithState.length,
      active: rowsWithState.filter((r) => r.state === "Active").length,
      scheduled: rowsWithState.filter((r) => r.state === "Scheduled").length,
      draft: rowsWithState.filter((r) => r.state === "Draft").length,
    };
  }, [rowsWithState]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rowsWithState.filter(({ item, state }) => {
      if (statusFilter && state !== statusFilter) return false;
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (!q) return true;
      return [item.title, item.slug, item.summary, item.venue || "", getCategoryLabel(item.category)]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [rowsWithState, search, statusFilter, categoryFilter]);

  function openCreate() {
    setError("");
    setFeedback("");
    setForm(emptyForm());
    setModalOpen(true);
  }

  function openEdit(item: HospitalAnnouncement) {
    setError("");
    setFeedback("");
    setForm(formFromItem(item));
    setModalOpen(true);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const starts_at = fromIstDateTimeLocal(form.starts_at_local);
      const ends_at = fromIstDateTimeLocal(form.ends_at_local);
      if (form.starts_at_local && !starts_at) {
        throw new Error("Enter a valid Start date/time in IST.");
      }
      if (form.ends_at_local && !ends_at) {
        throw new Error("Enter a valid End date/time in IST.");
      }
      if (starts_at && ends_at && Date.parse(ends_at) <= Date.parse(starts_at)) {
        throw new Error("End date/time must be after Start date/time.");
      }

      const payload = {
        ...(form.id ? { id: form.id } : {}),
        title: form.title.trim(),
        slug: (form.slug || slugifyText(form.title)).trim(),
        category: form.category,
        priority: form.priority,
        status: form.status,
        summary: form.summary.trim(),
        body: form.body.trim(),
        venue: form.venue.trim() || null,
        image_url: form.image_url.trim() || null,
        attachment_url: form.attachment_url.trim() || null,
        cta_label: form.cta_label.trim(),
        cta_url: form.cta_url.trim(),
        starts_at,
        ends_at,
        is_pinned: form.is_pinned,
        show_in_ticker: form.show_in_ticker,
      };

      const response = await fetch("/api/admin/announcements", {
        method: form.id ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save announcement.");

      setItems(Array.isArray(data.items) ? data.items : []);
      setNowMs(Date.now());
      setModalOpen(false);
      setFeedback(form.id ? "Announcement updated." : "Announcement created.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save announcement.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: HospitalAnnouncement, nextStatus: HospitalAnnouncement["status"]) {
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const response = await fetch("/api/admin/announcements", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: item.id, status: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update status.");
      setItems(Array.isArray(data.items) ? data.items : []);
      setNowMs(Date.now());
      setFeedback(`Updated status to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item: HospitalAnnouncement) {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const response = await fetch(`/api/admin/announcements?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete announcement.");
      setItems(Array.isArray(data.items) ? data.items : []);
      setNowMs(Date.now());
      setFeedback("Announcement deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete announcement.");
    } finally {
      setSaving(false);
    }
  }

  const derivedSectionGroup = getSectionGroupForCategory(form.category);

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0F766E]">
            ADMIN / ANNOUNCEMENTS &amp; UPDATES
          </p>
          <h2 className="mt-1 text-xl font-bold text-[#0F172A]">
            Hospital Updates, Notices &amp; Events
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Publish public notices, urgent alerts, doctor availability updates, health camps, and recognitions in IST.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAnnouncements()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#115E59] disabled:opacity-50"
          >
            <Plus size={16} />
            New Announcement
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
            {loading ? "—" : counts.total}
          </dd>
        </div>
        <div className="rounded-xl border border-teal-100 bg-teal-50/70 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#0F766E]">Active</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-[#0F766E]">
            {loading ? "—" : counts.active}
          </dd>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-blue-700">Scheduled</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-blue-800">
            {loading ? "—" : counts.scheduled}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Draft</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-slate-700">
            {loading ? "—" : counts.draft}
          </dd>
        </div>
      </dl>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 md:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, slug, summary, or venue..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
        >
          <option value="">All Statuses</option>
          {(["Active", "Scheduled", "Draft", "Expired", "Archived"] as DisplayState[]).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
        >
          <option value="">All Categories</option>
          <optgroup label="Updates & Public Notices">
            {UPDATE_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Events, Camps & Achievements">
            {EVENT_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-[#DC2626]">
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-[#0F766E]">
          {feedback}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-8 text-center text-sm text-slate-500">
          Loading announcements from Supabase...
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center">
          <Megaphone className="mx-auto text-[#0F766E]" size={26} />
          <p className="mt-2 text-sm font-semibold text-[#0F172A]">
            {items.length === 0
              ? "No announcements created yet"
              : "No announcements match the current filters"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {items.length === 0
              ? "Create your first hospital update, urgent notice, or event announcement."
              : "Try clearing your search or status/category filters."}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {filteredRows.map(({ item, state }) => {
            const isEventsGroup = item.section_group === "events";
            const isUrgent = item.category === "important_alerts" || item.priority >= 2;
            return (
              <li key={item.id} className="p-4 hover:bg-slate-50/70">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATE_STYLES[state]}`}
                      >
                        {state}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          isEventsGroup
                            ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                            : "border-teal-200 bg-teal-50 text-[#0F766E]"
                        }`}
                      >
                        {isEventsGroup ? "Events" : "Updates"} · {getCategoryLabel(item.category)}
                      </span>
                      {isUrgent && (
                        <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-bold text-[#DC2626]">
                          Urgent
                        </span>
                      )}
                      {item.is_pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          <Pin size={11} /> Pinned
                        </span>
                      )}
                      {item.show_in_ticker && (
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                          Homepage Ticker
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-bold text-[#0F172A]">{item.title}</h3>
                    {item.summary && (
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{item.summary}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="font-mono">/{item.slug}</span>
                      {item.venue && <span>Venue: {item.venue}</span>}
                      {item.starts_at && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock size={12} /> Starts: {formatIstDateTime(item.starts_at)}
                        </span>
                      )}
                      {item.ends_at && <span>Ends: {formatIstDateTime(item.ends_at)}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {state === "Active" && (
                      <a
                        href={`/announcements/${encodeURIComponent(item.slug)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-100"
                      >
                        View Live <ExternalLink size={12} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E]"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    {canPublish && item.status !== "archived" && (
                      <button
                        type="button"
                        onClick={() =>
                          void toggleStatus(
                            item,
                            item.status === "published" ? "draft" : "published",
                          )
                        }
                        disabled={saving}
                        className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
                      >
                        {item.status === "published" ? "Unpublish" : "Publish"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteItem(item)}
                      disabled={saving || (item.status === "published" && !canPublish)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-modal-title"
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0F766E]">
                  ANNOUNCEMENTS &amp; UPDATES
                </p>
                <h3 id="announcement-modal-title" className="mt-0.5 text-lg font-bold text-[#0F172A]">
                  {form.id ? "Edit Announcement" : "New Announcement"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={submitForm} className="overflow-y-auto px-6 py-5 space-y-4">
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#DC2626]">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
                  Title *
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={form.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title,
                        slug: prev.slugTouched ? prev.slug : slugifyText(title),
                      }));
                    }}
                    placeholder="e.g., Free Cardiac & Diabetes Health Camp — Sunday"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  URL Slug *
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        slug: slugifyText(e.target.value),
                        slugTouched: true,
                      }))
                    }
                    placeholder="auto-generated-from-title"
                    className="rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="flex items-center justify-between">
                    <span>Category *</span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-[#0F766E]">
                      Section: {derivedSectionGroup === "events" ? "Events" : "Updates"}
                    </span>
                  </span>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        category: cat,
                        priority: cat === "important_alerts" && prev.priority === 0 ? 2 : prev.priority,
                      }));
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  >
                    <optgroup label="Updates & Public Notices">
                      {UPDATE_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Events, Camps & Achievements">
                      {EVENT_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  Priority
                  <select
                    value={form.priority}
                    onChange={(e) => setForm((prev) => ({ ...prev, priority: Number(e.target.value) }))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value={0}>Normal</option>
                    <option value={1}>Important</option>
                    <option value={2}>Urgent</option>
                  </select>
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  Status *
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as HospitalAnnouncement["status"],
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="draft">Draft</option>
                    <option value="scheduled" disabled={!canPublish}>
                      Scheduled {!canPublish ? "(requires publish permission)" : ""}
                    </option>
                    <option value="published" disabled={!canPublish}>
                      Published {!canPublish ? "(requires publish permission)" : ""}
                    </option>
                    <option value="archived">Archived</option>
                  </select>
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
                  Summary (Short Card Preview)
                  <input
                    type="text"
                    maxLength={400}
                    value={form.summary}
                    onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
                    placeholder="Concise 1–2 line summary displayed on announcement cards"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
                  Full Body Details
                  <textarea
                    rows={4}
                    maxLength={10000}
                    value={form.body}
                    onChange={(e) => setForm((prev) => ({ ...prev, body: e.target.value }))}
                    placeholder="Complete details, timings, instructions, or event schedule..."
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  Venue (Optional)
                  <input
                    type="text"
                    maxLength={240}
                    value={form.venue}
                    onChange={(e) => setForm((prev) => ({ ...prev, venue: e.target.value }))}
                    placeholder="e.g., Fatma Hospital Campus, NH-31, Purnea"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  Image URL (Optional)
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) => setForm((prev) => ({ ...prev, image_url: e.target.value }))}
                    placeholder="/images/... or https://..."
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
                  Attachment URL (PDF or Document, Optional)
                  <input
                    type="text"
                    value={form.attachment_url}
                    onChange={(e) => setForm((prev) => ({ ...prev, attachment_url: e.target.value }))}
                    placeholder="/documents/notice.pdf or https://..."
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  CTA Button Label (Optional)
                  <input
                    type="text"
                    maxLength={60}
                    value={form.cta_label}
                    onChange={(e) => setForm((prev) => ({ ...prev, cta_label: e.target.value }))}
                    placeholder="e.g., Book OPD Slot"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  CTA Link (Optional)
                  <input
                    type="text"
                    value={form.cta_url}
                    onChange={(e) => setForm((prev) => ({ ...prev, cta_url: e.target.value }))}
                    placeholder="/doctors or https://..."
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  Starts At (IST)
                  <input
                    type="datetime-local"
                    value={form.starts_at_local}
                    onChange={(e) => setForm((prev) => ({ ...prev, starts_at_local: e.target.value }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  Ends At (IST, Optional)
                  <input
                    type="datetime-local"
                    value={form.ends_at_local}
                    onChange={(e) => setForm((prev) => ({ ...prev, ends_at_local: e.target.value }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A]">
                  <input
                    type="checkbox"
                    checked={form.is_pinned}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_pinned: e.target.checked }))}
                    className="h-4 w-4 accent-[#0F766E]"
                  />
                  Pin to Top
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A]">
                  <input
                    type="checkbox"
                    checked={form.show_in_ticker}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, show_in_ticker: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#0F766E]"
                  />
                  Show in Homepage Ticker
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white hover:bg-[#115E59] disabled:opacity-50"
                >
                  {saving ? "Saving..." : form.id ? "Save Changes" : "Create Announcement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
