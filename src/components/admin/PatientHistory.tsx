"use client";

import type { PatientRequestHistory } from "@/types/adminSchema";

const stamp = (value: string) =>
  new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";

export default function PatientHistory({
  history,
  loading,
  error,
}: {
  history?: PatientRequestHistory;
  loading: boolean;
  error: string;
}) {
  const sections = [
    ["Bookings", history?.bookings ?? []],
    ["Emergencies", history?.emergencies ?? []],
    ["Enquiries", history?.enquiries ?? []],
    ["Lab requests", history?.labs ?? []],
  ] as const;
  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
      <h3 className="font-bold text-slate-900">Patient History</h3>
      {history?.uhid && <p className="mt-1 text-xs font-semibold text-slate-700">UHID {history.uhid}</p>}
      {loading ? (
        <p className="mt-2 text-sm text-slate-600">Loading linked requests…</p>
      ) : error ? (
        <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>
      ) : (
        <div className="mt-2 space-y-2">
          {sections.map(([title, items]) =>
            items.length ? (
              <div key={title}>
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">{title}</h4>
                <ul className="mt-1 space-y-1">
                  {items.map((item) => (
                    <li key={item.reference + item.created_at} className="break-words text-xs text-slate-700">
                      <strong>{item.reference}</strong> · {item.status} · {stamp(item.created_at)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
          {!sections.some(([, items]) => items.length) && (
            <p className="text-sm text-slate-600">No other linked requests are visible.</p>
          )}
        </div>
      )}
    </section>
  );
}
