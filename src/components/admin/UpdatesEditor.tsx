"use client";
import { Plus } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import {
  blank,
  awardCategory,
  awardDefaults,
  instant,
  active,
  categories,
  priorities,
  type Announcement,
} from "@/lib/announcements";
import AwardFields from "./AwardFields";
import { AnnouncementCard } from "../AnnouncementViews";

const api = "/api/admin/announcements";
const input =
  "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 font-normal";
const button =
  "rounded-lg border border-teal-700 px-3 py-2 font-semibold text-teal-800 disabled:opacity-50";
const fields = [
  ["title", "Announcement title", 120],
  ["summary", "Short summary", 240],
  ["description", "Detailed description", 5000],
  ["start", "Start (IST)", 16],
  ["expiry", "Expiry (IST)", 16],
  ["label", "CTA label", 40],
  ["href", "CTA destination (/path or https://)", 2048],
] as const;

const styles = {
  Active: "bg-teal-50 text-teal-800",
  Scheduled: "bg-blue-50 text-blue-800",
  Draft: "bg-slate-100 text-slate-700",
  Expired: "bg-amber-50 text-amber-900",
  Archived: "bg-slate-100 text-slate-600",
};
function stateOf(item: Announcement, now: number): keyof typeof styles {
  if (item.status === "draft") return "Draft";
  if (item.status === "archived") return "Archived";
  if (instant(item.start) > now) return "Scheduled";
  return active([item], now).length ? "Active" : "Expired";
}
const date = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
function format(value: string) {
  return value ? date.format(instant(value)) + " IST" : "—";
}

