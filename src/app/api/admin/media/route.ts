import { randomBytes } from "node:crypto";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { db, rows, transaction, publicOnly, postgres } from "@/lib/database";
import { portraitForProfile, readShared, mediaPointer, optimizeMedia, sharedWrites, uploadVerified } from "@/lib/sharedMedia";

const reply = (status: number, message: string) => Response.json({ message }, {
  status, headers: { "Cache-Control": "private, no-store" },
});

async function authorize(req: Request) {
  const origin = URL.parse(req.headers.get("origin") || "");
  if (!sharedWrites() || publicOnly || !postgres) return null;
  if (req.method !== "GET" && (!origin || origin.host !== req.headers.get("host") ||
      origin.protocol !== new URL(req.url).protocol)) return null;
  if (req.headers.get("x-media-editor") === "portal" && req.method !== "DELETE") {
    const { current, can } = await import("@/lib/store");
    const user = await current();
    return user && user.role !== "patient" && can(user, "cms.media") ? user.id : null;
  }
  const actor = await getCurrentStaffActor();
  if (req.method === "PATCH" && (actor?.role?.slug !== "super_admin" ||
      !actor.permissions.includes("users.manage"))) return null;
  return actor && !actor.mustChangePassword && actor.permissions.includes("cms.media") ? actor.staffUser.id : null;
}

export async function GET(req: Request) {
  if (!await authorize(req)) return reply(403, "Access denied.");
  const profile = new URL(req.url).searchParams.get("profile") || "";
  if (profile && !/^[a-z0-9-]{1,80}$/.test(profile)) return reply(400, "Invalid profile.");
  const prefix = profile ? "portraits/" + profile + "/" : "gallery/";
  const items = await rows<{ id: string; name: string; body: Uint8Array }>(
    `SELECT id,name,body FROM hms.media WHERE mime='image/webp' AND octet_length(body)<=256
      AND position(convert_to(?, 'UTF8') in body)=1 ORDER BY name,id`, "storage:v1:" + prefix);
  return Response.json(items.filter(item => mediaPointer(item.id,item.body)?.key.startsWith(prefix))
    .map(({id,name}) => ({id,name})), {headers:{"Cache-Control":"private, no-store"}});
}

export async function POST(req: Request) {
  const actor = await authorize(req);
  if (!actor) return reply(403, "Access denied.");
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 6000000) return reply(413, "Maximum file size is 5 MiB.");
  const form = await req.formData().catch(() => null);
  if (!form) return reply(400, "Expected multipart form data.");
  const file = form.get("file");
  const profile = String(form.get("profileId") || "").trim();
  if (!(file instanceof File) || (profile && !/^[a-z0-9-]{1,80}$/.test(profile)))
    return reply(400, "Check image and profile ID.");
  const id = randomBytes(32).toString("hex");
  const key = (profile ? "portraits/" + profile : "gallery") + "/" + id + ".webp";
  const bytes = await optimizeMedia(Buffer.from(await file.arrayBuffer()), file.type, !!profile).catch(() => null);
  if (!bytes) return reply(422, "Invalid image or processor busy.");
  const pointer = await uploadVerified(key, bytes).catch(() => null);
  if (!pointer) return reply(503, "Private upload could not be verified.");
  await transaction(async () => {
    await db.prepare("INSERT INTO hms.media VALUES(?,?,?,?)").run(id, file.name, "image/webp", pointer);
    await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor, "Upload media", id, Date.now());
  });
  return reply(201, "/api/media/" + id);
}

// Retire the library entry transactionally. Physical collection needs a separate
// inventory review under a write freeze, including historical external links.
export async function DELETE(req: Request) {
  const actor = await authorize(req);
  if (!actor) return reply(403, "Access denied.");
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[a-f0-9]{64}$/.test(id)) return reply(400, "Invalid media ID.");
  return transaction(async () => {
    const [row] = await rows<{body: Uint8Array}>("SELECT body FROM hms.media WHERE id=? FOR UPDATE", id);
    const pointer = row && mediaPointer(id, row.body);
    if (!pointer) return reply(404, "Shared media unavailable.");
    const [usage] = await rows<{used: boolean}>(`
      SELECT EXISTS (
        SELECT 1 FROM hms.revisions WHERE content LIKE ?
        UNION ALL SELECT 1 FROM public.doctors d WHERE to_jsonb(d)::text LIKE ?
        UNION ALL SELECT 1 FROM public.blogs b WHERE to_jsonb(b)::text LIKE ?
        UNION ALL SELECT 1 FROM public.events e WHERE to_jsonb(e)::text LIKE ?
        UNION ALL SELECT 1 FROM public.announcements a WHERE to_jsonb(a)::text LIKE ?
      ) AS used`, ...Array(5).fill("%" + id + "%"));
    if (usage.used) return reply(409, "Retained content references this image.");
    await db.prepare("DELETE FROM hms.media WHERE id=?").run(id);
    await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor, "Retire media", pointer.key, Date.now());
    readShared.evict(pointer.key);
    return reply(200, "Retired pending storage review.");
  });
}

