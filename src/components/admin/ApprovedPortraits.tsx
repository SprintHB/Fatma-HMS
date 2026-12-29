"use client";

import { useEffect, useState } from "react";

export default function ApprovedPortraits({ versions, photos, pair=false }: {
  pair?:boolean; versions: Record<string,string>; photos:{name:string;photo:string}[];
}) {
  const [verified,setVerified]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const count=pair?2:6;
  const draft=photos.length===count && photos.every(p=>/^\/api\/media\/[a-f0-9]{64}$/.test(p.photo));
  useEffect(()=>{
    if(!draft) return;
    let cancelled=false;
    async function verify(){
      for(const item of photos){
        if(cancelled)return;
        const res=await fetch(item.photo,{cache:"no-store"});
        if(!res.ok || res.headers.get("content-type")!=="image/webp" ||
          !/private,\s*no-store/.test(res.headers.get("cache-control")||""))throw Error();
        const image=await createImageBitmap(await res.blob());
        const valid=image.width===800 && image.height===800;
        image.close();
        if(!valid)throw Error();
      }
      if(!cancelled)setVerified(true);
    }
    verify().catch(()=>{if(!cancelled)setStatus("Preview verification failed. Stop for review.");});
    return ()=>{cancelled=true;};
  },[draft,photos]);
  if((pair && !draft) || photos.length!==count || (!draft && photos.some(p=>p.photo)))return null;
  async function save(){
    setBusy(true);
    setStatus("Verifying the approved profiles…");
    try{
      const response=await fetch("/api/admin/media",{method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:pair?"publishPair":draft?"publishSix":"prepareSix",versions,approved:draft && verified})});
      if(!response.ok){setStatus((await response.json()).message);return;}
      window.location.reload();
    }catch{setStatus("Result uncertain. Check Storage and revisions before retrying.");}
  }
  return <section className="mx-auto my-5 max-w-2xl rounded-xl border p-5">
    <h2 className="font-bold">{pair?"Two approved management portraits":"Six approved team portraits"}</h2>
    <p>{photos.map(p=>p.name).join(" · ")}</p>
    {draft && <p>{verified?(pair?"Two":"Six")+" private previews verified. Review the member cards below before publication.":"Checking private previews…"}</p>}
    <button className="my-3 rounded-lg bg-teal-800 p-3 text-white disabled:opacity-50" type="button"
      disabled={busy || (draft && !verified)} onClick={save}>
      {pair?"Publish Anwarul and Priti":draft?"Publish six approved profiles":"Prepare six private drafts"}
    </button>
    <p role="status">{status}</p>
  </section>;
}
