import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { db, rows } from "./database";
import { developmentWritesEnabled } from "./localReview";
import { mediaBytes, mediaPointer, uploadVerified } from "./sharedMedia";
import { supabaseAdmin } from "./supabase/admin";
import { revisions } from "./store";
import { check, validate } from "./validate";
import type { TeamProfile } from "./teamProfiles";

const project = "https://whzibkbpqdzjtxnykpeq.supabase.co";
const publicBucket = "fatma-public-media";
const pilot = "mr-abhinaba-chanda";
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const preparedHash = "fc9528eb8edcf69e9dd4b8505c71e46cdf8ccd5a665ad934fa77dba4147bcad4";

function checkScope(section: string, id: string) {
  check(developmentWritesEnabled && process.env.NEXT_PUBLIC_SUPABASE_URL === project &&
    section === "management" && id === pilot, "This profile is outside the active pilot.");
}

export async function preparedPortrait(section: string, id: string) {
  checkScope(section,id);
  const root = process.cwd() + "/.hms/media-preparation/";
  const original = await readFile(root + "original-" + pilot + ".webp");
  const bytes = await readFile(root + pilot + ".webp");
  check(sha256(original) === "5dcc0760d02d400cb9981a19baa534882ea4394461839b37542e2aee0907e7d9" &&
    sha256(bytes) === preparedHash, "Portrait checksum mismatch.");
  return bytes;
}

export async function reviewedRoster(section: string, id: string, revision: string, photo: string) {
  checkScope(section,id);
  const [latest] = await rows<{id:string;content:string;live:number|null}>(
    "SELECT id,content,live FROM hms.revisions WHERE section=? ORDER BY id DESC LIMIT 1",section);
  const [base] = await rows<{content:string}>(
    "SELECT content FROM hms.revisions WHERE section=? AND id=10 AND md5(content)='90a373557ce1e06617b9389f4e0d1880'",section);
  check(base && latest && String(latest.id) === revision && latest.live === null,
    "The reviewed roster changed. Reload before proceeding.");
  const profiles: TeamProfile[] = JSON.parse(latest.content);
  const expected: TeamProfile[] = JSON.parse(base.content);
  const target = expected.find(p=>p.id===id);
  check(target && target.name === "Mr. Abhinaba Chanda" && target.designation === "Administrator",
    "Profile mismatch.");
  target.photo = photo;
  check(isDeepStrictEqual(profiles,expected), "Another profile or field changed. Review before publishing.");
  const [live] = await rows("SELECT id FROM hms.revisions WHERE section=? AND live IS NOT NULL LIMIT 1",section);
  check(!live, "A live or scheduled roster already exists.");
  return profiles;
}

// Called only inside the signed-in staff CMS transaction. Reuse a matching
// public object after an ambiguous commit and never overwrite an existing key.
export async function publishPortrait(actor:string, section:string, id:string, revision:string, photo:string) {
  const profiles = await reviewedRoster(section,id,revision,photo);
  const mediaId = /^\/api\/media\/([a-f0-9]{64})$/.exec(photo)?.[1];
  check(mediaId,"Save and preview the private draft first.");
  const [asset] = await rows<{body:Uint8Array}>("SELECT body FROM hms.media WHERE id=? AND mime='image/webp' FOR UPDATE",mediaId);
  const pointer = asset && mediaPointer(mediaId,asset.body);
  check(pointer && pointer.key === "portraits/"+id+"/"+mediaId+".webp" &&
    pointer.hash === preparedHash, "The draft does not match the approved portrait.");
  const bytes = await mediaBytes(mediaId,asset.body,false);
  const key = "portraits/"+id+"/"+preparedHash+".webp";
  const url = project+"/storage/v1/object/public/"+publicBucket+"/"+key;
  Object.assign(profiles.find(p=>p.id===id)!,{photo:url,approved:true,published:true});
  validate("management",profiles,await revisions(),true);
  await publishObject(id,key,url,bytes,preparedHash);
  const now = Date.now();
  await db.prepare("INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,?)")
    .run(section,JSON.stringify(profiles),actor,now,now);
  await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor,"publish",section+"/"+id,now);
  return url;
}

