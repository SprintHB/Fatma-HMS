"use client";
import { useEffect, useState, useId, useRef, type FormEvent } from "react";
import { mobile, slots, today, type RequestCatalog, type Option } from "@/lib/requests";
const groups = {
  department: ["Departments", "विभाग"],
  test: ["Diagnostics", "जाँच"],
  consultation: ["Consultation", "परामर्श"],
  package: ["Health packages", "स्वास्थ्य पैकेज"],
  other: ["Help", "सहायता"],
};
function Picker({
  options,
  id,
  select,
  hi,
  label,
}: {
  options: Option[];
  id: string;
  select: (id: string) => void;
  hi: boolean;
  label: string;
}) {
  const uid = useId(),
    [open, setOpen] = useState(false),
    [search, setSearch] = useState(""),
    [active, setActive] = useState(0);
  const name = (o?: Option) => (o ? (hi ? o.hi : o.name) : "");
  const results = options.filter((o) =>
    [o.name, o.hi, o.aliases].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  function choose(o: Option) {
    select(o.id);
    setOpen(false);
    setSearch("");
  }
  useEffect(() => {
    if (open) document.getElementById(uid + active)?.scrollIntoView({ block: "nearest" });
  }, [active, open, uid]);
  return (
    <div className="relative">
      <label className="form-label" htmlFor={uid}>
        {label}
      </label>
      <input
        className="form-control"
        id={uid}
        role="combobox"
        aria-required
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={uid + "list"}
        aria-activedescendant={open && results[active] ? uid + active : undefined}
        autoComplete="off"
        placeholder={hi ? "खोजें या चुनें" : "Search or choose"}
        value={open ? search : name(options.find((o) => o.id === id))}
        onFocus={() => {
          setActive(0);
          setOpen(true);
        }}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setSearch("");
        }}
        onChange={(e) => {
          select("");
          setActive(0);
          setSearch(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            e.stopPropagation();
            setOpen(false);
            setSearch("");
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            setActive(
              Math.max(0, Math.min(results.length - 1, open ? active + (e.key === "ArrowDown" ? 1 : -1) : 0)),
            );
          }
          if (open && e.key === "Enter") {
            e.preventDefault();
            if (results[active]) choose(results[active]);
          }
        }}
      />
      <div
        hidden={!open}
        id={uid + "list"}
        role="listbox"
        aria-label={label}
        className="absolute inset-x-0 z-30 max-h-56 overflow-auto rounded-xl border bg-white p-2 shadow-xl"
      >
        {results.map((o, i) => (
          <div
            key={o.id}
            id={uid + i}
            role="option"
            aria-selected={id === o.id}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(o)}
            className={
              "cursor-pointer rounded-lg p-3 text-sm hover:bg-teal-50 " + (active === i ? "bg-teal-100" : "")
            }
          >
            {results[i - 1]?.category !== o.category && (
              <strong className="block text-xs text-teal-800">{groups[o.category][+hi]}</strong>
            )}
            {name(o)}
          </div>
        ))}
        {!results.length &&
          (hi ? "कोई परिणाम नहीं। अन्य चुनने के लिए खोज हटाएँ।" : "No matches. Clear search to choose Other.")}
      </div>
    </div>
  );
}
export default function RequestForm({
  lab = false,
  initialDoctor = "",
  serviceId = "",
  sourceSection = "general",
  onClose,
}: {
  lab?: boolean;
  initialDoctor?: string;
  serviceId?: string;
  sourceSection?: string;
  onClose?: () => void;
}) {
  const [hi, setHi] = useState(false),
    [catalog, setCatalog] = useState<RequestCatalog>(),
    [retry, reload] = useState(0),
    [failed, setFailed] = useState(false);
  const [context, setContext] = useState(!!(initialDoctor || serviceId)),
    [service, setService] = useState(serviceId),
    [doctor, setDoctor] = useState(initialDoctor),
    [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(0),
    [ref, setRef] = useState("");
  const key = useRef("");
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  useEffect(() => {
    try {
      setHi(localStorage.getItem("fh-language") === "hi");
    } catch {}
  }, []);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch("/api/enquiry", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((c: RequestCatalog) => {
        if (live) {
          setCatalog(c);
          if (initialDoctor) setService(c.doctors.find((d) => d.id === initialDoctor)?.departmentId || "");
        }
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [initialDoctor, retry]);
  const options = (lab ? catalog?.tests : catalog?.services) || [],
    chosen = options.find((o) => o.id === service),
    doctors = catalog?.doctors.filter((d) => d.departmentId === service) || [],
    profile = doctors.find((d) => d.id === doctor);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget,
      data = new FormData(form);
    if (
      !form.checkValidity() ||
      !chosen ||
      !mobile(String(data.get("phone"))) ||
      !String(data.get("name")).trim() ||
      (!lab && !problem.trim()) ||
      (!lab && !context && doctors.length && !doctor) ||
      (lab && service === "other" && !String(data.get("other")).trim())
    ) {
      setError(400);
      form.querySelector<HTMLElement>(!chosen ? '[role="combobox"]' : ":invalid")?.focus();
      return;
    }
    key.current ||= crypto.randomUUID();
    for (const [k, v] of Object.entries({
      source: lab ? "LabReport" : "Appointment",
      department: service,
      doctor,
      language: hi ? "hi" : "en",
      context: context ? "selected" : "general",
      page: location.pathname,
      section: sourceSection,
      submission: key.current,
    }))
      data.set(k, v);
    setBusy(true);
    setError(0);
    try {
      const response = await fetch("/api/enquiry", { method: "POST", body: data });
      const result = await response.json();
      if (response.ok && result.id) setRef(result.id);
      else setError(response.status);
    } catch {
      setError(503);
    } finally {
      setBusy(false);
    }
  }
  const picker = (
    <Picker
      options={options}
      select={(v) => {
        setService(v);
        setDoctor("");
      }}
      hi={hi}
      id={service}
      label={
        lab
          ? t("Type of test", "जाँच का प्रकार")
          : t("Department, speciality or facility", "विभाग, विशेषज्ञता या सुविधा")
      }
    />
  );
  return (
    <section lang={hi ? "hi" : "en"} className="text-slate-900">
      <div className="mb-3 flex gap-1 pr-8">
        {["English", "हिन्दी"].map((s, i) => (
          <button
            type="button"
            key={s}
            aria-pressed={!!i === hi}
            className="rounded-full border px-4 py-2 text-sm font-semibold aria-pressed:bg-teal-800 aria-pressed:text-white"
            onClick={() => {
              setHi(!!i);
              try {
                localStorage.setItem("fh-language", i ? "hi" : "en");
              } catch {}
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <h2 id="modal-heading" className="text-2xl font-bold">
        {lab ? t("Lab report request", "लैब रिपोर्ट का अनुरोध") : t("Book an appointment", "अपॉइंटमेंट लें")}
      </h2>
      {ref ? (
        <div role="status" className="mt-5 space-y-4 rounded-xl bg-teal-50 p-5">
          <strong>
            {ref === "FH-LOCAL-REVIEW" ? t("Development preview", "विकास पूर्वावलोकन") : t("Request received", "अनुरोध प्राप्त हुआ")} · {ref}
          </strong>
          <p>
            {ref === "FH-LOCAL-REVIEW" ? t("No request was sent or saved.", "कोई अनुरोध भेजा या सहेजा नहीं गया।") : lab
              ? t(
                  "Our team will verify your request before contacting you.",
                  "हमारी टीम संपर्क करने से पहले आपके अनुरोध की जाँच करेगी।",
                )
              : t(
                  "This is a request. Staff will contact you to confirm a time.",
                  "यह एक अनुरोध है। समय की पुष्टि के लिए कर्मचारी आपसे संपर्क करेंगे।",
                )}
          </p>
          {onClose && (
            <button className="btn-primary" onClick={onClose}>
              {t("Close", "बंद करें")}
            </button>
          )}
        </div>
      ) : !catalog ? (
        <button disabled={!failed} onClick={() => reload(retry + 1)}>
          {failed
            ? t("Unable to load. Retry", "लोड नहीं हुआ। फिर प्रयास करें")
            : t("Loading…", "लोड हो रहा है…")}
        </button>
      ) : (
        <form noValidate onSubmit={submit} className="mt-3 space-y-4">
          <p className="text-sm text-slate-600">
            {lab
              ? t(
                  "We verify identity and report ownership before release. This form does not grant record access.",
                  "रिपोर्ट देने से पहले पहचान और रिपोर्ट के स्वामित्व की जाँच होगी। यहाँ रिकॉर्ड नहीं खुलेंगे।",
                )
              : t(
                  "Our team will call to confirm your visit. Online requests are not for emergencies.",
                  "हमारी टीम समय की पुष्टि के लिए कॉल करेगी। आपात स्थिति में इस फ़ॉर्म का उपयोग न करें।",
                )}
          </p>
          <input hidden name="website" autoComplete="off" />
          {!lab &&
            (context ? (
              <div className="rounded-xl bg-teal-50 p-4 font-semibold">
                {profile?.name}{" "}
                {chosen ? t(chosen.name, chosen.hi) : t("Selection unavailable", "चयन उपलब्ध नहीं है")}
                <button
                  type="button"
                  className="block py-2 text-sm text-teal-800 underline"
                  onClick={() => {
                    setContext(false);
                    setService("");
                    setDoctor("");
                  }}
                >
                  {t("Switch to general booking", "सामान्य बुकिंग चुनें")}
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {picker}
                <label className="form-label">
                  {t("Doctor", "डॉक्टर")}
                  <select
                    className="form-control"
                    value={doctor}
                    disabled={!doctors.length}
                    required={!!doctors.length}
                    onChange={(e) => setDoctor(e.target.value)}
                  >
                    <option value="">
                      {service && !doctors.length
                        ? t("Staff will assist", "कर्मचारी सहायता करेंगे")
                        : t("Select doctor", "डॉक्टर चुनें")}
                    </option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-label">
                  {t("Preferred date", "पसंदीदा तारीख")}
                  <input type="date" className="form-control" name="date" min={today()} required />
                </label>
                <label className="form-label">
                  {t("Preferred time", "पसंदीदा समय")}
                  <select className="form-control" name="time" required>
                    <option value="">{t("Choose a slot", "समय चुनें")}</option>
                    {slots.map((s, i) => (
                      <option value={s} key={s}>
                        {t(s, ["सुबह 9 से दोपहर 12", "दोपहर 12 से शाम 4", "शाम 4 से रात 8"][i])}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ))}
          {!lab && service === "other" && (
            <p className="text-sm text-teal-800">
              {t(
                "Include the service you need in the problem description.",
                "समस्या के विवरण में आवश्यक सेवा का नाम भी लिखें।",
              )}
            </p>
          )}
          {service.includes("emergency") && (
            <a className="block font-bold text-red-800" href={"tel:" + catalog.emergency}>
              {t("Emergency? Call now", "आपातकाल में तुरंत कॉल करें")} {catalog.emergency}
            </a>
          )}
          <label className="form-label">
            {lab
              ? t("Patient full name as registered", "पंजीकृत पूरा नाम")
              : t("Patient full name", "मरीज़ का पूरा नाम")}
            <input name="name" className="form-control" autoComplete="name" required maxLength={120} />
          </label>
          <label className="form-label">
            {lab ? t("WhatsApp mobile number", "व्हाट्सऐप मोबाइल नंबर") : t("Mobile number", "मोबाइल नंबर")}
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              className="form-control"
              maxLength={20}
              required
            />
          </label>
          {lab && (
            <>
              <label className="form-label">
                {t("Date of test", "जाँच की तारीख")}
                <input className="form-control" type="date" name="date" max={today()} required />
              </label>
              {picker}
              {service === "other" && (
                <label className="form-label">
                  {t("Test name or description", "जाँच का नाम या विवरण")}
                  <input className="form-control" name="other" maxLength={120} required />
                </label>
              )}
              <label className="form-label">
                {t("Patient ID or receipt (optional)", "मरीज़ आईडी या रसीद (वैकल्पिक)")}
                <input className="form-control" name="reference" maxLength={100} />
              </label>
            </>
          )}
          <label className="form-label">
            {lab
              ? t("Additional information (optional)", "अतिरिक्त जानकारी (वैकल्पिक)")
              : t("Problem description", "समस्या का विवरण")}
            <textarea
              className="form-control"
              rows={3}
              name="problem"
              required={!lab}
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              maxLength={1000}
              placeholder={
                lab
                  ? ""
                  : t(
                      "Briefly describe your health concern or reason for visiting the hospital.",
                      "अपनी स्वास्थ्य समस्या या अस्पताल आने का कारण संक्षेप में बताएं।",
                    )
              }
            />
            <span className="block text-right text-xs">{problem.length}/1000</span>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 size-5 shrink-0 accent-teal-700" required name="consent" />
            {t(
              "I consent to Fatma Hospital using these details to contact me about my request.",
              "मैं फ़ातमा अस्पताल को इस अनुरोध के लिए मेरी जानकारी का उपयोग कर मुझसे संपर्क करने की सहमति देता/देती हूँ।",
            )}
          </label>
          {!!error && (
            <p role="alert" className="text-sm text-red-800">
              {error === 429
                ? t(
                    "Too many attempts. Please wait a minute and try again.",
                    "बहुत अधिक प्रयास हुए। एक मिनट बाद फिर प्रयास करें।",
                  )
                : error === 400
                  ? t(
                      "Check the selection, required fields, date, Indian mobile number and consent.",
                      "चयन, आवश्यक फ़ील्ड, तारीख, भारतीय मोबाइल नंबर और सहमति जाँचें।",
                    )
                  : error === 409
                    ? t(
                        "Duplicate submission. Contact the hospital to check your request.",
                        "अनुरोध दोबारा मिला। पुष्टि के लिए अस्पताल से संपर्क करें।",
                      )
                    : t(
                        "Could not submit. Please try again later.",
                        "अनुरोध जमा नहीं हुआ। कृपया बाद में पुनः प्रयास करें।",
                      )}
            </p>
          )}
          <button disabled={busy || (context && !chosen)} className="btn-primary w-full">
            {busy
              ? t("Sending…", "भेज रहे हैं…")
              : lab
                ? t("Request lab report", "रिपोर्ट अनुरोध भेजें")
                : t("Request appointment", "अपॉइंटमेंट का अनुरोध करें")}
          </button>
        </form>
      )}
    </section>
  );
}
