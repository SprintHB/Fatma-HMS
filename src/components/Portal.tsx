import { ReportEntry } from "./modals/HmsModals";
import AppointmentCta from "./about/AppointmentCta";
import { awardDraft } from "@/lib/awardDraft";
import { serviceLabels } from "@/lib/doctorServices";
import { publicOnly } from "@/lib/database";
import Link from "next/link";
import { Activity, ArrowUpRight, ShieldCheck } from "lucide-react";
import {
  can,
  adminLogin,
  current,
  revisions,
  grants,
  kinds,
  modules,
  rows,
  site,
  visible,
  type Entry,
  type Kind,
  type Revision,
  type Role,
  type User,
} from "@/lib/store";
import { DATA_SCOPES } from "./portal/admin/permissions";
import { localReview } from "@/lib/portraitReview";
import { sections, defaults, upgrade } from "@/lib/catalog";
import Editor from "./Editor";
import "./portal.css";

type Area = "admin" | "staff" | "patient";
const loginCopy = {
  patient: {
    heading: "Your lab reports",
    hint: "Use your patient ID and password to view your reports.",
    label: "Patient ID",
    submit: "Sign in to view reports",
    color: "bg-sky-900",
  },
  staff: {
    heading: "Staff sign in",
    hint: "Use your hospital staff credentials to open your workspace.",
    label: "Staff ID",
    submit: "Sign in to staff workspace",
    color: "bg-teal-900",
  },
  admin: {
    heading: "Administrator sign in",
    hint: "Access is restricted to hospital administrators.",
    label: "Administrator ID",
    submit: "Sign in to administration",
    color: "bg-slate-900",
  },
} as const;
const endpoint = "/api/portal";
const stamp = (at: number) =>
  new Date(at).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