// Only allow a portrait change on an existing team member. The client never
// supplies the section array, publication time or approval flags.
export async function PATCH(req: Request) {
  if (req.headers.has("x-media-editor")) return reply(403,"Access denied.");
  const actor = await authorize(req);
  if (!actor) return reply(403,"Access denied.");
  const input = await req.json().catch(() => null);
  if(input?.action==="publishPair" || input?.action==="prepareSix" || input?.action==="publishSix"){
    const staff=await getCurrentStaffActor();
    if(staff?.staffUser.id!==actor || staff.mustChangePassword || !staff.permissions.includes("cms.publish"))
      return reply(403,"Publication access required.");
    const pair=input.action==="publishPair";
    const publishing=pair || input.action==="publishSix";
    if(publishing && input.approved!==true)return reply(400,"Confirm the reviewed portraits first.");
    const {releaseRemaining,publishManagementPair}=await import("@/lib/teamPortraitRelease");
    const {Invalid}=await import("@/lib/validate");
    try{
      await transaction(()=>pair ? publishManagementPair(actor,input.versions?.management) : releaseRemaining(actor,input.versions,publishing));
      if(publishing)(await import("next/cache")).revalidatePath("/","layout");
      return reply(200,pair?"Management portraits published.":publishing?"Six portraits published.":"Six drafts saved.");
    }catch(error){
      return reply(409,error instanceof Invalid ? error.message : "Verify Storage and revisions before retrying.");
    }
  }
  const { section, id, revision, photo } = input ?? {};
  if (!["management","clinicalStaff"].includes(section) || typeof photo !== "string" ||
      typeof id !== "string" || !/^[a-z0-9-]{1,80}$/.test(id))
    return reply(400,"Check the team member.");
  if (input.action === "prepare" || input.action === "publish") {
    const staff = await getCurrentStaffActor();
    if (staff?.staffUser.id !== actor || staff.mustChangePassword ||
        !staff.permissions.includes("cms.publish")) return reply(403,"Publication access required.");
    const { preparedPortrait, reviewedRoster, publishPortrait } = await import("@/lib/teamPortraitRelease");
    const { Invalid } = await import("@/lib/validate");
    try {
      if (input.action === "publish") {
        if (input.approved !== true || !photo) return reply(400,"Confirm approval of the reviewed draft.");
        const url = await transaction(()=>publishPortrait(actor,section,id,revision,photo));
        const { revalidatePath } = await import("next/cache");
        revalidatePath("/", "layout");
        return reply(200,url);
      }
      return await transaction(async()=>{
        const profiles = await reviewedRoster(section,id,revision,"");
        const bytes = await preparedPortrait(section,id);
        const [prior] = await rows("SELECT id FROM hms.media WHERE octet_length(body)<=256 AND position(convert_to(?, 'UTF8') in body)=1 LIMIT 1",
          "storage:v1:portraits/"+id+"/");
        if (prior) return reply(409,"A portrait already exists. Check the library first.");
        const mediaId = randomBytes(32).toString("hex");
        const pointer = await uploadVerified("portraits/"+id+"/"+mediaId+".webp",bytes);
        const url = "/api/media/"+mediaId;
        await db.prepare("INSERT INTO hms.media VALUES(?,?,?,?)").run(mediaId,id+".webp","image/webp",pointer);
        profiles.find(p=>p.id===id)!.photo = url;
        const now = Date.now();
        await db.prepare("INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,NULL)")
          .run(section,JSON.stringify(profiles),actor,now);
        await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor,"Upload media",mediaId,now);
        await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor,"Team portrait draft",section+"/"+id,now);
        return reply(201,url);
      });
    } catch (error) {
      return reply(409,error instanceof Invalid ? error.message : "Could not confirm the operation. Verify Storage and revisions before retrying.");
    }
  }
  return transaction(async () => {
    const [row] = await rows<{id:string;content:string}>(
      "SELECT id,content FROM hms.revisions WHERE section=? ORDER BY id DESC LIMIT 1",section);
    if (!row || String(row.id) !== revision) return reply(409,"The team changed. Reload before editing.");
    const profiles: import("@/lib/teamProfiles").TeamProfile[] = JSON.parse(row.content);
    const matches = profiles.filter(item=>item.id===id);
    const profile = matches[0];
    if (matches.length !== 1 || profile.archived || profile.photo === photo)
      return reply(409,"Choose an existing team member and a different photo.");
    if (photo && !await portraitForProfile(id, photo)) return reply(400,"Choose a portrait for this team member.");
    Object.assign(profile,{photo,approved:false,published:false});
    const now = Date.now();
    await db.prepare("INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,NULL)")
      .run(section,JSON.stringify(profiles),actor,now);
    await db.prepare("INSERT INTO hms.audit VALUES(?,?,?,?)").run(actor,"Team portrait draft",section+"/"+id,now);
    return reply(200,"Private portrait draft saved.");
  });
}
