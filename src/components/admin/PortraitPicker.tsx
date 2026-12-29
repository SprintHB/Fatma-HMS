"use client";

import { useEffect, useRef, useState } from "react";

type Item = { id: string; name: string };
type Props = {
  profile?: string;
  value?: string;
  change?: (url: string) => void;
  portal?: boolean;
  disabled?: boolean;
  onBusy?: (busy: boolean) => void;
};

export default function PortraitPicker({ profile, value, change, portal, disabled, onBusy }: Props) {
  const [items, setItems] = useState<Item[]>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const latest = useRef(change);
  useEffect(() => {
    latest.current = change;
    return () => { latest.current = undefined; };
  }, [change]);
  const headers: Record<string,string> = portal ? { "x-media-editor": "portal" } : {};
  const endpoint = "/api/admin/media";
  async function run(task: () => Promise<void>) {
    onBusy?.(true);
    setBusy(true);
    setNotice("");
    try { await task(); }
    catch { setNotice("Could not confirm this action. Check the library before retrying."); }
    finally { setBusy(false); onBusy?.(false); }
  }
  async function list() {
    const res = await fetch(endpoint + "?profile=" + encodeURIComponent(profile || ""), {headers,cache:"no-store"});
    if (!res.ok) throw Error();
    setItems(await res.json());
  }
  async function upload(file: File) {
    const body = new FormData();
    body.set("file",file);
    body.set("profileId",profile!);
    const res = await fetch(endpoint,{method:"POST",headers,body});
    const {message} = await res.json();
    if (res.ok) {
      latest.current?.(message);
      setItems(undefined);
      setNotice("Uploaded privately. Save the profile to apply this selection.");
    } else setNotice(message);
  }
  async function retire(item: Item) {
    if (!window.confirm("Retire this unused image from the library? Storage will be retained for review.")) return;
    const res = await fetch(endpoint+"?id="+item.id,{method:"DELETE",headers});
    setNotice((await res.json()).message);
    if (res.ok) await list();
  }
  return <fieldset disabled={busy || disabled} className="grid min-w-0 gap-3 rounded-xl border bg-white p-4 text-sm">
    {profile && <div className="flex flex-wrap items-center gap-3">
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="Selected portrait" loading="lazy" className="h-24 w-24 rounded-lg bg-slate-50 object-contain" />
      )}
      <label className="cursor-pointer rounded-lg bg-teal-700 px-3 py-2 font-semibold text-white focus-within:ring-2">
        {value ? "Replace photo" : "Upload portrait"}
        <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{
          const file=event.target.files?.[0];
          event.target.value="";
          if (file) void run(()=>upload(file));
        }} />
      </label>
      {value && <button type="button" className="text-red-700" onClick={()=>{change?.("");setNotice("Save to remove the profile photo.");}}>Remove photo</button>}
      <span className="text-xs text-slate-600">PNG, JPEG or WebP up to 5 MiB</span>
    </div>}
    <button type="button" className="justify-self-start font-semibold text-teal-800 underline"
      onClick={()=>items ? setItems(undefined) : void run(list)}>
      {items ? "Close library" : profile ? "Choose from saved portraits" : "Review gallery uploads"}
    </button>
    {items?.length===0 && <p>No saved uploads.</p>}
    {items?.map(item=>{
      const url="/api/media/"+item.id;
      return <div key={item.id} className="flex flex-wrap items-center gap-3 border-t pt-2">
        <a href={url} target="_blank" rel="noopener" className="flex items-center gap-2 break-all underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} loading="lazy" alt="" className="h-12 w-12 object-contain" />
          {item.name} · {item.id.slice(0,8)}
        </a>
        {change && <button type="button" disabled={value===url} onClick={()=>{change(url);setNotice("");}}
          className="font-semibold text-teal-800">{value===url ? "Selected" : "Use photo"}</button>}
        {!portal && value!==url && <button type="button" className="text-red-700" onClick={()=>void run(()=>retire(item))}>Retire unused image</button>}
      </div>;
    })}
    <span role="status">{busy ? "Working…" : notice}</span>
  </fieldset>;
}
