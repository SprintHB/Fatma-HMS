"use client";
import { useEffect, useState } from "react";

import { fields, type CampaignCopy } from "@/lib/ayushman";

type Snapshot = { revision: string; published: boolean; copy: CampaignCopy };
const endpoint = "/api/admin/ayushman";

async function load(options?: RequestInit): Promise<Snapshot> {
  const res = await fetch(endpoint, { cache: "no-store", ...options });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Unable to access the CMS.");
  return data;
}

export default function CampaignEditor({ canPublish }: { canPublish: boolean }) {
  const [draft, setDraft] = useState<Snapshot>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    load().then(setDraft).catch(error => setStatus(error.message));
  }, []);
  async function save(action: "draft" | "publish" | "unpublish") {
    if (!draft || busy) return;
    if (action === "publish" && !confirm("Has Fatma Hospital approved both languages, eligibility guidance and all coverage statements?")) return;
    if (action === "unpublish" && !confirm("Remove Ayushman Bharat from the public website and keep the last saved draft?")) return;
    setBusy(true);
    setStatus("");
    try {
      setDraft(await load({
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, copy: draft.copy, revision: draft.revision, approved: action === "publish" }),
      }));
      setStatus(action === "draft" ? "Draft saved. Public visibility unchanged." : action === "publish" ? "Published." : "Unpublished.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }
  if (!draft) return <p role="status">{status || "Loading campaign content…"}</p>;
  return <div className="max-w-4xl rounded-2xl border border-slate-200 bg-white p-5">
    <p className="font-bold text-teal-800">{draft.published ? "Published" : "Unpublished"}</p>
    <p className="my-3 text-sm text-slate-600">Verify scheme participation and treatment details before approval. Save changes before reviewing.</p>
    <div className="flex flex-wrap gap-4 text-sm font-semibold text-teal-800 underline">
      <a href="/admin/preview/ayushman#ayushman" target="_blank" rel="noopener">Preview homepage</a>
      <a href="/admin/preview/ayushman-page" target="_blank" rel="noopener">Preview service page</a>
    </div>
    <fieldset disabled={busy}>
      {fields.map(key => <label key={key} className="block my-4 capitalize">
        {key.replace("Hi"," · हिन्दी")}
        <textarea className="block w-full rounded border p-2 normal-case" rows={3} maxLength={650} value={draft.copy[key]}
          onChange={e => setDraft({...draft,copy:{...draft.copy,[key]:e.target.value}})} />
      </label>)}
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" onClick={() => save("draft")}>Save draft</button>
        {canPublish && <button className="btn-secondary" onClick={() => save("publish")}>Approve &amp; publish</button>}
        {canPublish && draft.published && <button className="text-red-800" onClick={() => save("unpublish")}>Unpublish</button>}
      </div>
    </fieldset>
    <p role="status" className="mt-3 text-sm font-medium">{status}</p>
  </div>;
}
