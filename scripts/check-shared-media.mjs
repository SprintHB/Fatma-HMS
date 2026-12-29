// node --conditions=react-server scripts/check-shared-media.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { resolveTestModule } from "./resolve-test-module.mjs";
import { optimizeMedia, sourceCache, doctorKey, mediaBytes, mediaPointer, imagePolicy, uploadVerified } from "../src/lib/sharedMedia.ts";

const objects = new Map();
let reads = 0;
let isPublic = false;
globalThis.fixtureStorage = {
  async getBucket(id) {
    assert.equal(id, "fatma-private-media");
    return {data:{id,public:isPublic}};
  },
  from(name) {
    assert.equal(name, "fatma-private-media");
    return {
      upload: async (key, data, options) => {
        assert.equal(options.upsert, false);
        assert.equal(options.cacheControl, "0");
        if (objects.has(key)) return { error: true };
        objects.set(key, data);
        return {};
      },
      download: async key => {
        reads++;
        return {data: new Blob([objects.get(key)])};
      },
    };
  },
};
registerHooks({ resolve(name, ctx, next) {
  if (name === "./supabase/admin") return {
    url:"data:text/javascript,export const supabaseAdmin={storage:globalThis.fixtureStorage}",shortCircuit:true,
  };
  if (name === "./database") name = "@/lib/database";
  if (name.startsWith("@/")) return resolveTestModule(name, ctx, next);
  if (name.startsWith(".") && ctx.parentURL?.endsWith(".ts"))
    return resolveTestModule(name, ctx, next);
  return next(name,ctx);
}});
const png = await sharp({create:{width:100,height:150,channels:3,background:"blue"}}).png().toBuffer();
const jpeg = await sharp({create:{width:120,height:160,channels:3,background:"orange"}}).jpeg().toBuffer();
const wide = await sharp({create:{width:8193,height:1,channels:3,background:"red"}}).png().toBuffer();
const portrait = await optimizeMedia(png, "image/png", true);
const photo = await optimizeMedia(png, "image/png", false);
const jpegPortrait = await optimizeMedia(jpeg, "image/jpeg", true);
for (const [bytes,w,h] of [[portrait,800,800],[photo,100,150],[jpegPortrait,800,800]]) {
  const meta = await sharp(bytes).metadata();
  assert.deepEqual([meta.width,meta.height,meta.format,meta.exif],[w,h,"webp",undefined]);
}
// Concurrency contract: up to 2 simultaneous optimizeMedia calls succeed; a 3rd is rejected.
const withinLimit = await Promise.all([
  optimizeMedia(png, "image/png", true),
  optimizeMedia(jpeg, "image/jpeg", true),
]);
for (const bytes of withinLimit) {
  const meta = await sharp(bytes).metadata();
  assert.deepEqual([meta.width,meta.height,meta.format],[800,800,"webp"]);
}
const overLimit = await Promise.allSettled([
  optimizeMedia(png, "image/png", true),
  optimizeMedia(jpeg, "image/jpeg", true),
  optimizeMedia(png, "image/png", true),
]);
assert.equal(overLimit.filter(r => r.status === "fulfilled").length, 2);
const busy = overLimit.filter(r => r.status === "rejected");
assert.equal(busy.length, 1);
assert.match(busy[0].reason.message, /^Invalid size or image processor busy\.$/);
// Counter recovers after both success and in-flight validation failure.
const recoveredAfterSuccess = await Promise.all([
  optimizeMedia(png, "image/png", true),
  optimizeMedia(jpeg, "image/jpeg", true),
]);
assert.equal(recoveredAfterSuccess.length, 2);
const failedConcurrent = await Promise.allSettled([
  optimizeMedia(png, "image/jpeg", true),
  optimizeMedia(wide, "image/png", true),
]);
assert.equal(failedConcurrent.filter(r => r.status === "rejected").length, 2);
const recoveredAfterFailure = await Promise.all([
  optimizeMedia(png, "image/png", true),
  optimizeMedia(jpeg, "image/jpeg", true),
]);
for (const bytes of recoveredAfterFailure) {
  const meta = await sharp(bytes).metadata();
  assert.deepEqual([meta.width,meta.height,meta.format],[800,800,"webp"]);
}
await assert.rejects(optimizeMedia(Buffer.alloc(0),"image/png",true), /Invalid size or image processor busy\./);
await assert.rejects(optimizeMedia(png,"image/jpeg",true));
await assert.rejects(optimizeMedia(png.subarray(0,12),"image/png",true));
await assert.rejects(optimizeMedia(wide,"image/png",true));
await assert.rejects(optimizeMedia(Buffer.alloc(5242881),"image/webp",true), /Invalid size or image processor busy\./);
assert.equal(doctorKey("../secret.webp"),null);
const key = () => doctorKey("shared-profile-a-" + randomUUID() + ".webp");
assert.notEqual(key(),key());
const id = "f".repeat(64);
const path = "gallery/" + id + ".webp";
const pointer = await uploadVerified(path,photo);
assert.equal(mediaPointer(id,pointer).key,path);
await assert.rejects(uploadVerified(path,portrait));
reads = 0;
await Promise.all(Array.from({length:12},()=>mediaBytes(id,pointer,true)));
assert.equal(reads,1);
assert.deepEqual(await mediaBytes(id,pointer,true),photo);
assert.equal(reads,1);
assert.match(imagePolicy(true),/max-age=86400/);
assert.equal(imagePolicy(false),"private, no-store");
await mediaBytes(id,pointer,false);
assert.equal(reads,2);
objects.set(path,portrait);
await assert.rejects(mediaBytes(id,pointer,true));
let hits = 0;
const read = sourceCache(async () => {hits++;return Buffer.alloc(8);},8);
for(const key of ["a","a","b","a"]) await read(key,true);
assert.equal(hits,3);
console.log("Shared media fixture passed: optimization, verification, collision refusal, coalescing, warm hit, private bypass, corruption and LRU eviction.");