async function publishObject(id:string,key:string,url:string,bytes:Buffer,preparedHash:string) {
  const storage = supabaseAdmin.storage;
  const info = await storage.getBucket(publicBucket);
  check(!info.error && info.data?.public === true, "Public media bucket unavailable.");
  const bucket = storage.from(publicBucket);
  const found = await bucket.list("portraits/"+id,{limit:2});
  check(!found.error && found.data && found.data.every(file=>file.name===preparedHash+".webp"),
    "Review existing public files before publishing.");
  if (!found.data.length) {
    const result = await bucket.upload(key,bytes,{contentType:"image/webp",cacheControl:"86400",upsert:false});
    check(!result.error,"Could not confirm public upload. Check Storage before retrying.");
  }
  const response = await fetch(url,{cache:"no-store",redirect:"error"});
  check(response.ok && response.headers.get("content-type")?.startsWith("image/webp") &&
    Buffer.from(await response.arrayBuffer()).equals(bytes), "Public read-back failed. Check Storage before retrying.");
}

const release = [
  {
    "id": "ajay-prasad-rai",
    "section": "management",
    "source": "ajay-prasad-rai-no-logo",
    "original": "8b46a68faa8c2c1e4f34ea50852e5953a2755b3a7dada77eaff5fab76c24f033",
    "hash": "b41e544053013d64348206ec9f1954a6324ac1b2db79fa3b80c58a4f8c22e494"
  },
  {
    "id": "gopal-kumar-mishra",
    "section": "management",
    "source": "gopal-kumar-mishra",
    "original": "28da6dafa7ddcbf9f486ba967420ef6aa07d454cece897b006f8823a3fa0ec11",
    "hash": "1c966a620a1ef7748b5b585e4a7c2cfdbf3268da02cd13b25d83812e619d5991"
  },
  {
    "id": "raman-kumar-jha",
    "section": "management",
    "source": "raman-kumar-jha",
    "original": "5bbc9d64a43f199bf1d546f704a3c06d0f816121e9a98e95ed843e17b16a87c5",
    "hash": "d85320479391c055e2f4118304fd288a27c390966ec46b2236e27baf088c51f0"
  },
  {
    "id": "umesh-kumar",
    "section": "management",
    "source": "umesh-kumar",
    "original": "f786f0619a07b587aa6380bddd839dc3277bc7d72b445502f6b686968561606c",
    "hash": "cc4af6e084c147e1fb93e914f943bef7a23a8d01fa3c6c617d27480f18d1dff8"
  },
  {
    "id": "shobha-topno",
    "section": "management",
    "source": "shobha-topno",
    "original": "d1129a43a8285f195d8d6dc6df03439f70f30f7bf362182221f61539b8c629bb",
    "hash": "e25fa2fc1699347546579b6f6a051e5f4d9efd69b8cfbcda8886d6b52b0ccee1"
  },
  {
    "id": "md-talha-salim",
    "section": "clinicalStaff",
    "source": "md-talha-salim",
    "original": "50bab16da996c78cf38c8b3d3c5f0b2a9a57d652838450fe14d28007590aed42",
    "hash": "dd613f585e10afcee87d1730dbf0b5411e27adf0e3e8691874bfa0c53ea4313a"
  }
] as const;

const sections = ["management","clinicalStaff"] as const;
type Section = typeof sections[number];
type Version = {id:string; content:string; live:number|null};
const baseline = {
  management:[13,"0d1b07d528e9ef3fbe6cbda7e00838ee"],
  clinicalStaff:[11,"cfb84abc48a9c2b2f5207821b0597e74"],
};

