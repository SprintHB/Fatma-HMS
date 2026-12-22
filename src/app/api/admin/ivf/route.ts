import { revalidatePath } from "next/cache";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { publicOnly } from "@/lib/database";
import { db, revisions, transaction } from "@/lib/store";
import { ivfCopy, ivfFields, type IvfCopy } from "@/lib/ivf";
import { educationCopy } from "@/lib/ivfEducation";
import { latestIvf, reviewEducation } from "@/lib/ivfDraft";
import { check, Invalid, validate } from "@/lib/validate";

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function handle(request?: Request) {
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({ error: "Sign in again." }, 401);
    if (actor.mustChangePassword) return reply({ error: "Password change required." }, 403);
    if (!actor.permissions.includes("cms.ivf")) return reply({ error: "Access denied." }, 403);
    if (publicOnly) return reply({ error: "CMS storage is unavailable." }, 503);
    if (!request) {
      const { value, revision } = await latestIvf();
      const live = (await revisions()).ivf;
      return reply({ copy: ivfCopy(value), education: reviewEducation(value), includeEducation: value.educationApproved, revision, published: live.published });
    }

    const origin = request.headers.get("origin");
    if (!origin || !["https://" + request.headers.get("host"), "http://" + request.headers.get("host")].includes(origin) ||
        !request.headers.get("content-type")?.startsWith("application/json"))
      return reply({ error: "Invalid request origin or format." }, 403);
    const body = await request.text();
    check(body.length < 20000, "Reduce the length of the consultation text.");
    const input = JSON.parse(body);
    check(["draft", "publish", "unpublish"].includes(input?.action), "Invalid action.");
    const publishing = input.action !== "draft";
    if (publishing && !actor.permissions.includes("cms.publish")) return reply({ error: "Access denied." }, 403);
    if (input.action === "publish") check(input.approved === true, "Confirm approval before publication.");

    const response = await transaction(async () => {
      const current = await latestIvf();
      if (current.revision !== input.revision)
        return reply({ error: "The draft changed. Reload before saving." }, 409);
      const now = Date.now();
      const data = await revisions(now);
      const copy: IvfCopy = input.action === "unpublish" ? ivfCopy(current.value) : input.copy;
      check(copy && Object.keys(ivfFields).every(key => typeof copy[key as keyof IvfCopy] === "string"),
        "Check the consultation fields.");
      const education = educationCopy(input.action === "unpublish" || !input.education
        ? current.value.education : input.education);
      const educationApproved = input.action === "publish" && input.includeEducation === true;
      if (educationApproved) {
        check(input.clinicianApproved === true, "Confirm clinician approval of the education and illustrations.");
        check(JSON.stringify(education) === JSON.stringify(current.value.education), "Save and review the education draft before publishing.");
      }
      const value = { ...current.value, ...ivfCopy(copy), education, educationApproved, published: input.action === "publish" };
      validate("ivf", value, data, publishing, educationApproved);
      await db.prepare("INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,?)")
        .run("ivf", JSON.stringify(value), actor.user.id, now, publishing ? now : null);
      await db.prepare("INSERT INTO hms.audit(actor,action,subject,at) VALUES(?,?,?,?)")
        .run(actor.user.id, input.action, "ivf", now);
      const { revision } = await latestIvf();
      return reply({ revision, copy: ivfCopy(value), education: reviewEducation(value), includeEducation: educationApproved, published: publishing ? value.published : data.ivf.published });
    });
    if (response.ok && publishing) revalidatePath("/", "layout");
    return response;
  } catch (error) {
    if (error instanceof Invalid || error instanceof SyntaxError)
      return reply({ error: error instanceof Invalid ? error.message : "Invalid content." }, 400);
    return reply({ error: "IVF content could not be accessed. Check CMS connectivity." }, 503);
  }
}

export const GET = () => handle();
export const POST = (request: Request) => handle(request);
