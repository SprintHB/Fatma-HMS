"use client";
import { useEffect, useState } from "react";
import { IvfFields } from "@/components/Editor";
import { educationFields, educationKeys, type Education } from "@/lib/ivfEducation";
import type { IvfCopy } from "@/lib/ivf";

type Snapshot = { education: Education; includeEducation: boolean; revision: string; published: boolean; copy: IvfCopy };
const endpoint = "/api/admin/ivf";

async function load(options?: RequestInit): Promise<Snapshot> {
  const res = await fetch(endpoint, { cache: "no-store", ...options });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Unable to access the CMS.");
  return data;
}

export default function IvfEditor({ canPublish }: { canPublish: boolean }) {
  const [draft, setDraft] = useState<Snapshot>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    load().then(setDraft).catch(error => setStatus(error.message));
  }, []);
  async function save(action: "draft" | "publish" | "unpublish") {
    if (!draft || busy) return;
    if (action === "publish" && !confirm("Has Fatma Hospital approved this text and photograph for public release without any partner identification?")) return;
    if (action === "publish" && draft.includeEducation && !confirm("Has a hospital clinician approved this saved education, all four illustrations and the location labels?")) return;
    if (action === "unpublish" && !confirm("Remove IVF from the public website and keep the last saved draft?")) return;
    setBusy(true);
    setStatus("");
    try {
      setDraft(await load({
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, copy: draft.copy, education: draft.education, includeEducation: draft.includeEducation,
          clinicianApproved: action === "publish" && draft.includeEducation, revision: draft.revision, approved: action === "publish" }),
      }));
      setStatus(action === "draft" ? "Draft saved. Public visibility unchanged." : action === "publish" ? "Published." : "Unpublished.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }
  if (!draft) return <p role="status">{status || "Loading consultation content…"}</p>;
  return <div className="max-w-4xl rounded-2xl border border-slate-200 bg-white p-5">
    <p className="font-bold text-teal-800">{draft.published ? "Published" : "Unpublished"}</p>
    <p className="my-3 text-sm text-slate-600">Keep the external centre anonymous. Describe consultations and referral only. Save changes before reviewing.</p>
    <div className="flex flex-wrap gap-4 text-sm font-semibold text-teal-800 underline">
      <a href="/admin/preview/ivf#ivf" target="_blank" rel="noopener">Preview homepage</a>
      <a href="/admin/preview/ivf-page" target="_blank" rel="noopener">Preview service page</a>
    </div>
    <fieldset disabled={busy}>
      <IvfFields value={draft.copy} change={copy => setDraft({ ...draft, copy })} />
      <details className="my-5 rounded-xl border p-4">
        <summary className="cursor-pointer font-semibold">Patient education · IVF page only</summary>
        <p className="my-3 text-sm">Save and preview the draft before clinical review. Describe procedures at the associated centre only.</p>
        {educationKeys.map(key => <label key={key} className="mb-3 block text-sm font-medium">
          {educationFields[key]}
          <textarea maxLength={500} rows={3} className="mt-1 block w-full rounded-lg border p-2 font-normal"
            value={draft.education[key]} onChange={e => setDraft({...draft, education:{...draft.education,[key]:e.target.value}})} />
        </label>)}
      </details>
      {canPublish && <label className="mb-4 block text-sm">
        <input type="checkbox" checked={draft.includeEducation}
          onChange={e => setDraft({...draft,includeEducation:e.target.checked})}/> Include clinician-approved education in this publication. Leave unchecked to publish only the original consultation page.
      </label>}
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" onClick={() => save("draft")}>Save draft</button>
        {canPublish && <button className="btn-secondary" onClick={() => save("publish")}>Approve &amp; publish</button>}
        {canPublish && draft.published && <button className="text-red-800" onClick={() => save("unpublish")}>Unpublish</button>}
      </div>
    </fieldset>
    <p role="status" className="mt-3 text-sm font-medium">{status}</p>
  </div>;
}