// After the pilot, publish only a complete, reviewed pair of section drafts.
// Refuse unrelated changes, a newer scheduled version or a stale browser.
export async function releaseRemaining(actor:string, versions:Record<Section,string>, publishing:boolean) {
  checkScope("management",pilot);
  const groups:Record<Section,TeamProfile[]> = {management:[],clinicalStaff:[]};
  const inputs = new Map<string,Buffer>();
  for (const section of sections) {
    const [baseId,hash] = baseline[section];
    const [base] = await rows<Version>("SELECT id,content,live FROM hms.revisions WHERE section=? AND id=? AND md5(content)=?",section,baseId,hash);
    const [latest] = await rows<Version>("SELECT id,content,live FROM hms.revisions WHERE section=? ORDER BY id DESC LIMIT 1",section);
    check(base && latest && String(latest.id)===versions?.[section] &&
      (publishing ? latest.live===null && Number(latest.id)>Number(baseId) : Number(latest.id)===baseId),
      "Team revision changed. Reload before proceeding.");
    const [other] = await rows("SELECT id FROM hms.revisions WHERE section=? AND id>? AND live IS NOT NULL LIMIT 1",section,baseId);
    check(!other,"An unexpected publication exists.");
    const expected:TeamProfile[] = JSON.parse(base.content);
    const profiles:TeamProfile[] = JSON.parse(latest.content);
    groups[section]=profiles;
    for(const item of release.filter(item=>item.section===section)) {
      const target=profiles.find(p=>p.id===item.id);
      const saved=expected.find(p=>p.id===item.id);
      check(target && saved && !saved.photo && !saved.archived && !saved.published && !saved.approved,"Profile mismatch.");
      if (publishing) {
        const mediaId=/^\/api\/media\/([a-f0-9]{64})$/.exec(target.photo)?.[1];
        check(mediaId,"Missing private preview.");
        const [row]=await rows<{body:Uint8Array}>("SELECT body FROM hms.media WHERE id=? AND mime='image/webp' FOR UPDATE",mediaId);
        const pointer=row && mediaPointer(mediaId,row.body);
        check(pointer && pointer.key==="portraits/"+item.id+"/"+mediaId+".webp" && pointer.hash===item.hash,"Draft checksum mismatch.");
        inputs.set(item.id,await mediaBytes(mediaId,row.body,false));
        saved.photo=target.photo;
      } else {
        const root=process.cwd()+"/.hms/media-preparation/";
        const original=await readFile(root+"original-"+item.source+".webp");
        const bytes=await readFile(root+item.id+".webp");
        check(sha256(original)===item.original && sha256(bytes)===item.hash,"Prepared portrait changed.");
        inputs.set(item.id,bytes);
      }
    }
    check(isDeepStrictEqual(expected,profiles),"Unrelated changes in this draft. Stop for review.");
  }
  const pilotProfile=groups.management.find(p=>p.id===pilot);
  check(pilotProfile?.approved && pilotProfile.published && pilotProfile.photo.endsWith("/"+preparedHash+".webp"),"Pilot must remain live.");
  for(const item of release) {
    const profile=groups[item.section].find(p=>p.id===item.id)!;
    if (publishing) {
      profile.photo=project+"/storage/v1/object/public/"+publicBucket+"/portraits/"+item.id+"/"+item.hash+".webp";
      profile.approved=profile.published=true;
    } else {
      const [prior]=await rows("SELECT id FROM hms.media WHERE octet_length(body)<=256 AND position(convert_to(?, 'UTF8') in body)=1 LIMIT 1",
        "storage:v1:portraits/"+item.id+"/");
      check(!prior,"An upload for this profile already exists. Reconcile first.");
    }
  }
  const current=await revisions();
  for(const section of sections) validate(section,groups[section],current,publishing);
  for(const item of release) {
    const profile=groups[item.section].find(p=>p.id===item.id)!;
    const bytes=inputs.get(item.id)!;
    const prefix="portraits/"+item.id+"/";
    if (publishing) {
      await publishObject(item.id,prefix+item.hash+".webp",profile.photo,bytes,item.hash);
    } else {
      // A deterministic version key prevents duplicates after a partial failure.
      const mediaId=sha256(Buffer.from(item.id+":"+item.hash));
      const key=prefix+mediaId+".webp";
      const pointer=await uploadVerified(key,bytes);
      await db.prepare("INSERT INTO hms.media VALUES(?,?,?,?)").run(mediaId,item.id+".webp","image/webp",pointer);
      await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor,"Upload media",mediaId,Date.now());
      profile.photo="/api/media/"+mediaId;
    }
  }
  const now=Date.now();
  for(const section of sections) {
    validate(section,groups[section],current,publishing);
    await db.prepare("INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,?)")
      .run(section,JSON.stringify(groups[section]),actor,now,publishing?now:null);
    await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)")
      .run(actor,publishing?"publish":"Team portrait draft",section,now);
  }
}