// Exercise the real mutation and delivery handlers with no network credentials.
const records = new Map();
const referenced = new Set();
const visible = new Set();
const audit = [];
const roster = [{id:"pilot-synthetic",photo:"",approved:true,published:true},{id:"other",photo:"",approved:false,published:false}];
const revisions = [{id:"10",content:JSON.stringify(roster)}];
const fixture = {
  actor: null,
  db: { prepare: sql => ({ run: async (...args) => {
    if (sql.startsWith("INSERT INTO hms.media")) records.set(args[0],{mime:args[2],body:args[3]});
    else if (sql.startsWith("INSERT INTO hms.revisions")) {
      assert.ok(sql.includes("NULL"));
      revisions.push({id:String(10+revisions.length),content:args[1]});
    }
    else if (sql.startsWith("INSERT INTO hms.audit")) audit.push(args);
    else if (sql.startsWith("DELETE FROM hms.media")) records.delete(args[0]);
    else throw Error("Unexpected write");
  } }) },
  rows: async (sql,id) => {
    if(sql.includes("SELECT id,content FROM hms.revisions"))return [revisions.at(-1)];
    if(sql.includes("SELECT body FROM hms.media"))return [records.get(id)];
    if(sql.includes("octet_length"))return Array.from(records,([id,item])=>({id,...item}));
    return [{used:referenced.has(id.slice(1,-1))}];
  },
  libraryImage: async id => records.has(id) && {image:records.get(id),visible:visible.has(id)},
};
globalThis.mediaFixture = fixture;
process.env.HMS_MEDIA_STORAGE="supabase";
registerHooks({resolve(name,ctx,next){
  if(name==="@/lib/sharedMedia") return {url:new URL("../src/lib/sharedMedia.ts",import.meta.url).href,shortCircuit:true};
  if(name==="./database") name="@/lib/database";
  if(name.startsWith("@/lib/")) return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent(`
    export const {db,rows,libraryImage}=globalThis.mediaFixture;
    export const postgres=true,publicOnly=false,transaction=fn=>fn(),getCurrentStaffActor=()=>globalThis.mediaFixture.actor;
    export const unavailableService=()=>null, current=()=>null, can=()=>false, publicAnnouncements=()=>[];
  `)};
  return next(name,ctx);
}});
const {POST,DELETE,PATCH,GET:listMedia} = await import("../src/app/api/admin/media/route.ts");
const {GET} = await import("../src/app/api/media/[id]/route.ts");
const headers = {origin:"https://fixture.invalid",host:"fixture.invalid","content-length":"2048"};
const replacementPng = await sharp({create:{width:120,height:160,channels:3,background:"green"}}).png().toBuffer();
const submit = (origin=headers.origin, replacement=false) => {
  const form=new FormData();
  form.set("profileId","pilot-synthetic");
  form.set("file",new File([replacement ? replacementPng : png],"image.png",{type:"image/png"}));
  return POST(new Request(headers.origin,{method:"POST",headers:{...headers,origin},body:form}));
};
const get = id => GET(null,{params:Promise.resolve({id})});
const retire = id => DELETE(new Request(headers.origin+"/?id="+id,{method:"DELETE",headers}));
assert.equal((await submit()).status,403);
fixture.actor={staffUser:{id:"fixture"},permissions:["cms.media"],mustChangePassword:false};
const authorized=fixture.actor;
fixture.actor={...authorized,permissions:["doctors.manage"]};
assert.equal((await submit()).status,403);
fixture.actor={...authorized,mustChangePassword:true};
assert.equal((await submit()).status,403);
fixture.actor=authorized;
assert.equal((await submit("https://other.invalid")).status,403);
isPublic=true;
assert.equal((await submit()).status,503);
isPublic=false;
assert.equal(records.size,0);
async function upload(replacement=false) {
  const res=await submit(headers.origin,replacement);
  assert.equal(res.status,201);
  return (await res.json()).message.split("/").at(-1);
}
const first=await upload(),second=await upload(true);
assert.notEqual(first,second);
const beforePreview=reads;
for (const id of [first,second]) {
  const preview=await get(id);
  assert.equal(preview.headers.get("cache-control"),"private, no-store");
  const buffer=Buffer.from(await preview.arrayBuffer());
  assert.deepEqual(buffer,objects.get("portraits/pilot-synthetic/"+id+".webp"));
  const meta=await sharp(buffer).metadata();
  assert.deepEqual([meta.format,meta.width,meta.height],["webp",800,800]);
}
assert.notDeepEqual(records.get(first).body,records.get(second).body);
assert.equal(reads,beforePreview+2);
assert.equal((await get(first)).headers.get("cache-control"),"private, no-store");
const actor=fixture.actor;
fixture.actor=null;
assert.equal((await get(first)).status,404);
assert.equal((await retire(first)).status,403);
visible.add(first);
referenced.add(first);
assert.match((await get(first)).headers.get("cache-control"),/public/);
const warm=reads;
assert.equal((await get(first)).status,200);
assert.equal(reads,warm);
visible.delete(first);
visible.add(second);
assert.equal((await get(first)).status,404);
assert.equal((await get(second)).status,200);
visible.delete(second);
assert.equal((await get(second)).status,404);
fixture.actor=actor;
assert.equal((await retire(first)).status,409);
assert.equal((await retire(second)).status,200);
assert.equal((await get(second)).status,404);
assert.equal(audit.length,3);
console.log("Route fixture passed: permissions, preview, replacement, withdrawal, retained revision, retirement and audit.");

