"use client";
import { useEffect, useState, useId, useRef, type FormEvent } from "react";
import ProblemSuggestions from "./ProblemSuggestions";
import { mobile, slots, today, type RequestCatalog, type Option } from "@/lib/requests";
// Older browsers may support getRandomValues but lack randomUUID.
function submissionId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
}
const groups = {
  department: ["Departments", "विभाग"],
  test: ["Diagnostics", "जाँच"],
  consultation: ["Consultation", "परामर्श"],
  package: ["Health packages", "स्वास्थ्य पैकेज"],
  other: ["Help", "सहायता"],
};
function Picker({
  custom,
  options,
  id,
  select,
  hi,
  label,
}: {
  custom?: string;
  options: Option[];
  id: string;
  select: (id: string, text?: string) => void;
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
  const editable = custom !== undefined;
  const typed = search.trim();
  if (editable && typed)
    results.push({
      id: "other",
      category: "other",
      aliases: "",
      name: 'Use "' + typed + '"',
      hi: '"' + typed + '" चुनें',
    });
  function choose(o: Option) {
    select(o.id, o.id === "other" ? typed : "");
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
        maxLength={editable ? 150 : undefined}
        value={open ? search : custom || name(options.find((o) => o.id === id))}
        onFocus={() => {
          setSearch(custom || "");
          setActive(0);
          setOpen(true);
        }}
        onClick={() => {
          if (!open) setSearch(custom || "");
          setOpen(true);
        }}
        onBlur={() => {
          setOpen(false);
          setSearch("");
        }}
        onChange={(e) => {
          select(editable && e.target.value.trim() ? "other" : "", e.target.value);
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
          if (!e.nativeEvent.isComposing && open && e.key === "Enter") {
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
        className="absolute inset-x-0 z-30 break-words max-h-40 overflow-auto rounded-xl border bg-white p-2 shadow-xl"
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
            {!(editable && o.id === "other") && results[i - 1]?.category !== o.category && (
              <strong className="block text-xs text-teal-800">{groups[o.category][+hi]}</strong>
            )}
            {name(o)}
          </div>
        ))}
        {!results.length &&
          (hi
            ? "कोई परिणाम नहीं। अन्य चुनने के लिए खोज हटाएँ।"
            : "No matches. Clear search to choose Other.")}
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
    [errorMessage, setErrorMessage] = useState(""),
    [ref, setRef] = useState("");
  const [invalid, setInvalid] = useState("");
  const hint = (field: string, en: string, hindi: string) =>
    invalid === field && (
      <span role="alert" className="block text-sm text-red-800">
        {t(en, hindi)}
      </span>
    );
  const [custom, setCustom] = useState("");
  const [preference, setPreference] = useState("");
  const key = useRef<string | null>(null);
  const lastSubmission = useRef("");
  if (key.current === null) key.current = submissionId();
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
      (lab && service === "other" && !custom.trim())
    ) {
      setError(400);
      const bad = form.querySelector<HTMLInputElement>(":invalid");
      const field = !chosen
        ? "service"
        : !String(data.get("name")).trim()
          ? "name"
          : !mobile(String(data.get("phone")))
            ? "phone"
            : !lab && !problem.trim()
              ? "problem"
              : bad?.name || "";
      setInvalid(field);
      form
        .querySelector<HTMLElement>(
          field === "service" ? '[role="combobox"]' : field ? '[name="' + field + '"]' : ":invalid",
        )
        ?.focus();
      return;
    }
    if (lab && service === "other") data.set("other", custom.trim());
    if (!lab && !context) setPreference(data.get("date") + " · " + data.get("time"));
    for (const [k, v] of Object.entries({
      source: lab ? "LabReport" : "Appointment",
      department: service,
      doctor,
      language: hi ? "hi" : "en",
      context: context ? "selected" : "general",
      page: location.pathname,
      section: sourceSection,
    }))
      data.set(k, v);
    const fingerprint = JSON.stringify(
      Array.from(data.entries(), ([k, v]) => [k, typeof v === "string" ? v : v.name]),
    );
    if (lastSubmission.current && lastSubmission.current !== fingerprint) key.current = submissionId();
    lastSubmission.current = fingerprint;
    const submissionKey = key.current ?? submissionId();
    key.current = submissionKey;
    data.set("submission", submissionKey);
    data.set("idempotency_key", submissionKey);
    setInvalid("");
    setBusy(true);
    setError(0);
    setErrorMessage("");
    try {
      const response = await fetch("/api/enquiry", { method: "POST", body: data });
      const result = await response.json();
      if (response.status === 201 && typeof result.id === "string" && result.id.startsWith(lab ? "FH-LAB-" : "FH-OPD-")) setRef(result.id);
      else {
        setError(response.status);
        if (typeof result.error === "string") setErrorMessage(result.error);
      }
    } catch {
      setError(503);
    } finally {
      setBusy(false);
    }
  }
  const picker = (
    <div>
      <Picker
        options={lab ? options.filter((o) => o.id !== "other") : options}
        custom={lab ? custom : undefined}
        select={(v, text) => {
          setCustom(text || "");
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
      {hint(
        "service",
        lab ? "Enter a test name" : "Choose a service",
        lab ? "जाँच का नाम भरें" : "सेवा चुनें",
      )}
    </div>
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
      {lab && (
        <p className="text-xs font-bold tracking-widest text-teal-800">
          {t("DIAGNOSTIC SERVICES", "जाँच सेवाएँ")}
        </p>
      )}
      <h2 id="modal-heading" className="text-2xl font-bold">
        {lab ? t("Request lab report", "लैब रिपोर्ट का अनुरोध") : t("Book an appointment", "अपॉइंटमेंट लें")}
      </h2>
      {ref ? (
        <div role="status" className="mt-5 space-y-4 rounded-xl bg-teal-50 p-5">
          <strong>
            ✓{" "}
            {lab
                ? t("Lab report request submitted successfully", "लैब रिपोर्ट का अनुरोध सफलतापूर्वक जमा हुआ")
                : t("Appointment request submitted successfully", "अपॉइंटमेंट का अनुरोध सफलतापूर्वक जमा हुआ")}
            <span className="block">{ref}</span>
          </strong>
          {!lab && chosen && (
            <p>
              {t(chosen.name, chosen.hi)}
              <br />
              {profile?.name}
              <br />
              {preference}
            </p>
          )}
          <p>
            {lab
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
              {t("Done", "हो गया")}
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
        <form onChange={() => setInvalid("")} noValidate onSubmit={submit} className="mt-3 space-y-4">
          <p className="text-sm text-slate-600">
            {lab
              ? t(
                  "Enter your test details. Our team will verify your request and contact you.",
                  "जाँच का विवरण भरें। हमारी टीम अनुरोध की जाँच कर आपसे संपर्क करेगी।",
                )
              : t(
                  "Our team will call to confirm your visit. Online requests are not for emergencies.",
                  "हमारी टीम समय की पुष्टि के लिए कॉल करेगी। आपात स्थिति में इस फ़ॉर्म का उपयोग न करें।",
                )}
          </p>
          {process.env.NODE_ENV === "development" && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950">
              {catalog.unavailable
                ? t("Preview only. Requests are not saved.", "केवल पूर्वावलोकन। अनुरोध सेव नहीं होगा।")
                : t("Live form. Hospital staff will see this request.", "यह अनुरोध अस्पताल के कर्मचारियों को दिखाई देगा।")}
            </p>
          )}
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
                    name="doctor"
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
                  {hint("doctor", "Choose a doctor", "डॉक्टर चुनें")}
                </label>
                <label className="form-label">
                  {t("Preferred date", "पसंदीदा तारीख")}
                  <input type="date" className="form-control" name="date" min={today()} required />
                  {hint("date", "Choose today or later", "आज या बाद की तारीख चुनें")}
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
                  {hint("time", "Choose a time", "समय चुनें")}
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
            {hint("name", "Enter your name", "अपना नाम भरें")}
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
            {hint("phone", "Enter a valid Indian mobile number", "सही भारतीय मोबाइल नंबर भरें")}
          </label>
          {lab && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="form-label">
                  {t("Date of test", "जाँच की तारीख")}
                  <input className="form-control" type="date" name="date" max={today()} required />
                  {hint("date", "Choose today or earlier", "आज या पहले की तारीख चुनें")}
                </label>
                {picker}
              </div>
              <label className="form-label">
                {t("Patient ID or receipt (optional)", "मरीज़ आईडी या रसीद (वैकल्पिक)")}
                <input className="form-control" name="reference" maxLength={100} />
              </label>
            </>
          )}
          {!lab && (
            <div className="form-label">
              <label htmlFor="appointment-problem">{t("Problem description", "समस्या का विवरण")}</label>
              <ProblemSuggestions key={service} service={service} hi={hi} value={problem} onChange={(next) => {
                setProblem(next);
                if (invalid === "problem") setInvalid("");
                if (error === 400) setError(0);
              }} />
              <textarea
                id="appointment-problem"
                className="form-control"
                rows={3}
                name="problem"
                required
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                maxLength={1000}
                placeholder={t(
                  "What is bothering you? How long has it been?",
                  "क्या परेशानी है? कब से है?",
                )}
              />
              <span className="block text-right text-xs">{problem.length}/1000</span>
              {hint("problem", "Describe your concern", "समस्या का विवरण भरें")}
            </div>
          )}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 size-5 shrink-0 accent-teal-700" required name="consent" />
            {t(
              "I consent to Fatma Hospital using these details to contact me about my request.",
              "मैं फ़ातमा अस्पताल को इस अनुरोध के लिए मेरी जानकारी का उपयोग कर मुझसे संपर्क करने की सहमति देता/देती हूँ।",
            )}
          </label>
          {hint("consent", "Consent is required", "सहमति आवश्यक है")}
          {!!error && (
            <p role="alert" className="text-sm text-red-800">
              {errorMessage || (error === 429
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
                        "An active booking request already exists for this doctor and date.",
                        "इस डॉक्टर और तारीख के लिए एक सक्रिय अनुरोध पहले से मौजूद है।",
                      )
                    : t(
                        "Could not submit. Please try again later.",
                        "अनुरोध जमा नहीं हुआ। कृपया बाद में पुनः प्रयास करें।",
                      ))}
            </p>
          )}
          <button disabled={busy || (context && !chosen)} className="btn-primary w-full">
            {busy
              ? t("Sending…", "भेज रहे हैं…")
              : lab
                ? t("Request lab report", "रिपोर्ट अनुरोध भेजें")
                : t("Request appointment", "अपॉइंटमेंट का अनुरोध करें")}
          </button>
          <p className="text-center text-xs text-slate-600">
            {lab
              ? t(
                  "Reports are released only after patient verification.",
                  "मरीज़ की पहचान की पुष्टि के बाद ही रिपोर्ट दी जाती है।",
                )
              : t(
                  "Staff will call to confirm your appointment.",
                  "कर्मचारी अपॉइंटमेंट की पुष्टि के लिए कॉल करेंगे।",
                )}
          </p>
        </form>
      )}
    </section>
  );
}