// One approved management release. The caller holds the CMS transaction lock.
export async function publishManagementPair(actor:string, revision:string) {
  check(developmentWritesEnabled && process.env.NEXT_PUBLIC_SUPABASE_URL===project && revision==="19",
    "Reload the reviewed management draft.");
  const [draft]=await rows<Version>("SELECT id,content,live FROM hms.revisions WHERE section='management' ORDER BY id DESC LIMIT 1");
  const [base]=await rows<Version>("SELECT id,content,live FROM hms.revisions WHERE section='management' AND live IS NOT NULL ORDER BY live DESC,id DESC LIMIT 1");
  const digest=(v:Version)=>createHash("md5").update(v.content).digest("hex");
  check(draft && base && String(draft.id)===revision && draft.live===null && Number(base.id)===16 &&
    Number(base.live)<=Date.now() && digest(base)==="97d7a480d8cd65f4e7439a2b488c2bc9" &&
    digest(draft)==="e9798d83deb3c088a1e1a6f8eeac936f","Management changed. Stop for review.");
  const profiles:TeamProfile[]=JSON.parse(draft.content);
  const expected:TeamProfile[]=JSON.parse(base.content);
  const uploads=[];
  for(const [id,hash] of [
    ["md-anwarul","c6703d9e291ffe2090e12f58c32782fe82734a007221f82214a887c80d60775c"],
    ["priti-mehta","3090adac62925c3944be7f2993895d9f57cb3a651535d9c8d0239a2013d7a185"],
  ]){
    const profile=profiles.find(p=>p.id===id);
    const original=expected.find(p=>p.id===id);
    check(profile && original && !profile.approved && !profile.published && !profile.archived,"Unexpected profile state.");
    original.photo=profile.photo;
    const mediaId=/^\/api\/media\/([a-f0-9]{64})$/.exec(profile.photo)?.[1];
    check(mediaId,"Missing private portrait.");
    const [row]=await rows<{body:Uint8Array}>("SELECT body FROM hms.media WHERE id=? AND mime='image/webp' FOR UPDATE",mediaId);
    const pointer=row && mediaPointer(mediaId,row.body);
    check(pointer && pointer.key==="portraits/"+id+"/"+mediaId+".webp" && pointer.hash===hash,"Incorrect portrait.");
    const bytes=await mediaBytes(mediaId,row.body,false);
    check(sha256(bytes)===hash,"Private portrait changed.");
    uploads.push({profile,bytes,hash,key:"portraits/"+id+"/"+hash+".webp"});
  }
  check(isDeepStrictEqual(expected,profiles),"Unrelated changes in management.");
  for(const {profile,key} of uploads){
    profile.photo=project+"/storage/v1/object/public/"+publicBucket+"/"+key;
    profile.approved=profile.published=true;
  }
  validate("management",profiles,await revisions(),true);
  for(const {profile,key,bytes,hash} of uploads)await publishObject(profile.id,key,profile.photo,bytes,hash);
  const now=Date.now();
  await db.prepare("INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,?)")
    .run("management",JSON.stringify(profiles),actor,now,now);
  await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor,"publish","management",now);
}
