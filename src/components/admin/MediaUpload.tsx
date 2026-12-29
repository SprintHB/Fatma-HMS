"use client";

import Link from "next/link";
import PortraitPicker from "./PortraitPicker";
import { useState } from "react";

export default function MediaUpload() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  return (
    <details className="mb-4 rounded-xl border bg-white p-4">
      <summary className="cursor-pointer font-semibold">Upload website media</summary>
      <Link prefetch={false} href="/admin/preview/about" className="my-3 block font-semibold text-teal-800 underline">Manage team portraits</Link>
      <PortraitPicker />
      <form className="mt-3 grid gap-3" onSubmit={async event => {
        event.preventDefault();
        const body = new FormData(event.currentTarget);
        setBusy(true);
        setResult("");
        try {
          const response = await fetch("/api/admin/media", { method: "POST", body });
          setResult((await response.json()).message);
        } catch {
          setResult("Upload could not be confirmed. Check the media library before retrying.");
        } finally {
          setBusy(false);
        }
      }}>
        <label>Website photograph only · PNG, JPEG or WebP up to 5 MiB
          <input type="file" required name="file" accept="image/png,image/jpeg,image/webp" />
        </label>
        <button className="rounded-lg bg-teal-700 p-2 text-white" disabled={busy}>
          {busy ? "Uploading…" : "Upload for review"}
        </button>
        <div role="status">
          {result.startsWith("/api/media/") ? <>
            <a href={result} target="_blank" rel="noopener">Preview private upload</a>
            <input className="w-full" aria-label="Image path for CMS" readOnly value={result} onFocus={e => e.target.select()} />
          </> : result}
        </div>
      </form>
    </details>
  );
}
