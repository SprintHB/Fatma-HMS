// Run with node --conditions=react-server. No external connections.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const project = "https://whzibkbpqdzjtxnykpeq.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_URL = project;
const stored = new Map(), writes = [];
let latest;
const base = JSON.parse(readFileSync("docs/hostinger-team-drafts.json")).management;
const fixture = globalThis.releaseFixture = {
  db:{ prepare:sql=>({run:async(...args)=>writes.push({sql,args})}) },
  rows: async (sql,arg)=>{
    if(globalThis.batch)return globalThis.releaseRows(sql,arg);
    if(sql.startsWith("SELECT id,content"))return [latest];
    if(sql.startsWith("SELECT content"))return [{content:JSON.stringify(base)}];
    if(sql.startsWith("SELECT id FROM hms.revisions"))return [];
    if(sql.startsWith("SELECT body"))return [{body:fixture.pointer}];
    throw Error("Unexpected query");
  },
  supabaseAdmin:{storage:{
    getBucket:async name=>({data:{id:name,public:name==="fatma-public-media"}}),
    from:bucket=>({
      list: async prefix=>({data:Array.from(stored.keys()).filter(k=>k.startsWith(bucket+"/"+prefix+"/")).map(k=>({name:k.split("/").at(-1)}))}),
      upload:async(key,bytes,options)=>{
        assert.equal(options.upsert,false);
        assert.equal(options.cacheControl,"86400");
        assert.equal(bucket,"fatma-public-media");
        assert.equal(stored.has(bucket+"/"+key),false);
        stored.set(bucket+"/"+key,bytes);
        return {};
      },
      download:async key=>({data:new Blob([stored.get(bucket+"/"+key)])}),
    }),
  }},
};
globalThis.fetch=async url=>{
  assert.ok(url.startsWith(project+"/storage/v1/object/public/fatma-public-media/portraits/"));
  const data=stored.get(url.split("/public/")[1]);
  assert.ok(data);
  return new Response(data,{headers:{"content-type":"image/webp"}});
};
registerHooks({resolve(name,ctx,next){
  if(["./database","./localReview","./store","./supabase/admin"].includes(name))
    return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent(`
      export const {db,rows,supabaseAdmin}=globalThis.releaseFixture;
      export const developmentWritesEnabled=true, revisions=async()=>globalThis.releaseFixture.defaults;
    `)};
  if(name.startsWith("@/"))return next(new URL("../src/"+name.slice(2)+".ts",import.meta.url).href,ctx);
  if(name.startsWith("./") && !name.endsWith(".ts") && ctx.parentURL?.includes("/src/"))return next(name+".ts",ctx);
  return next(name,ctx);
}});
const {defaults,catalog}=await import("../src/lib/catalog.ts");
fixture.defaults=defaults;
const {preparedPortrait,publishPortrait}=await import("../src/lib/teamPortraitRelease.ts");
const id=base[0].id;
const bytes=await preparedPortrait("management",id);
const hash=createHash("sha256").update(bytes).digest("hex");
const mediaId="f".repeat(64), photo="/api/media/"+mediaId;
const key="portraits/"+id+"/"+mediaId+".webp";
stored.set("fatma-private-media/"+key,bytes);
fixture.pointer=Buffer.from("storage:v1:"+key+":"+hash);
const draft=structuredClone(base);
draft[0].photo=photo;
latest={id:12,live:null,content:JSON.stringify(draft)};
const publish=()=>publishPortrait("test","management",id,"12",photo);
await assert.rejects(preparedPortrait("management",base[1].id));
await assert.rejects(publishPortrait("test","management",id,"11",photo));
latest.content=JSON.stringify([...draft].reverse());
await assert.rejects(publish());
latest.content=JSON.stringify(draft);
assert.equal(writes.length,0);
const url=await publish();
const live=JSON.parse(writes[0].args[1]);
assert.deepEqual(live.slice(1),base.slice(1));
assert.deepEqual(catalog({management:live}).management.map(p=>p.id),[id]);
assert.equal(live[0].photo,url);
assert.equal(writes.length,2);
assert.equal(stored.size,2);
console.log("Isolated pilot passed: exact bytes, profile scope, stale draft refusal, read-back, publication and preservation.");

const {releaseRemaining}=await import("../src/lib/teamPortraitRelease.ts");
const clinical=JSON.parse(readFileSync("docs/hostinger-team-drafts.json")).clinicalStaff;
const source={management:{id:13,live:1,content:JSON.stringify(live)},clinicalStaff:{id:11,live:null,content:JSON.stringify(clinical)}};
const current={...source};
const pointers=new Map();
let nextId=14;
const insert=fixture.db.prepare;
fixture.db.prepare=sql=>({run:async(...args)=>{
  if(sql.startsWith("INSERT INTO hms.media"))pointers.set(args[0],args[3]);
  if(sql.startsWith("INSERT INTO hms.revisions"))current[args[0]]={id:nextId++,content:args[1],live:args[4]};
  await insert(sql).run(...args);
}});
const from=fixture.supabaseAdmin.storage.from;
fixture.supabaseAdmin.storage.from=bucket=>{
  const client=from(bucket);
  if(bucket==="fatma-private-media")client.upload=async(key,bytes,options)=>{
    assert.equal(options.upsert,false);
    stored.set(bucket+"/"+key,bytes);
    return {};
  };
  return client;
};
globalThis.releaseRows=(sql,arg)=>{
  if(sql.includes("md5(content)"))return [source[arg]];
  if(sql.includes("ORDER BY id DESC"))return [current[arg]];
  if(sql.startsWith("SELECT id FROM"))return [];
  if(sql.includes("SELECT body"))return [{body:pointers.get(arg)}];
  throw Error("Unexpected query");
};
globalThis.batch=true;
await releaseRemaining("test",{management:"13",clinicalStaff:"11"},false);
assert.equal(pointers.size,6);
assert.equal(current.management.live,null);
await releaseRemaining("test",{management:"14",clinicalStaff:"15"},true);
const published=JSON.parse(current.management.content);
assert.deepEqual(published.slice(6),base.slice(6));
assert.deepEqual(published[0],live[0]);
assert.equal(catalog({management:published}).management.length,6);
const support=JSON.parse(current.clinicalStaff.content);
assert.equal(support[0].designation,"");
assert.equal(support[0].department,"");
assert.equal(support[0].qualifications,"DMLT, DMRT, BEMS");
assert.equal(catalog({clinicalStaff:support}).clinicalStaff.length,1);
console.log("Remaining six fixture passed including clinical qualifications and unrelated profile preservation.");

const {publishManagementPair}=await import("../src/lib/teamPortraitRelease.ts");
const before=[writes.length,stored.size];
globalThis.releaseRows=sql=>sql.includes("ORDER BY live")
  ? [{...current.management,id:16}]
  : [{...current.management,id:20,live:null}];
await assert.rejects(publishManagementPair("test","18"),/Reload/);
await assert.rejects(publishManagementPair("test","19"),/Management changed/);
assert.deepEqual([writes.length,stored.size],before);
console.log("Stale management pair requests refused before storage or revision writes.");
