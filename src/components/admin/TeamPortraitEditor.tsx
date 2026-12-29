"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PortraitPicker from "./PortraitPicker";
import type { TeamProfile } from "@/lib/teamProfiles";

export default function TeamPortraitEditor({ section, profiles, revision, pilotEnabled, live }: {
  section: "management" | "clinicalStaff";
  profiles: Pick<TeamProfile,"id"|"name"|"photo">[];
  revision: string;
  pilotEnabled: boolean;
  live: boolean;
}) {
  const router = useRouter();
  const [id,setId] = useState(profiles[0]?.id);
  const [photo,setPhoto] = useState<string>();
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [saving,setSaving] = useState(false);
  const profile = profiles.find(item => item.id === id);
  const pilot = pilotEnabled && id === "mr-abhinaba-chanda";
  const [verified, setVerified] = useState("");
  const draft = pilot && profile?.photo.startsWith("/api/media/") ? profile.photo : "";
  useEffect(()=>{
    if (!draft) return;
    let cancelled = false;
    async function preview() {
      const res = await fetch(draft,{cache:"no-store"});
      const policy = res.headers.get("cache-control") || "";
      if (!res.ok || !policy.includes("private") || !policy.includes("no-store")) throw Error();
      const blob = await res.blob();
      const image = await createImageBitmap(blob);
      const correct = image.width===800 && image.height===800 && blob.type==="image/webp" && blob.size===54286;
      image.close();
      if (!correct) throw Error();
      if (!cancelled) setVerified(draft);
    }
    preview().catch(()=>{if(!cancelled) setMessage("Private preview failed. Stop before publishing.");});
    return ()=>{cancelled=true;};
  },[draft]);
  if (!profile) return null;
  const changed = photo !== undefined && photo !== profile.photo;
  async function save(action: "draft" | "prepare" | "publish" = "draft") {
    setSaving(true);
    setMessage(action === "publish" ? "Verifying the public WebP and saving the approved revision…" : "Saving…");
    try {
      const response = await fetch("/api/admin/media", {
        method:"PATCH", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({section,id,revision,photo:photo ?? profile?.photo,action,approved:action==="publish"}),
      });
      const result = await response.json();
      setMessage(response.ok && action!=="draft" ? "Refreshing the saved profile…" : result.message);
      if (response.ok) {
        setPhoto(undefined);
        router.refresh();
      }
    } catch { setMessage("Save could not be confirmed. Reload before retrying."); }
    finally { setSaving(false); }
  }
  return <section className="mx-auto my-5 grid max-w-xl gap-3 rounded-2xl border bg-slate-50 p-5">
    <h2 className="text-lg font-bold">{section==="management"?"Management":"Clinical support"} portraits</h2>
    <p className="text-sm text-slate-600">{live ? "Published" : "Private or scheduled"} · Revision {revision}</p>
    <label>Choose a team member
      <select className="mt-1 w-full rounded-lg border bg-white p-2" value={id} disabled={saving || busy}
        onChange={event=>{
          if (changed && !confirm("Discard the unsaved selection?")) return;
          setId(event.target.value); setPhoto(undefined); setMessage("");
        }}>
        {profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
    {pilot && !changed && !profile.photo && <button type="button" id="prepare-portrait" disabled={saving || busy}
      className="rounded-lg bg-teal-800 p-3 text-white" onClick={()=>save("prepare")}>Prepare Abhinaba’s private draft</button>}
    {draft && !changed && verified===draft && <div className="grid gap-2 text-sm">
      <p>Private preview verified · 800 × 800 WebP · Administrator</p>
      <button type="button" id="publish-portrait" disabled={saving || busy} className="rounded-lg bg-teal-800 p-3 text-white"
        onClick={()=>save("publish")}>Publish approved portrait and profile for Mr. Abhinaba Chanda</button>
    </div>}
    <PortraitPicker key={id} profile={id} value={photo ?? profile.photo} change={setPhoto} disabled={saving} onBusy={setBusy}/>
    <p className="text-sm">A changed portrait needs fresh approval. Saving a draft leaves the public page unchanged.</p>
    <button type="button" disabled={saving || busy || !changed} className="rounded-lg bg-teal-700 p-2 text-white disabled:opacity-50" onClick={()=>save()}>
      {saving ? "Saving…" : "Save portrait draft"}
    </button>
    <p role="status">{message}</p>
  </section>;
}
