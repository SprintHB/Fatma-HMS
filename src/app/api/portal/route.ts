import { revalidatePath } from "next/cache";
import { checkAwardMedia } from "@/lib/awardMedia";
import { NextResponse } from "next/server";
import {
  actor,
  adminLogin,
  setAdminLogin,
  seedRoles,
  audit,
  can,
  cookieName,
  db,
  digest,
  grants,
  kinds,
  matches,
  modules,
  password,
  published,
  revisions,
  random,
  rows,
  transaction,
  unavailableService,
  visible,
  type Entry,
  type Kind,
  type Revision,
  type User,
} from "@/lib/store";
import { sections, upgrade, type Content, type Section } from "@/lib/catalog";
import { check, Invalid, validate } from "@/lib/validate";
import { DATA_SCOPES } from "@/components/portal/admin/permissions";

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host"))
    return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length")) > 6000000)
    return new Response("Maximum upload 5 MB", { status: 413 });
  const unavailable = unavailableService();
  if (unavailable) return unavailable;
  const form = await req.formData();
  const get = (name: string) => String(form.get(name) ?? "").trim();
  const action = get("action"),
    id = get("id"),
    role = get("role"),
    dept = get("dept"),
    name = get("name");
  const secret = String(form.get("password") ?? "");
  const area = ["admin", "staff", "patient"].includes(get("area"))
    ? get("area")
    : "staff";
  const { cookies } = await import("next/headers");
  const session = (await cookies()).get(cookieName)?.value || "";
  const file = form.get("file");
  const bytes =
    file instanceof File && file.size && file.size <= (action === "media" ? 5242880 : 5000000)
      ? Buffer.from(await file.arrayBuffer())
      : null;
  const url = new URL("/" + area, origin);
  if (get("tab")) url.searchParams.set("tab", get("tab"));
  if (get("section")) url.searchParams.set("section", get("section"));
  function back(message: string, key?: string) {
    if (message) url.searchParams.set("message", message);
    const res = NextResponse.redirect(url, 303);
    if (key !== undefined)
      res.cookies.set(cookieName, key, {
        httpOnly: true,
        sameSite: "lax",
        secure: origin!.startsWith("https:"),
        path: "/",
        maxAge: key ? 28800 : 0,
      });
    return res;
  }
  try {
    await seedRoles();
    const response = await transaction(async () => {
      const now = Date.now();
      if (action === "logout") {
        await db
          .prepare("DELETE FROM hms.sessions WHERE token=?")
          .run(digest(session));
        return back("", "");
      }
      if (action === "login") {
        await db.exec(
          "INSERT INTO hms.users SELECT 'admin','System Administrator',hash,'root','',1 FROM hms.bootstrap WHERE true ON CONFLICT DO NOTHING",
        );
        check(id.length <= 64 && secret.length <= 256, "Invalid credentials.");
        await db.prepare("DELETE FROM hms.attempts WHERE until<=?").run(now);
        const attempts = (
          await rows<{ count: number }>(
            "SELECT count FROM hms.attempts WHERE id=?",
            id,
          )
        )[0];
        check(
          !attempts || attempts.count < 8,
          "Too many attempts. Try again in 15 minutes.",
        );
        const loginId = area === "admin" ? await adminLogin() : id;
        const user = (
          await rows<User & { hash: string }>(
            "SELECT * FROM hms.users WHERE id=? AND enabled=1",
            area === "admin" ? "admin" : id,
          )
        )[0];
        if (
          id !== loginId ||
          !user ||
          !matches(secret, user.hash) ||
          area !==
            (user.role === "root"
              ? "admin"
              : user.role === "patient"
                ? "patient"
                : "staff")
        ) {
          await db
            .prepare(
              "INSERT INTO hms.attempts VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET count=attempts.count+1",
            )
            .run(id, now + 900000);
          return back("Check your ID, password and portal.");
        }
        await db.prepare("DELETE FROM hms.attempts WHERE id=?").run(id);
        await db
          .prepare("DELETE FROM hms.sessions WHERE expires<=? OR token=?")
          .run(now, digest(session));
        const key = random();
        await db
          .prepare("INSERT INTO hms.sessions VALUES(?,?,?)")
          .run(digest(key), user.id, now + 28800000);
        await audit(user, "Signed in", area);
        return back("", key);
      }
      const a = await actor(session);
      check(a, "Sign in again.");
      const root = a.role === "root";
      const section = get("section") as Section;
      let subject = id;
      if (action === "role" || action === "deleteRole") {
        check(root);
        if (id)
          check(
            await db.prepare("SELECT id FROM hms.roles WHERE id=?").get(id),
            "Role missing.",
          );
        if (action === "deleteRole") {
          check(
            id &&
              !(await db
                .prepare("SELECT id FROM hms.users WHERE role=?")
                .get(id)),
            "Reassign all accounts before deleting this role.",
          );
          await db.prepare("DELETE FROM hms.roles WHERE id=?").run(id);
        } else {
          check(
            name &&
              name.length <= 70 &&
              !/^(system admin(istrator)?|patient)$/i.test(name),
            "Choose a unique role name.",
          );
          const rules = Object.fromEntries(
            grants
              .filter((g) => DATA_SCOPES.some((s) => s === get(g.code)))
              .map((g) => [g.code, get(g.code)]),
          );
          subject = id || random();
          await db
            .prepare(
              "INSERT INTO hms.roles VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,grants=excluded.grants",
            )
            .run(subject, name, JSON.stringify(rules));
        }
      } else if (action === "account") {
        check(
          root &&
            /^[\w.-]{2,64}$/.test(id) &&
            id !== "admin" &&
            id !== (await adminLogin()) &&
            name &&
            name.length <= 100,
          "Check account details.",
        );
        const existing = (
          await rows<User>("SELECT * FROM hms.users WHERE id=?", id)
        )[0];
        check(
          !!existing === (get("editing") === "yes"),
          "Account ID already used or missing.",
        );
        check(
          role === "patient" ||
            (await db.prepare("SELECT id FROM hms.roles WHERE id=?").get(role)),
          "Choose a role.",
        );
        check(
          !existing || (existing.role === "patient") === (role === "patient"),
          "Account type cannot change.",
        );
        check(
          !dept || (await published()).departments.some((d) => d.id === dept),
          "Unknown department.",
        );
        check(
          (existing && !secret) ||
            (secret.length >= 12 && secret.length <= 256),
          "Use a password of 12 to 256 characters.",
        );
        const hash = secret ? password(secret) : "";
        await db
          .prepare(
            `INSERT INTO hms.users VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,
    hash=coalesce(nullif(excluded.hash,''),users.hash),role=excluded.role,dept=excluded.dept,enabled=excluded.enabled`,
          )
          .run(id, name, hash, role, dept, get("enabled") ? 1 : 0);
        await db.prepare("DELETE FROM hms.sessions WHERE uid=?").run(id);
      } else if (action === "password") {
        const old = (
          await rows<{ hash: string }>(
            "SELECT hash FROM hms.users WHERE id=?",
            a.id,
          )
        )[0];
        check(
          secret.length >= 12 &&
            secret.length <= 256 &&
            matches(String(form.get("old") ?? ""), old.hash),
          "Check current password and use 12–256 characters.",
        );
        const hash = password(secret);
        if (root) {
          const login = get("login");
          check(area === "admin" && /^[\w.@+-]{2,64}$/.test(login),
            "Use 2–64 letters, numbers or . _ @ + - for your login ID.");
          check(secret === form.get("confirm"), "New passwords must match.");
          check(!await db.prepare("SELECT id FROM hms.users WHERE id=? AND id<>?").get(login, a.id),
            "That login ID is already in use.");
          await setAdminLogin(login);
          await db.prepare("UPDATE hms.bootstrap SET hash=? WHERE id=1").run(hash);
          await db.prepare("DELETE FROM hms.attempts WHERE id=?").run(login);
        }
        await db.prepare("UPDATE hms.users SET hash=? WHERE id=?").run(hash, a.id);
        await db.prepare("DELETE FROM hms.sessions WHERE uid=?").run(a.id);
        await audit(a, root ? "Admin credentials changed" : "Password changed", a.id);
        url.searchParams.delete("tab");
        return back(root ? "Credentials saved. Sign in with your new details." : "Password changed. Sign in again.", "");
      } else if (action === "media") {
        check(
          can(a, "cms.media") && bytes && file instanceof File,
          "Choose an image up to 5 MB.",
        );
        const mime =
          bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
            ? "image/png"
            : bytes[0] === 255 && bytes[1] === 216
              ? "image/jpeg"
              : bytes.toString("ascii", 8, 12) === "WEBP"
                ? "image/webp"
                : "";
        check(mime, "Use PNG, JPEG or WebP.");
        subject = random();
        const { sharedWrites, optimizeMedia, uploadVerified } = await import("@/lib/sharedMedia");
        let body: Uint8Array = bytes;
        let type = mime;
        if (sharedWrites()) {
          const profile = get("profileId");
          check(!profile || /^[a-z0-9-]{1,80}$/.test(profile), "Check the profile ID.");
          const output = await optimizeMedia(bytes, file.type, !!profile);
          const prefix = profile ? "portraits/" + profile : "gallery";
          body = await uploadVerified(prefix + "/" + subject + ".webp", output);
          type = "image/webp";
        }
        await db.prepare("INSERT INTO hms.media VALUES(?,?,?,?)").run(subject, file.name, type, body);
      } else if (["draft", "publish", "restore", "cancel"].includes(action)) {
        check(sections.includes(section) && can(a, "cms." + section));
        subject = section;
        if (action === "cancel") {
          check(can(a, "cms.publish"));
          await db
            .prepare(
              "UPDATE hms.revisions SET live=NULL WHERE id=? AND section=? AND live>?",
            )
            .run(id, section, now);
        } else {
          const raw =
            action === "restore"
              ? (
                  await rows<Revision>(
                    "SELECT content FROM hms.revisions WHERE id=? AND section=?",
                    id,
                    section,
                  )
                )[0]?.content
              : get("content");
          check(
            raw && raw.length < 1000000,
            "Missing content or section too large.",
          );
          const value = upgrade(section, JSON.parse(raw));
          let live = null;
          if (action === "publish") {
            check(can(a, "cms.publish"));
            live = get("schedule") ? Date.parse(get("schedule") + "Z") : now;
            check(
              Number.isFinite(live) && live >= now,
              "Choose a future time in UTC.",
            );
          }
          validate(section, value, await revisions(live ?? now), live !== null);
          if ((section === "management" || section === "clinicalStaff") &&
              process.env.HMS_MEDIA_STORAGE === "supabase") {
            const { mediaPointer } = await import("@/lib/sharedMedia");
            for (const person of value as Content["management"]) {
              if (!person.photo?.startsWith("/api/media/")) continue;
              const mediaId = person.photo.slice("/api/media/".length);
              const [asset] = await rows<{body: Uint8Array}>(
                "SELECT body FROM hms.media WHERE id=? AND mime IN ('image/webp','image/jpeg','image/png')", mediaId);
              check(asset, "This photo is unavailable. Choose another portrait.");
              const pointer = mediaPointer(mediaId, asset.body);
              check(!pointer || pointer.key === "portraits/" + person.id + "/" + mediaId + ".webp",
                "Choose a portrait for the correct team member.");
            }
          }
          if (section === "awards" && live !== null) await checkAwardMedia(value as Content["awards"]);
          await db
            .prepare(
              "INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,?)",
            )
            .run(section, JSON.stringify(value), a.id, now, live);
        }
      } else if (action === "create" || action === "update") {
        const kind = get("kind") as Kind;
        check(kinds.includes(kind));
        const [, , write, statuses] = modules[kind];
        if (action === "update") {
          const entry = (
            await rows<Entry>(
              "SELECT * FROM hms.records WHERE id=? AND kind=?",
              id,
              kind,
            )
          )[0];
          check(
            entry &&
              visible(a, entry) &&
              can(a, write, entry) &&
              statuses.some((s) => s === get("status")),
          );
          const assigned = root ? get("assigned") : entry.assigned;
          check(
            !assigned ||
              (await db
                .prepare(
                  "SELECT id FROM hms.users WHERE id=? AND role!='patient' AND enabled=1",
                )
                .get(assigned)),
            "Unknown staff ID.",
          );
          await db
            .prepare("UPDATE hms.records SET status=?,assigned=? WHERE id=?")
            .run(get("status"), assigned, id);
        } else {
          const self = a.role === "patient";
          const patient = self ? a.id : get("patient");
          const entry = {
            owner: a.id,
            assigned: root ? get("assigned") : self ? "" : a.id,
            dept: root || self ? dept : a.dept,
          };
          check(!self && can(a, write, entry), "Access denied. Use the appointment request form.");
          check(
            !entry.assigned ||
              (await db
                .prepare(
                  "SELECT id FROM hms.users WHERE id=? AND role!='patient' AND enabled=1",
                )
                .get(entry.assigned)),
            "Unknown staff ID.",
          );
          check(
            (kind === "leads" && !patient) ||
              (await db
                .prepare(
                  "SELECT id FROM hms.users WHERE id=? AND role='patient' AND enabled=1",
                )
                .get(patient)),
            "Check patient ID.",
          );
          check(
            entry.dept &&
              (await published()).departments.some((d) => d.id === entry.dept),
            "A department is required.",
          );
          check(
            get("detail") && get("detail").length <= 4000,
            "Enter up to 4000 characters.",
          );
          if (kind === "reports")
            check(
              bytes?.subarray(0, 5).toString() === "%PDF-",
              "Choose a PDF up to 5 MB.",
            );
          subject = random();
          await db
            .prepare("INSERT INTO hms.records VALUES(?,?,?,?,?,?,?,?,?,?)")
            .run(
              subject,
              kind,
              patient,
              entry.dept,
              a.id,
              entry.assigned,
              get("detail"),
              statuses[0],
              now,
              kind === "reports" ? bytes : null,
            );
        }
      } else throw new Invalid("Unknown operation.");
      await audit(a, action, subject);
      return back("Saved");
    });
    if (["publish", "restore", "cancel"].includes(action)) revalidatePath("/", "layout");
    return response;
  } catch (error) {
    if (error instanceof Invalid) return back(error.message);
    if (error instanceof SyntaxError) return back("Check the content format.");
    if (/unique/i.test(String(error)))
      return back("That name is already in use.");
    throw error;
  }
}