export default async function Portal({
  area,
  query,
}: {
  area: Area;
  query: Record<string, string>;
}) {
  const login = loginCopy[area];
  const a = publicOnly ? null : await current();
  if (area === "patient" && query.tab === "reports" && a?.role !== "patient") {
    return (
      <main className="min-h-screen bg-slate-50 px-3 py-8">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-5 shadow-lg sm:p-8">
          <Link className="mb-5 block font-bold text-teal-800" href="/">← Fatma Hospital</Link>
          <ReportEntry />
        </div>
      </main>
    );
  }
  if (publicOnly) {
    const { HOSPITAL_CONFIG } = await site();
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
        <div className="clinical-card max-w-md p-6">
          <h1 className="font-display text-2xl font-bold">{login.heading}</h1>
          <p className="my-4">Online sign-in is temporarily unavailable. Please call the hospital for assistance.</p>
          <a className="btn-primary" href={`tel:${HOSPITAL_CONFIG.helplinePhone}`}>Call {HOSPITAL_CONFIG.helplineDisplay}</a>
          <Link prefetch={false} className="mt-4 block font-semibold text-teal-800" href="/">Return to Fatma Hospital</Link>
        </div>
      </main>
    );
  }
  const root = a?.role === "root",
    patient = a?.role === "patient";
  const title =
    area === "admin"
      ? "Administration"
      : area === "patient"
        ? "Patient portal"
        : "Staff workspace";
  const message = query.message && (
    <p
      role="status"
      className="mb-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-950"
    >
      {String(query.message).slice(0, 110)}
    </p>
  );
  const brand = (
    <Link prefetch={false} href="/" className="flex items-center gap-2 text-lg font-bold">
      <Activity size={27} /> Fatma Hospital
    </Link>
  );

  if (!a || area !== (root ? "admin" : patient ? "patient" : "staff"))
    return (
      <main className="workspace grid min-h-screen place-items-center bg-slate-100 p-4">
        <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-xl">
          <div className={login.color + " p-8 text-white"}>
            {brand}
            <h1 className="mt-8 text-3xl font-bold">{login.heading}</h1>
            <p className="mt-2 text-sm leading-6 text-white/90">{login.hint}</p>
          </div>
          <form action={endpoint} method="post" className="grid gap-5 p-8">
            {message}
            <input type="hidden" name="area" value={area} />
            {area === "patient" && <input type="hidden" name="tab" value="reports" />}
            {area === "staff" && query.tab === "cms" && query.section === "awards" && <>
              <input type="hidden" name="tab" value="cms" />
              <input type="hidden" name="section" value="awards" />
            </>}
            <label>
              {login.label}
              <input name="id" required autoComplete={`section-${area} username`} />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                autoComplete={`section-${area} current-password`}
              />
            </label>
            <button name="action" value="login">
              {login.submit}
            </button>
          </form>
        </div>
      </main>
    );
  const available = kinds.filter((k) =>
    patient
      ? !["notes", "leads"].includes(k)
      : can(a, modules[k][1]) || can(a, modules[k][2]),
  );
  const editable = sections.filter((s) => can(a, "cms." + s));
  const tabs: Record<string, string> = { overview: "Overview" };
  if (root)
    Object.assign(tabs, { accounts: "Accounts", roles: "Roles & permissions" });
  for (const k of available) tabs[k] = modules[k][0];
  if (can(a, "doctors.read")) tabs.doctors = "Doctor roster";
  if (editable.length) tabs.cms = "Website CMS";
  if (can(a, "cms.media")) tabs.media = "Public media";
  if (can(a, "audit_logs.read")) tabs.audit = "Activity log";
  const loginId = root ? await adminLogin() : a.id;
  tabs.password = root ? "My login credentials" : "My password";
  const tab = Object.hasOwn(tabs, query.tab) ? query.tab : "overview";
  const section = editable.find((s) => s === query.section) ?? editable[0];
  const shared = (
    <>
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="tab" value={tab} />
    </>
  );
  const roles =
    root && ["accounts", "roles"].includes(tab)
      ? await rows<Role>("SELECT * FROM hms.roles ORDER BY name")
      : [];
  const accounts =
    root &&
    (["accounts", "roles"].includes(tab) || available.includes(tab as Kind))
      ? await rows<User>(
          "SELECT id,name,role,dept,enabled FROM hms.users WHERE role!='root' ORDER BY name",
        )
      : [];
  const { departments } = await site();
  const department = (value = "", required = false) => (
    <label>
      Department
      <select name="dept" defaultValue={value} required={required}>
        <option value="">Select department</option>
        {departments.map((d) => (
          <option value={d.id} key={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </label>
  );
  const assign = (value = "") =>
    root && (
      <label>
        Assigned staff
        <select name="assigned" defaultValue={value}>
          <option value="">Unassigned</option>
          {accounts
            .filter((u) => u.role !== "patient" && u.enabled)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} · {u.id}
              </option>
            ))}
        </select>
      </label>
    );
  const kind = tab as Kind;
  const list = available.includes(kind);
  const filters: string[] = [];
  const params: string[] = [];
  if (list) {
    filters.push("kind=?");
    params.push(kind);
  }
  if (patient) {
    filters.push("patient=? AND kind NOT IN ('notes','leads')");
    params.push(a.id);
  } else if (!root) {
    const scopes = available
      .filter((k) => !list || k === kind)
      .flatMap((k) => {
        const scope = a.permissions[modules[k][1]];
        if (!scope || (scope === "department" && !a.dept)) return [];
        params.push(k);
        if (scope === "all") return ["kind=?"];
        params.push(scope === "department" ? a.dept : a.id);
        const column = {
          own: "owner",
          assigned: "assigned",
          department: "dept",
        }[scope];
        return ["(kind=? AND " + column + "=?)"];
      });
    filters.push("(" + (scopes.join(" OR ") || "1=0") + ")");
  }
  const where = filters.length ? " WHERE " + filters.join(" AND ") : "";
  const entries = list
    ? (
        await rows<Entry>(
          "SELECT id,kind,patient,dept,owner,assigned,detail,status,at,file IS NOT NULL attachment FROM hms.records" +
            where +
            " ORDER BY at DESC",
          ...params,
        )
      ).filter((e) => visible(a, e))
    : [];
  const counts =
    tab === "overview"
      ? await rows<{ kind: string; total: number }>(
          "SELECT kind,COUNT(*) AS total FROM hms.records" +
            where +
            " GROUP BY kind",
          ...params,
        )
      : [];
  const history =
    tab === "cms"
      ? await rows<Revision>(
          "SELECT id,author,at,live,CASE WHEN row_number() OVER (ORDER BY id DESC)=1 THEN content ELSE NULL END AS content FROM hms.revisions WHERE section=? ORDER BY id DESC",
          section,
        )
      : [];
  return (
    <div className="workspace min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="shrink-0 bg-teal-950 p-5 text-white md:sticky md:top-0 md:h-screen md:w-64 md:overflow-auto">
        {brand}
        <p className="mb-6 mt-8 text-xs uppercase tracking-widest text-teal-200">
          {title}
        </p>
        <nav className="flex gap-1 overflow-auto md:flex-col">
          {Object.entries(tabs).map(([key, label]) => (
            <a
              key={key}
              href={"?tab=" + key}
              aria-current={tab === key ? "page" : undefined}
              className="whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-teal-900 aria-[current]:bg-teal-700"
            >
              {label}
            </a>
          ))}
        </nav>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-6xl p-5 lg:p-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b pb-5">
          <div>
            <h1 className="text-2xl font-bold">{tabs[tab]}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {a.name} · {loginId} · {a.roleName}
            </p>
          </div>
          <form action={endpoint} method="post">
            {shared}
            <button name="action" value="logout">
              Sign out
            </button>
          </form>
        </header>
        {message}
        {tab === "overview" && (
          <>
            <div className="mb-6 rounded-2xl bg-gradient-to-r from-teal-800 to-cyan-700 p-7 text-white">
              <ShieldCheck />
              <h2 className="mt-5 text-2xl font-bold">Welcome, {a.name}</h2>
              <p className="mt-2 text-sm">
                {a.dept
                  ? departments.find((d) => d.id === a.dept)?.name
                  : title}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(tabs)
                .filter(([k]) => !["overview", "password"].includes(k))
                .map(([k, v]) => (
                  <a
                    key={k}
                    href={"?tab=" + k}
                    className="panel hover:border-teal-600"
                  >
                    <ArrowUpRight className="float-right text-teal-700" />
                    <strong>{v}</strong>
                    <p className="mt-4 text-sm text-slate-500">
                      {available.includes(k as Kind)
                        ? (counts.find((c) => c.kind === k)?.total ?? 0) +
                          " records"
                        : "Open section"}
                    </p>
                  </a>
                ))}
            </div>
            {Object.keys(tabs).length === 2 && (
              <p>No modules assigned. Contact your administrator.</p>
            )}
          </>
        )}
        {tab === "roles" &&
          [null, ...roles].map((r) => (
            <details key={r?.id ?? "new"} className="panel mb-3">
              <summary>
                {r
                  ? r.name +
                    " · " +
                    accounts.filter((u) => u.role === r.id).length +
                    " accounts"
                  : "+ Create role"}
              </summary>
              <form method="post" action={endpoint} className="mt-5 grid gap-4">
                {shared}
                <input type="hidden" name="id" value={r?.id ?? ""} />
                <label>
                  Role name
                  <input required name="name" defaultValue={r?.name} />
                </label>
                <p className="text-sm">
                  Own covers records the staff member created. Assigned covers
                  records allocated to them. Department covers their unit.
                  Website, roster and audit permissions apply globally.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {grants.map((g) => (
                    <label key={g.code}>
                      {g.label}
                      <select
                        name={g.code}
                        defaultValue={
                          JSON.parse(r?.grants ?? "{}")[g.code] ?? ""
                        }
                      >
                        <option value="">No access</option>
                        {(g.code.startsWith("cms.") ||
                        ["audit_logs.read", "doctors.read"].includes(g.code)
                          ? ["all"]
                          : DATA_SCOPES
                        ).map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <button name="action" value="role">
                  Save role
                </button>
                {r && (
                  <label>
                    <input
                      type="checkbox"
                      required
                      name="confirm"
                      form={"delete-" + r.id}
                    />{" "}
                    Confirm deletion of this role
                  </label>
                )}
              </form>
              {r && (
                <form id={"delete-" + r.id} method="post" action={endpoint}>
                  {shared}
                  <input type="hidden" name="id" value={r.id} />
                  <button className="danger" name="action" value="deleteRole">
                    Delete role
                  </button>
                </form>
              )}
            </details>
          ))}
        {tab === "accounts" &&
          [null, ...accounts].map((u) => (
            <details className="panel mb-3" key={u?.id ?? "new"}>
              <summary>
                {u
                  ? u.name +
                    " · " +
                    u.id +
                    " · " +
                    (roles.find((r) => r.id === u.role)?.name ?? "Patient") +
                    (u.enabled ? "" : " · Inactive")
                  : "+ Create staff or patient account"}
              </summary>
              <form
                method="post"
                action={endpoint}
                className="mt-5 grid gap-4 sm:grid-cols-2"
              >
                {shared}
                <input type="hidden" name="editing" value={u ? "yes" : "no"} />
                <label>
                  Login ID
                  <input
                    required
                    name="id"
                    readOnly={!!u}
                    defaultValue={u?.id}
                  />
                </label>
                <label>
                  Full name
                  <input required name="name" defaultValue={u?.name} />
                </label>
                <label>
                  Role
                  <select name="role" defaultValue={u?.role ?? ""} required>
                    <option value="">Choose role</option>
                    {(!u || u.role === "patient") && (
                      <option value="patient">Patient</option>
                    )}
                    {u?.role !== "patient" &&
                      roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                  </select>
                </label>
                {department(u?.dept)}
                <label>
                  {u ? "Reset password (optional)" : "Password"}
                  <input
                    type="password"
                    name="password"
                    required={!u}
                    minLength={12}
                    autoComplete="new-password"
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="enabled"
                    defaultChecked={!u || !!u.enabled}
                  />{" "}
                  Active account
                </label>
                <button name="action" value="account">
                  Save account
                </button>
              </form>
            </details>
          ))}
        {available.includes(kind) && (
          <>
            {patient&&kind==="appointments"&&<div className="rounded-xl bg-teal-800 p-4"><AppointmentCta/></div>}
            {!patient && can(a, modules[kind][2]) && (
              <details className="panel mb-5">
                <summary>
                  + {patient ? "Request appointment" : "Add record"}
                </summary>
                <form
                  action={endpoint}
                  method="post"
                  encType="multipart/form-data"
                  className="mt-5 grid gap-4"
                >
                  {shared}
                  <input type="hidden" name="kind" value={kind} />
                  {!patient && (
                    <label>
                      Patient ID{kind === "leads" ? " (optional)" : ""}
                      <input name="patient" required={kind !== "leads"} />
                    </label>
                  )}
                  {(root || patient) && department("", true)}
                  {assign()}
                  <label>
                    {kind === "appointments"
                      ? "Preferred doctor, date and time"
                      : "Details"}
                    <textarea name="detail" required maxLength={4000} />
                  </label>
                  {kind === "reports" && (
                    <label>
                      Report PDF · 5 MB maximum
                      <input
                        type="file"
                        name="file"
                        accept="application/pdf"
                        required
                      />
                    </label>
                  )}
                  <button name="action" value="create">
                    Submit
                  </button>
                </form>
              </details>
            )}
            {!entries.some((e) => e.kind === kind) && (
              <p>No records to display.</p>
            )}
            {entries
              .filter((e) => e.kind === kind)
              .map((e) => (
                <article key={e.id} className="panel mb-3">
                  <strong className="text-teal-800">{e.status}</strong> ·{" "}
                  {stamp(e.at)}
                  <p className="my-2 text-sm text-slate-500">
                    {e.patient} · {e.dept}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{e.detail}</p>
                  {!!e.attachment && (
                    <a
                      className="font-bold text-teal-800"
                      href={"/api/report/" + e.id}
                    >
                      Download PDF ↓
                    </a>
                  )}
                  {!patient &&
                    can(a, modules[kind][2], e) &&
                    (root || modules[kind][3].length > 1) && (
                      <form
                        method="post"
                        action={endpoint}
                        className="mt-4 flex flex-wrap items-end gap-3"
                      >
                        {shared}
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="kind" value={kind} />
                        {assign(e.assigned)}
                        <label>
                          Status
                          <select name="status" defaultValue={e.status}>
                            {modules[kind][3].map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        </label>
                        <button name="action" value="update">
                          Update
                        </button>
                      </form>
                    )}
                </article>
              ))}
          </>
        )}
        {tab === "doctors" &&
          (await revisions()).DOCTORS.filter(d => d.published && !d.archived).map((d) => (
            <article className="panel mb-3" key={d.id}>
              <strong>{d.name}</strong>
              <p>
                {d.qualification} · {d.departmentId}
              </p>
              <p>{d.employment}</p>
              <p>{Object.entries(d.services).filter(([, enabled]) => enabled)
                .map(([key]) => serviceLabels[key as keyof typeof serviceLabels]).join(" · ")}</p>
              <p>{d.availability || d.schedule}</p>
              <p>{d.onlineBooking ? "Online booking enabled" : "Contact hospital for appointments"}</p>
            </article>
          ))}
        {tab === "cms" && (
          <>
            <nav className="mb-5 flex flex-wrap gap-2">
              {editable.map((s) => (
                <a
                  key={s}
                  className={
                    "rounded-lg px-3 py-2 text-sm " +
                    (section === s ? "bg-teal-800 text-white" : "bg-white")
                  }
                  href={"?tab=cms&section=" + s}
                >
                  {s.replaceAll("_", " ")}
                </a>
              ))}
            </nav>
            {section === "hospitalImages" && can(a, "cms.media") && (
              <datalist id="public-photos">
                {(await rows<{ name: string; id: string }>("SELECT name,id FROM hms.media ORDER BY name")).map(m =>
                  <option key={m.id} value={"/api/media/" + m.id}>{m.name}</option>
                )}
              </datalist>
            )}
            {history[0]?.content && ["DOCTORS", "management", "clinicalStaff"].includes(section) && (
              <p className="mb-3 text-sm text-slate-700">This saved revision takes precedence over the default roster. Compare permanent IDs and review custom fields before publishing.</p>
            )}
            {localReview && ["DOCTORS", "management", "clinicalStaff"].includes(section) && (
              <a className="mb-4 inline-block font-semibold text-teal-800 underline" href={"/admin/preview/" + (section === "DOCTORS" ? "doctors" : "about")}>Preview saved profiles</a>
            )}
            {section === "awards" && <a className="mb-4 inline-block font-semibold text-teal-800 underline"
              href="/staff/preview/awards#milestones" target="_blank" rel="noopener">Preview saved awards on Home and About Us</a>}
            <Editor
              key={section + ":" + history[0]?.id}
              area={area}
              section={section}
              template={JSON.stringify(defaults[section])}
              initial={section === "awards" ? JSON.stringify(awardDraft(history[0]?.content)) : history[0]?.content ? JSON.stringify(upgrade(section, JSON.parse(history[0].content))) : JSON.stringify(defaults[section])}
              mediaEnabled={process.env.HMS_MEDIA_STORAGE === "supabase" && can(a,"cms.media")}
              publish={can(a, "cms.publish")}
            />
            <h2 className="mb-3 mt-8 font-bold">Revision history</h2>
            {history.map((r) => (
              <form
                key={r.id}
                className="panel mb-2 flex flex-wrap items-center justify-between gap-3 text-sm"
                action={endpoint}
                method="post"
              >
                {shared}
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="section" value={section} />
                <span>
                  #{r.id} · {r.author} ·{" "}
                  {r.live
                    ? (r.live > Date.now() ? "Scheduled " : "Published ") +
                      stamp(r.live)
                    : "Draft " + stamp(r.at)}
                </span>
                <button name="action" value="restore">
                  Restore as draft
                </button>
                {r.live && r.live > Date.now() && can(a, "cms.publish") ? (
                  <button name="action" value="cancel">
                    Cancel schedule
                  </button>
                ) : null}
              </form>
            ))}
          </>
        )}
        {tab === "media" && (
          <>
            <form
              className="panel mb-5 grid gap-4"
              method="post"
              action={endpoint}
              encType="multipart/form-data"
            >
              {shared}
              <label>
                Public images only · PNG, JPEG or WebP up to 5 MB
                <input
                  type="file"
                  name="file"
                  required
                  accept="image/png,image/jpeg,image/webp"
                />
              </label>
              <button name="action" value="media">
                Upload image for review
              </button>
            </form>
            {(
              await rows<{ name: string; id: string }>(
                "SELECT name,id FROM hms.media ORDER BY name",
              )
            ).map((m) => (
              <label key={m.id} className="panel mb-3 block">
                {m.name}
                <input readOnly value={"/api/media/" + m.id} />
                <a href={"/api/media/" + m.id} target="_blank" rel="noopener">Preview image</a>
              </label>
            ))}
          </>
        )}
        {tab === "audit" &&
          (
            await rows<{
              actor: string;
              action: string;
              subject: string;
              at: number;
            }>("SELECT * FROM hms.audit ORDER BY at DESC LIMIT 250")
          ).map((e, i) => (
            <p className="border-b py-3 text-sm break-all" key={i}>
              {stamp(e.at)} · {e.actor} · {e.action} · {e.subject}
            </p>
          ))}
        {tab === "password" && (
          <form className="panel grid gap-4" method="post" action={endpoint}>
            {shared}
            {root && (
              <label>
                Administrator login ID
                <input name="login" required minLength={2} maxLength={64}
                  defaultValue={loginId} autoComplete="username" />
                <span className="text-xs font-normal">Use 2–64 letters, numbers or . _ @ + -</span>
              </label>
            )}
            <label>
              Current password
              <input name="old" required type="password" autoComplete="current-password" />
            </label>
            <label>
              New password · 12 characters minimum
              <input name="password" type="password" required minLength={12} maxLength={256} autoComplete="new-password" />
            </label>
            {root && (
              <label>
                Confirm new password
                <input name="confirm" type="password" required minLength={12} maxLength={256} autoComplete="new-password" />
              </label>
            )}
            <button name="action" value="password">
              {root ? "Save credentials and sign out" : "Change password and sign out"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
