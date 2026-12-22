import { revalidatePath } from "next/cache";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { publicOnly } from "@/lib/database";
import { db, transaction } from "@/lib/store";
import { cleanCopy } from "@/lib/ayushman";
import { campaign } from "@/lib/campaignStore";
import { check, Invalid } from "@/lib/validate";

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function handle(request?: Request) {
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({ error: "Sign in again." }, 401);
    if (actor.mustChangePassword) return reply({ error: "Password change required." }, 403);
    if (!actor.permissions.includes("users.manage")) return reply({ error: "Access denied." }, 403);
    if (publicOnly) return reply({ error: "CMS storage is unavailable." }, 503);
    if (!request) {
      return reply({ ...await campaign(true), published: !!await campaign() });
    }

    const origin = request.headers.get("origin");
    if (!origin || !["https://" + request.headers.get("host"), "http://" + request.headers.get("host")].includes(origin) ||
        !request.headers.get("content-type")?.startsWith("application/json"))
      return reply({ error: "Invalid request origin or format." }, 403);
    const body = await request.text();
    check(body.length < 20000, "Reduce the length of the campaign text.");
    const input = JSON.parse(body);
    check(["draft", "publish", "unpublish"].includes(input?.action), "Invalid action.");
    const publishing = input.action !== "draft";
    if (publishing && !actor.permissions.includes("cms.publish")) return reply({ error: "Access denied." }, 403);
    if (input.action === "publish") check(input.approved === true, "Confirm approval before publication.");

    const response = await transaction(async () => {
      const current = (await campaign(true))!;
      if (current.revision !== input.revision)
        return reply({ error: "The draft changed. Reload before saving." }, 409);
      const now = Date.now();
      const copy = input.action === "unpublish" ? current.copy : cleanCopy(input.copy);
      check(Object.values(copy).every(v => v.length <= 650), "Limit each field to 650 characters.");
      if (input.action === "publish") {
        check(Object.values(copy).every(Boolean), "Complete both languages.");
        check(JSON.stringify(copy) === JSON.stringify(current.copy) && current.revision !== "0", "Save and review the draft first.");
      }
      const value = {...copy, published: input.action === "publish"};
      await db.prepare("INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,?)")
        .run("ayushman", JSON.stringify(value), actor.user.id, now, publishing ? now : null);
      await db.prepare("INSERT INTO hms.audit(actor,action,subject,at) VALUES(?,?,?,?)")
        .run(actor.user.id, input.action, "ayushman", now);
      const { revision } = (await campaign(true))!;
      return reply({ revision, copy, published: !!await campaign() });
    });
    if (response.ok && publishing) revalidatePath("/", "layout");
    return response;
  } catch (error) {
    if (error instanceof Invalid || error instanceof SyntaxError)
      return reply({ error: error instanceof Invalid ? error.message : "Invalid content." }, 400);
    return reply({ error: "Campaign content could not be accessed. Check CMS connectivity." }, 503);
  }
}

export const GET = () => handle();
export const POST = (request: Request) => handle(request);
