"use client";
import { useEffect, useState } from "react";
import { IvfFields } from "@/components/Editor";
import type { IvfCopy } from "@/lib/ivf";

type Snapshot = { revision: string; published: boolean; copy: IvfCopy };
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
    if (action === "unpublish" && !confirm("Remove IVF from the public website and keep the last saved draft?")) return;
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
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" onClick={() => save("draft")}>Save draft</button>
        {canPublish && <button className="btn-secondary" onClick={() => save("publish")}>Approve &amp; publish</button>}
        {canPublish && draft.published && <button className="text-red-800" onClick={() => save("unpublish")}>Unpublish</button>}
      </div>
    </fieldset>
    <p role="status" className="mt-3 text-sm font-medium">{status}</p>
  </div>;
}
