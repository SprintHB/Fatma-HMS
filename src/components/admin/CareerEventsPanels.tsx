"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, ExternalLink, Pencil, Trash2, X } from "lucide-react";
import {
  formatIstDate,
  formatIstDateTime,
  fromIstDateTimeLocal,
  slugifyText,
  toIstDateTimeLocal,
  toIstYmd,
} from "@/lib/announcements";
import type { CareerOpening, HospitalEvent } from "@/types/adminSchema";

const CAREER_CATEGORIES = [
  "Medical & Doctors",
  "Nursing & ICU",
  "Diagnostics & Lab",
  "Hospital Operations & TPA",
] as const;

const EVENT_TYPES: { value: HospitalEvent["event_type"]; label: string }[] = [
  { value: "health_camp", label: "Health Camp" },
  { value: "eye_camp", label: "Eye Camp" },
  { value: "awareness", label: "Awareness Program" },
  { value: "announcement", label: "Event Notice" },
  { value: "award", label: "Award / Recognition" },
];

export function CareerOpeningsPanel({
  careers,
  onSaved,
}: {
  careers: CareerOpening[];
  onSaved: () => void;
}) {
  const [editingId, setEditingId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<string>(CAREER_CATEGORIES[0]);
  const [departmentName, setDepartmentName] = useState("");
  const [qualification, setQualification] = useState("");
  const [experienceRange, setExperienceRange] = useState("");
  const [shiftType, setShiftType] = useState("Rotational Shifts");
  const [location, setLocation] = useState("NH-31, Purnea, Bihar");
  const [summary, setSummary] = useState("");
  const [responsibilitiesText, setResponsibilitiesText] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [applicationUrl, setApplicationUrl] = useState("");
  const [applicationStartDate, setApplicationStartDate] = useState("");
  const [applicationDeadlineDate, setApplicationDeadlineDate] = useState("");
  const [showInTicker, setShowInTicker] = useState(true);
  const [status, setStatus] = useState<CareerOpening["status"]>("open");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function resetForm() {
    setEditingId("");
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setCategory(CAREER_CATEGORIES[0]);
    setDepartmentName("");
    setQualification("");
    setExperienceRange("");
    setShiftType("Rotational Shifts");
    setLocation("NH-31, Purnea, Bihar");
    setSummary("");
    setResponsibilitiesText("");
    setEligibility("");
    setApplicationUrl("");
    setApplicationStartDate("");
    setApplicationDeadlineDate("");
    setShowInTicker(true);
    setStatus("open");
  }

  function startEdit(opening: CareerOpening) {
    setError("");
    setFeedback("");
    setEditingId(opening.id);
    setTitle(opening.title);
    setSlug(opening.slug || opening.id);
    setSlugTouched(true);
    setCategory(opening.category || CAREER_CATEGORIES[0]);
    setDepartmentName(opening.department_name || "");
    setQualification(opening.qualification || "");
    setExperienceRange(opening.experience_range || "");
    setShiftType(opening.shift_type || "");
    setLocation(opening.location || "NH-31, Purnea, Bihar");
    setSummary(opening.summary || "");
    setResponsibilitiesText(
      Array.isArray(opening.responsibilities) ? opening.responsibilities.join("\n") : "",
    );
    setEligibility(opening.eligibility || "");
    setApplicationUrl(opening.application_url || "");
    setApplicationStartDate(opening.application_start_date || "");
    setApplicationDeadlineDate(toIstYmd(opening.application_deadline) || "");
    setShowInTicker(opening.show_in_ticker !== false);
    setStatus(opening.status);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setFeedback("");
    if (
      applicationStartDate &&
      applicationDeadlineDate &&
      applicationDeadlineDate < applicationStartDate
    ) {
      setError("Form Closing Date must be on or after the Form Opening Date.");
      return;
    }
    if (applicationUrl.trim()) {
      try {
        const parsed = new URL(applicationUrl.trim());
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          setError("Google Form / Apply Link must start with https:// or http://.");
          return;
        }
      } catch {
        setError("Enter a valid Google Form / Apply URL (e.g., https://docs.google.com/forms/...).");
        return;
      }
    }

    setPending(true);
    try {
      const responsibilities = responsibilitiesText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "career.upsert",
          ...(editingId ? { id: editingId } : {}),
          slug: (slug || slugifyText(title)).trim(),
          title: title.trim(),
          category: category.trim(),
          department_name: departmentName.trim(),
          qualification: qualification.trim(),
          experience_range: experienceRange.trim(),
          shift_type: shiftType.trim(),
          location: location.trim(),
          summary: summary.trim(),
          responsibilities,
          eligibility: eligibility.trim(),
          application_url: applicationUrl.trim() || null,
          application_start_date: applicationStartDate || null,
          application_deadline: applicationDeadlineDate || null,
          show_in_ticker: showInTicker,
          status,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save career opening.");
      setFeedback(editingId ? "Career opening updated." : "Career opening saved.");
      resetForm();
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save career opening.");
    } finally {
      setPending(false);
    }
  }

  async function toggleStatus(opening: CareerOpening) {
    setError("");
    setFeedback("");
    setPending(true);
    const nextStatus: CareerOpening["status"] = opening.status === "open" ? "closed" : "open";
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "career.upsert",
          id: opening.id,
          status: nextStatus,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update status.");
      setFeedback(`Updated "${opening.title}" to ${nextStatus}.`);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setPending(false);
    }
  }

  async function removeOpening(opening: CareerOpening) {
    if (!window.confirm(`Delete "${opening.title}"? Existing applications prevent deletion.`)) {
      return;
    }
    setError("");
    setFeedback("");
    setPending(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "career.delete", id: opening.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete career opening.");
      if (editingId === opening.id) resetForm();
      setFeedback("Career opening deleted.");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete career opening.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0F766E]">
              CAREER OPENINGS MANAGER
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-[#0F172A]">
              {editingId ? `Edit Opening: ${title}` : "Add New Career Opening"}
            </h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <X size={14} /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
            Role Title *
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (!slugTouched) setSlug(slugifyText(nextTitle));
              }}
              placeholder="e.g., Staff Nurse – ICU / NICU"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            URL Slug (auto-generated)
            <input
              type="text"
              value={slug}
              readOnly={Boolean(editingId)}
              onChange={(e) => {
                setSlug(slugifyText(e.target.value));
                setSlugTouched(true);
              }}
              placeholder="staff-nurse-icu-nicu"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Category *
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              {CAREER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Department *
            <input
              type="text"
              required
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              placeholder="e.g., ICU & NICU"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Qualification *
            <input
              type="text"
              required
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              placeholder="e.g., GNM / B.Sc Nursing with BNRCC registration"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Experience *
            <input
              type="text"
              required
              value={experienceRange}
              onChange={(e) => setExperienceRange(e.target.value)}
              placeholder="e.g., 1–4 yrs"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Shift *
            <input
              type="text"
              required
              value={shiftType}
              onChange={(e) => setShiftType(e.target.value)}
              placeholder="e.g., Rotational Shifts"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Location *
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
            Google Form / Apply Link
            <input
              type="url"
              value={applicationUrl}
              onChange={(e) => setApplicationUrl(e.target.value)}
              placeholder="https://docs.google.com/forms/d/e/.../viewform or https://forms.gle/..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
            <span className="text-[11px] font-normal text-slate-500">
              Candidates clicking Apply Now on /careers are redirected to this Google Form in a new tab.
            </span>
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Form Opening Date (IST)
            <input
              type="date"
              value={applicationStartDate}
              onChange={(e) => setApplicationStartDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Form Closing Date / Deadline (IST)
            <input
              type="date"
              value={applicationDeadlineDate}
              onChange={(e) => setApplicationDeadlineDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Status *
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CareerOpening["status"])}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="draft">Draft</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="archived">Archived</option>
            </select>
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
            Role Summary *
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief overview of the clinical or operational role..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
            Eligibility Criteria
            <textarea
              rows={2}
              value={eligibility}
              onChange={(e) => setEligibility(e.target.value)}
              placeholder="e.g., B.Sc Nursing / GNM with valid BNRCC registration; freshers & experienced may apply."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
            Key Requirements / Responsibilities (One bullet point per line)
            <textarea
              rows={4}
              value={responsibilitiesText}
              onChange={(e) => setResponsibilitiesText(e.target.value)}
              placeholder={"Monitor critical-care patients and administer prescribed medications.\nCoordinate timely handovers with ICU/NICU consultants.\nMaintain accurate clinical charts and infection control protocols."}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A]">
          <input
            type="checkbox"
            checked={showInTicker}
            onChange={(e) => setShowInTicker(e.target.checked)}
            className="h-4 w-4 accent-[#0F766E]"
          />
          Show as Hiring Alert in Homepage Ticker
        </label>

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-[#DC2626]">
            {error}
          </p>
        )}
        {feedback && (
          <p role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-medium text-[#0F766E]">
            {feedback}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white hover:bg-[#115E59] disabled:opacity-50"
          >
            {pending ? "Saving..." : editingId ? "Update Opening" : "Save Opening"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Title</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Category</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Open → Close Dates (IST)</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Apply Link</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Ticker</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Status</th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {careers.map((opening) => {
                const startText = opening.application_start_date
                  ? formatIstDate(opening.application_start_date)
                  : "Immediate";
                const endText = opening.application_deadline
                  ? formatIstDate(opening.application_deadline)
                  : "Ongoing";
                return (
                  <tr key={opening.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0F172A]">{opening.title}</p>
                      <p className="text-xs text-slate-500">{opening.department_name}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{opening.category}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {startText} → {endText}
                    </td>
                    <td className="px-4 py-3">
                      {opening.application_url ? (
                        <a
                          href={opening.application_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-100"
                        >
                          Google Form <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Not set</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          opening.show_in_ticker !== false
                            ? "bg-teal-50 text-[#0F766E]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {opening.show_in_ticker !== false ? "On" : "Off"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          opening.status === "open"
                            ? "bg-emerald-50 text-emerald-800"
                            : opening.status === "draft"
                              ? "bg-slate-100 text-slate-700"
                              : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {opening.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(opening)}
                          disabled={pending}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E]"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleStatus(opening)}
                          disabled={pending}
                          className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
                        >
                          {opening.status === "open" ? "Close" : "Open"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeOpening(opening)}
                          disabled={pending}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {careers.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-500">No career openings found.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function EventsPanel({
  events,
  canPublish,
  onSaved,
}: {
  events: HospitalEvent[];
  canPublish: boolean;
  onSaved: () => void;
}) {
  const [editingId, setEditingId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [eventType, setEventType] = useState<HospitalEvent["event_type"]>("health_camp");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("Fatma Hospital Campus, NH-31, Purnea");
  const [startsAtLocal, setStartsAtLocal] = useState("");
  const [endsAtLocal, setEndsAtLocal] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [showInTicker, setShowInTicker] = useState(true);
  const [isPinned, setIsPinned] = useState(false);
  const [status, setStatus] = useState<HospitalEvent["status"]>("draft");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function resetForm() {
    setEditingId("");
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setEventType("health_camp");
    setSummary("");
    setDescription("");
    setVenue("Fatma Hospital Campus, NH-31, Purnea");
    setStartsAtLocal("");
    setEndsAtLocal("");
    setBannerImageUrl("");
    setCtaLabel("");
    setCtaUrl("");
    setShowInTicker(true);
    setIsPinned(false);
    setStatus("draft");
  }

  function startEdit(evt: HospitalEvent) {
    setError("");
    setFeedback("");
    setEditingId(evt.id);
    setTitle(evt.title);
    setSlug(evt.slug || evt.id);
    setSlugTouched(true);
    setEventType(evt.event_type);
    setSummary(evt.summary || "");
    setDescription(evt.description || "");
    setVenue(evt.venue || "");
    setStartsAtLocal(toIstDateTimeLocal(evt.starts_at));
    setEndsAtLocal(toIstDateTimeLocal(evt.ends_at));
    setBannerImageUrl(evt.banner_image_url || "");
    setCtaLabel(evt.cta_label || "");
    setCtaUrl(evt.cta_url || "");
    setShowInTicker(evt.show_in_ticker !== false);
    setIsPinned(Boolean(evt.is_pinned || evt.is_featured));
    setStatus(evt.status);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const starts_at = fromIstDateTimeLocal(startsAtLocal);
    const ends_at = fromIstDateTimeLocal(endsAtLocal);
    if (!starts_at || !ends_at) {
      setError("Please select valid Start and End date/times in IST.");
      return;
    }
    if (Date.parse(ends_at) <= Date.parse(starts_at)) {
      setError("Event end date/time must be after start date/time.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "event.upsert",
          ...(editingId ? { id: editingId } : {}),
          slug: (slug || slugifyText(title)).trim(),
          title: title.trim(),
          event_type: eventType,
          summary: summary.trim(),
          description: description.trim(),
          venue: venue.trim(),
          starts_at,
          ends_at,
          banner_image_url: bannerImageUrl.trim(),
          cta_label: ctaLabel.trim(),
          cta_url: ctaUrl.trim(),
          show_in_ticker: showInTicker,
          is_pinned: isPinned,
          is_featured: isPinned,
          status,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save event.");
      setFeedback(editingId ? "Event updated." : "Event saved.");
      resetForm();
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save event.");
    } finally {
      setPending(false);
    }
  }

  async function removeEvent(evt: HospitalEvent) {
    if (!window.confirm(`Delete event "${evt.title}"?`)) return;
    setError("");
    setFeedback("");
    setPending(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "event.delete", id: evt.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete event.");
      if (editingId === evt.id) resetForm();
      setFeedback("Event deleted.");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete event.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0F766E]">
              HOSPITAL EVENTS &amp; HEALTH CAMPS
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-[#0F172A]">
              {editingId ? `Edit Event: ${title}` : "Create New Event or Health Camp"}
            </h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <X size={14} /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
            Event Title *
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (!slugTouched) setSlug(slugifyText(nextTitle));
              }}
              placeholder="e.g., Free Mega Eye & Cataract Screening Camp"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            URL Slug (auto-generated)
            <input
              type="text"
              value={slug}
              readOnly={Boolean(editingId)}
              onChange={(e) => {
                setSlug(slugifyText(e.target.value));
                setSlugTouched(true);
              }}
              placeholder="free-mega-eye-camp"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Event Type *
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as HospitalEvent["event_type"])}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              {EVENT_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Venue
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Status *
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as HospitalEvent["status"])}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="draft">Draft</option>
              <option value="published" disabled={!canPublish}>
                Published {!canPublish ? "(requires publish permission)" : ""}
              </option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Starts At (IST) *
            <input
              type="datetime-local"
              required
              value={startsAtLocal}
              onChange={(e) => setStartsAtLocal(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Ends At (IST) *
            <input
              type="datetime-local"
              required
              value={endsAtLocal}
              onChange={(e) => setEndsAtLocal(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Banner Image URL (Optional)
            <input
              type="text"
              value={bannerImageUrl}
              onChange={(e) => setBannerImageUrl(e.target.value)}
              placeholder="/images/... or https://..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
            Short Summary *
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise summary for cards and ticker..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
            Full Event Description *
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Schedule, doctors attending, eligibility, and registration instructions..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            CTA Label (Optional)
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="e.g., Register / Contact"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
            CTA Link (Optional)
            <input
              type="text"
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              placeholder="/contact or https://..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A]">
            <input
              type="checkbox"
              checked={showInTicker}
              onChange={(e) => setShowInTicker(e.target.checked)}
              className="h-4 w-4 accent-[#0F766E]"
            />
            Show in Homepage Ticker
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A]">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 accent-[#0F766E]"
            />
            Pin / Feature Event
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-[#DC2626]">
            {error}
          </p>
        )}
        {feedback && (
          <p role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-medium text-[#0F766E]">
            {feedback}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-bold text-white hover:bg-[#115E59] disabled:opacity-50"
          >
            {pending ? "Saving..." : editingId ? "Update Event" : "Save Event"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Title</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Type &amp; Venue</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Schedule (IST)</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Ticker</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Status</th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0F172A]">{evt.title}</p>
                    <p className="font-mono text-xs text-slate-500">/{evt.slug}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <p className="capitalize">{evt.event_type.replace(/_/g, " ")}</p>
                    {evt.venue && <p className="text-xs text-slate-500">{evt.venue}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={12} className="text-[#0F766E]" />
                      {formatIstDateTime(evt.starts_at)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        evt.show_in_ticker !== false
                          ? "bg-teal-50 text-[#0F766E]"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {evt.show_in_ticker !== false ? "On" : "Off"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        evt.status === "published"
                          ? "bg-emerald-50 text-emerald-800"
                          : evt.status === "draft"
                            ? "bg-slate-100 text-slate-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {evt.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {evt.status === "published" && (
                        <a
                          href={`/announcements/${encodeURIComponent(evt.slug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-100"
                        >
                          View Live <ExternalLink size={11} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(evt)}
                        disabled={pending}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E]"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeEvent(evt)}
                        disabled={pending}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {events.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-500">No events found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