registerHooks({resolve(name,ctx,next) {
  if(name==="./sharedMedia") return {url:new URL("../src/lib/sharedMedia.ts",import.meta.url).href,shortCircuit:true};
  return next(name,ctx);
}});
const {saveDoctorPortraitWebp}=await import("../src/lib/doctorImageStorage.ts");
const uploadDoctor = () => saveDoctorPortraitWebp(new File([png],"portrait.png",{type:"image/png"}),"dr-fixture");
const oldDoctor=await uploadDoctor(),newDoctor=await uploadDoctor();
const concurrentDoctors=await Promise.all([uploadDoctor(),uploadDoctor()]);
assert.equal(new Set([oldDoctor,newDoctor,...concurrentDoctors]).size,4);
for (const url of [oldDoctor,newDoctor,...concurrentDoctors]) {
  const key=doctorKey(url.split("/").at(-1));
  assert.match(key,/^portraits\/dr-fixture\//);
  assert.deepEqual(objects.get(key),portrait);
}
console.log("Versioned doctor replacement preserved both verified objects.");

const library=profile=>listMedia(new Request(headers.origin+"/?profile="+profile));
assert.equal((await (await library("other")).json()).length,0);
assert.equal((await (await library("pilot-synthetic")).json())[0].id,first);
const draft=(id,revision,photo)=>PATCH(new Request(headers.origin,{method:"PATCH",headers,
  body:JSON.stringify({section:"management",id,revision,photo})}));
const photoUrl="/api/media/"+first;
assert.equal((await draft("pilot-synthetic","10",photoUrl)).status,403);
fixture.actor={...actor,permissions:["cms.media","users.manage"],role:{slug:"super_admin"}};
assert.equal((await draft("other","10",photoUrl)).status,400);
assert.equal((await draft("pilot-synthetic","10",photoUrl)).status,200);
assert.equal((await draft("pilot-synthetic","10","")).status,409);
assert.deepEqual(JSON.parse(revisions[0].content),roster);
assert.deepEqual(JSON.parse(revisions[1].content),[{...roster[0],photo:photoUrl,published:false,approved:false},roster[1]]);
assert.equal((await draft("pilot-synthetic","11","")).status,200);
assert.equal(JSON.parse(revisions[2].content)[0].photo,"");
assert.equal((await retire(first)).status,409);
console.log("Portrait library and team draft selection, profile isolation, stale revision and removal passed.");