export default function UpdatesEditor({ publish }: { publish: boolean }) {
  const [items, setItems] = useState<Announcement[]>([]);
  const [a, set] = useState<Announcement>(blank);
  const [loaded, setLoaded] = useState(false);
  const [busy, wait] = useState(true);
  const [message, say] = useState("");
  const [preview, show] = useState(false);
  const [file, attach] = useState<File>();
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const src = URL.createObjectURL(
      file.slice(0, file.size, "application/octet-stream"),
    );
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(api, { signal: controller.signal })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw Error(data.error);
        setItems(data);
        setLoaded(true);
      })
      .catch((e) => {
        if (!controller.signal.aborted) say(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) wait(false);
      });
    return () => controller.abort();
  }, []);
  function edit(item: Announcement) {
    changeView(true);
    set(item);
    attach(undefined);
    show(false);
    say("");
  }
  async function save(status: Announcement["status"], target = a) {
    wait(true);
    say("");
    const form = new FormData();
    form.set("item", JSON.stringify({ ...target, status }));
    if (editing && file) form.set("file", file);
    try {
      const r = await fetch(api, { method: "POST", body: form });
      const data = await r.json();
      if (!r.ok) {
        say(data.error);
        return;
      }
      setItems(data);
      setLoaded(true);
      setNow(Date.now());
      changeView(false);
      attach(undefined);
      say("Saved as " + status + ".");
    } catch {
      say("Could not save. Reload and check the record.");
    } finally {
      wait(false);
    }
  }
  const [editing, open] = useState(false);
  const [query, search] = useState("");
  const [status, filterStatus] = useState("");
  const [category, filterCategory] = useState("");
  const [expanded, expand] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const next = items
      .flatMap((i) => [instant(i.start), instant(i.expiry)])
      .filter((t) => t > now)
      .sort((a, b) => a - b)[0];
    if (!next) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.min(next - Date.now(), 2147483647),
    );
    return () => clearTimeout(timer);
  }, [items, now]);
  const rows = items.map((item) => ({ item, state: stateOf(item, now) }));
  const visible = rows.filter(
    ({ item, state }) =>
      (!category || item.category === category) &&
      (!status || state === status) &&
      [item.title, item.summary, item.description]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const heading = useRef<HTMLHeadingElement>(null);
  function changeView(value: boolean) {
    open(value);
    expand("");
    requestAnimationFrame(() => heading.current?.focus());
  }
  const locked = !publish && (a.status === "published" || !!a.award?.approved);
  return (
    <section className="rounded-xl border bg-white p-3 text-sm text-slate-800 sm:p-5 [&_button]:scroll-mt-20 [&_input]:scroll-mt-20 [&_select]:scroll-mt-20 [&_textarea]:scroll-mt-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          ref={heading}
          tabIndex={-1}
          className="scroll-mt-20 text-lg font-bold text-slate-900 outline-none"
        >
          {editing
            ? a.id
              ? "Edit announcement"
              : "New Announcement"
            : "Announcements & Updates"}
        </h2>
        {editing ? (
          <button
            disabled={busy}
            className={button}
            onClick={() => {
              changeView(false);
              say("");
            }}
          >
            Back to list
          </button>
        ) : (
          <button
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 font-bold text-white hover:bg-teal-800"
            onClick={() => edit(blank)}
          >
            <Plus aria-hidden size={16} />
            New Announcement
          </button>
        )}
      </div>
      {!editing && (
        <p role="status" className="mt-2 font-semibold text-teal-800">
          {busy ? "Working…" : message}
        </p>
      )}
      <fieldset disabled={busy} className="mt-4 min-w-0 space-y-4">
        {!editing ? (
          <>
            <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {["Total", "Active", "Scheduled", "Draft"].map((label) => (
                <div
                  key={label}
                  className={`rounded-lg px-3 py-2 ${label === "Active" ? "bg-teal-50 text-teal-800" : "bg-slate-50 text-slate-700"}`}
                >
                  <dt className="text-xs font-semibold">{label}</dt>
                  <dd className="text-xl font-bold tabular-nums">
                    {!loaded
                      ? "—"
                      : label === "Total"
                        ? rows.length
                        : rows.filter((r) => r.state === label).length}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                placeholder="Search announcements"
                aria-label="Search announcements"
                className={input + " flex-[2_1_14rem]"}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                className={input + " flex-[1_1_9rem]"}
                aria-label="Filter by status"
                value={status}
                onChange={(e) => filterStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                {Object.keys(styles).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                className={input + " flex-[1_1_12rem]"}
                aria-label="Filter by category"
                value={category}
                onChange={(e) => filterCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            {loaded && !busy && !visible.length && (
              <div className="rounded-lg border border-dashed p-6 text-center text-slate-600">
                {!items.length ? (
                  "No announcements yet. Create your first announcement to get started."
                ) : (
                  <>
                    No announcements match these filters.{" "}
                    <button
                      className="font-bold text-teal-700 underline"
                      onClick={() => {
                        search("");
                        filterCategory("");
                        filterStatus("");
                      }}
                    >
                      Clear filters
                    </button>
                  </>
                )}
              </div>
            )}
            <ul className="divide-y divide-slate-200">
              {visible.map(({ item, state }) => (
                <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900 [overflow-wrap:anywhere]">
                          {item.title}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${styles[state]}`}
                        >
                          {state}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        {item.category} ·{" "}
                        <span
                          className={
                            item.priority === "Urgent"
                              ? "font-bold text-red-700"
                              : ""
                          }
                        >
                          {item.priority}
                        </span>{" "}
                        · Homepage {item.homepage ? "on" : "off"}
                        {item.pinned ? " · Pinned" : ""}
                        {item.award &&
                          (item.award.approved
                            ? " · Approved"
                            : " · Pending approval")}
                        {item.award?.review && " · Local review"}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-x-4 text-xs leading-5 text-slate-600">
                        <span>Start {format(item.start)}</span>
                        <span>Expiry {format(item.expiry)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-x-3 text-sm font-semibold text-teal-800 [&_button]:py-2 [&_button]:hover:underline">
                      <button onClick={() => edit(item)}>Edit</button>
                      <button
                        aria-expanded={expanded === item.id}
                        onClick={() =>
                          expand(expanded === item.id ? "" : item.id)
                        }
                      >
                        Preview
                      </button>
                      {publish && (
                        <button
                          onClick={() =>
                            save(
                              item.status === "published"
                                ? "draft"
                                : "published",
                              item,
                            )
                          }
                        >
                          {item.status === "published"
                            ? "Unpublish"
                            : "Publish"}
                        </button>
                      )}
                      {item.status !== "archived" &&
                        (publish ||
                          (item.status !== "published" &&
                            !item.award?.approved)) && (
                          <button
                            className="text-slate-600"
                            onClick={() => save("archived", item)}
                          >
                            Archive
                          </button>
                        )}
                    </div>
                  </div>
                  {expanded === item.id && (
                    <div className="mt-3">
                      <AnnouncementCard item={item} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <div className="grid gap-3 font-semibold md:grid-cols-2">
              {fields.map(([key, label, maxLength]) => (
                <label
                  key={key}
                  className={key === "description" ? "md:col-span-2" : ""}
                >
                  {label}
                  {key === "description" || key === "summary" ? (
                    <textarea
                      rows={key === "summary" ? 2 : 4}
                      className={input}
                      maxLength={maxLength}
                      value={a[key]}
                      onChange={(e) => set({ ...a, [key]: e.target.value })}
                    />
                  ) : (
                    <input
                      className={input}
                      type={
                        key === "start" || key === "expiry"
                          ? "datetime-local"
                          : "text"
                      }
                      maxLength={maxLength}
                      value={a[key]}
                      onChange={(e) => set({ ...a, [key]: e.target.value })}
                    />
                  )}
                </label>
              ))}
              {(["category", "priority"] as const).map((k) => (
                <label key={k} className="capitalize">
                  {k}
                  <select
                    className={input}
                    value={a[k]}
                    onChange={(e) => {
                      const value = e.target.value;
                      set({
                        ...a,
                        [k]: value,
                        ...(k === "category"
                          ? {
                              award:
                                value === awardCategory
                                  ? {
                                      ...awardDefaults,
                                      featured: "featured-award",
                                    }
                                  : undefined,
                            }
                          : {}),
                      });
                    }}
                  >
                    {(k === "category" ? categories : priorities).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ))}
              {a.award && (
                <AwardFields
                  award={a.award}
                  change={(award) => set({ ...a, award })}
                  publish={publish}
                  status={a.status}
                />
              )}
              <label>
                Display order (lowest first)
                <input
                  type="number"
                  min="0"
                  className={input}
                  value={a.order}
                  onChange={(e) => set({ ...a, order: Number(e.target.value) })}
                />
              </label>
              <label>
                Public attachment (image or PDF, 5 MB max)
                <input
                  key={a.revision}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  className={input}
                  onChange={(e) => attach(e.target.files?.[0])}
                />
              </label>
              {a.attachment && (
                <button
                  className={button}
                  onClick={() => set({ ...a, attachment: "" })}
                >
                  Remove saved attachment
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-4">
              <label>
                <input
                  type="checkbox"
                  checked={a.pinned}
                  onChange={(e) => set({ ...a, pinned: e.target.checked })}
                />{" "}
                Pin announcement
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={a.homepage}
                  onChange={(e) => set({ ...a, homepage: e.target.checked })}
                />{" "}
                Display on homepage
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className={button}
                aria-expanded={preview}
                onClick={() => show(!preview)}
              >
                Preview
              </button>
              <button
                disabled={locked}
                className={button}
                onClick={() => save("draft")}
              >
                {a.status === "published" ? "Unpublish to draft" : "Save draft"}
              </button>
              {publish && (
                <button
                  className="rounded-lg bg-teal-700 px-4 py-2 font-bold text-white"
                  onClick={() => save("published")}
                >
                  {a.status === "published" ? "Update publication" : "Publish"}
                </button>
              )}
              {a.id && a.status !== "archived" && (
                <button
                  className={button}
                  disabled={locked}
                  onClick={() => save("archived")}
                >
                  Archive
                </button>
              )}
            </div>
            {preview && (
              <AnnouncementCard
                item={{ ...a, attachment: url || a.attachment }}
              />
            )}
            <p role="status" className="mt-2 font-semibold">
              {busy ? "Working…" : message}
            </p>
          </>
        )}
      </fieldset>
    </section>
  );
}
