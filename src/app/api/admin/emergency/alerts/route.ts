import { getCurrentStaffActor } from "@/lib/adminAuth";
import { emergencyBody, reply, failure } from "@/lib/emergencyApi";
import { alertAction } from "@/lib/emergencyAlerts";
export async function POST(req: Request) {
  try {
    if (req.headers.has("x-team-preview")) throw 403;
    const body = await emergencyBody(req);
    const user = await getCurrentStaffActor();
    if (!user) throw 401;
    if (user.mustChangePassword || !user.permissions.includes("emergency.view"))
      throw 403;
    return reply(
      await alertAction(
        req,
        body,
        user.staffUser.id,
        user.permissions.includes("emergency.settings"),
      ),
    );
  } catch (e) {
    return failure(e);
  }
}
