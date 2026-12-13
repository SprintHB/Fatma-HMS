"use client";
import { doctorOptions } from "@/lib/doctorServices";
import { useState } from "react";
import { defaults, upgrade, type Section } from "@/lib/catalog";

type Value = string | number | boolean | Value[] | { [key: string]: Value };
function Field({
  value,
  label,
  change,
  template,
  preview,
}: {
  value: Value;
  label: string;
  change: (v: Value) => void;
  template?: Value;
  preview: boolean;
}) {
  if (value === null)
    return (
      <label>
        {label}
        <input defaultValue="" onChange={(e) => change(e.target.value)} />
      </label>
    );
  if (Array.isArray(value))
    return (
      <div className="grid min-w-0 gap-3">
        <strong>
          {label} · {value.length}
        </strong>
        {value.map((item, i) => {
          const title =
            item && typeof item === "object" && !Array.isArray(item)
              ? item.title ||
                item.name ||
                item.heading ||
                item.question ||
                item.label
              : "";
          const sample = Array.isArray(template) ? template[0] : undefined;
          const body = (
            <Field
              value={item}
              label={String(i + 1)}
              preview={preview}
              template={sample}
              change={(v) => change(value.map((x, n) => (n === i ? v : x)))}
            />
          );
          return (
            <div key={i} className="min-w-0 rounded-xl border p-3">
              {typeof item === "object" ? (
                <details>
                  <summary>
                    {i + 1}. {String(title || label)}
                  </summary>
                  {body}
                </details>
              ) : (
                body
              )}
              {!preview && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {i > 0 && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        const copy = [...value];
                        copy.splice(i, 1);
                        copy.splice(i - 1, 0, item);
                        change(copy);
                      }}
                    >
                      Move up
                    </button>
                  )}
                  {label !== "DOCTORS" && <button
                    type="button"
                    className="secondary"
                    onClick={() => change([...value, item])}
                  >
                    Duplicate
                  </button>}
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => change(value.filter((_, n) => n !== i))}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {!preview && (
          <button
            className="secondary"
            type="button"
            onClick={() =>
              change([
                ...value,
                label === "DOCTORS"
                  ? { ...doctorOptions, published: false, onlineBooking: false, id: "", name: "", title: "", departmentId: "", qualification: "", schedule: "", image: "", highlights: [] }
                  : Array.isArray(template)
                  ? (template[0] ?? "")
                  : (value[0] ?? ""),
              ])
            }
          >
            Add item from template
          </button>
        )}
      </div>
    );
  if (typeof value === "object")
    return (
      <div className="grid min-w-0 gap-4 py-3">
        {Object.entries(value).map(([key, v]) => (
          <Field
            key={key}
            value={v}
            label={key}
            preview={preview}
            template={
              template &&
              typeof template === "object" &&
              !Array.isArray(template)
                ? template[key]
                : undefined
            }
            change={(next) => change({ ...value, [key]: next })}
          />
        ))}
      </div>
    );
  if (preview)
    return (
      <div className="break-words">
        <strong className="text-xs uppercase text-teal-700">{label}</strong>
        <p className="whitespace-pre-line">{String(value)}</p>
      </div>
    );
  return (
    <label>
      {label}
      {typeof value === "boolean" ? (
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => change(e.target.checked)}
        />
      ) : typeof value === "number" ? (
        <input
          type="number"
          value={value}
          onChange={(e) => change(Number(e.target.value))}
        />
      ) : value.length > 100 || ["text","overview","message","treatment","description","hospitalResponsibilities","partnerResponsibilities","consultationProcess"].includes(label) || ["privacy", "terms"].includes(label) ? (
        <textarea value={value} onChange={(e) => change(e.target.value)} />
      ) : (
        <input list={label === "hero" ? "public-photos" : undefined} value={value} onChange={(e) => change(e.target.value)} />
      )}
    </label>
  );
}
export default function Editor({
  area,
  section,
  initial,
  publish,
}: {
  area: string;
  section: Section;
  initial: string;
  publish: boolean;
}) {
  const [value, set] = useState<Value>(() => upgrade(section, JSON.parse(initial)) as Value);
  const [preview, toggle] = useState(false);
  return (
    <form className="panel grid gap-5" action="/api/portal" method="post">
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="tab" value="cms" />
      <input type="hidden" name="section" value={section} />
      <input type="hidden" name="content" value={JSON.stringify(value)} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{section}</h2>
        <button
          type="button"
          className="secondary"
          onClick={() => toggle(!preview)}
        >
          {preview ? "Edit" : "Preview fields"}
        </button>
      </div>
      {section === "HOSPITAL_CONFIG" && <p>Public contacts only. Confirm changed numbers with FH before marking verified. Keep emergency and helpline visible. Choose one WhatsApp destination.</p>}
      {section === "DOCTORS" && <p>Use one permanent ID per doctor. Select all verified services. Leave unconfirmed classifications unchecked. Use a department ID and a public media path for the portrait.</p>}
      {section === "awards" && <p>For the Corona Warrior Award, enter the exact certificate title, recipients, issuer and year once verified.</p>}
      {section === "institution" && <p>Use leadership for the founder’s message and additional approved messages. The signature is optional.</p>}
      {section === "hospitalImages" && <p>Choose an approved photograph from public media or enter its path, then describe the image in heroAlt.</p>}
      {["ivf", "institution", "awards"].includes(section) && <p>Only mark completed, client-approved items as published. Use public media paths for photographs and logos.</p>}
      <Field
        value={value}
        change={set}
        label={section}
        preview={preview}
        template={JSON.parse(JSON.stringify(defaults[section]))}
      />
      <div className="sticky bottom-0 flex flex-wrap items-end gap-3 border-t bg-white py-3">
        <button name="action" value="draft">
          Save draft
        </button>
        {publish && (
          <>
            <label>
              Schedule in UTC (optional)
              <input name="schedule" type="datetime-local" />
            </label>
            <button name="action" value="publish">
              Approve & publish
            </button>
          </>
        )}
      </div>
    </form>
  );
}
