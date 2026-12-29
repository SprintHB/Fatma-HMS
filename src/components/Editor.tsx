"use client";
import { ivfFields, type IvfCopy } from "@/lib/ivf";
import PortraitPicker from "./admin/PortraitPicker";
import TeamSection from "./about/TeamSection";
import { teamProfile, type TeamProfile } from "@/lib/teamProfiles";
import { doctorOptions, medicalTeams } from "@/lib/doctorServices";
import { useState } from "react";
import type { Section } from "@/lib/catalog";

type Value = string | number | boolean | Value[] | { [key: string]: Value };
function Field({
  value,
  label,
  change,
  template,
  mediaEnabled,
  profile,
  preview,
}: {
  value: Value;
  label: string;
  change: (v: Value) => void;
  template?: Value;
  mediaEnabled?: boolean;
  profile?: string;
  preview: boolean;
}) {
  const team = label === "clinicalStaff" || label === "management";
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
              ? (label === "DOCTORS" ? item.name : item.title) ||
                item.name ||
                item.heading ||
                item.question ||
                item.label
              : "";
          const archived = item && typeof item === "object" && !Array.isArray(item) && item.archived;
          const sample = Array.isArray(template) ? template[0] : undefined;
          const body = (
            <Field
              profile={mediaEnabled && team && item && typeof item === "object" && !Array.isArray(item) ? String(item.id) : undefined}
              value={item}
              label={String(i + 1)}
              preview={preview || (label === "DOCTORS" && !!item && typeof item === "object" && !Array.isArray(item) && item.id === "dr-sumit-kumar")}
              template={sample}
              change={(v) => change(value.map((x, n) => (n === i ? v : x)))}
            />
          );
          return (
            <div key={i} className="min-w-0 rounded-xl border p-3">
              {typeof item === "object" ? (
                <details>
                  <summary>
                    {i + 1}. {String(title || label)}{archived ? " (archived)" : ""}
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
                        change(team ? (copy as TeamProfile[]).map((p, index) => ({ ...p, displayOrder: index + 1 })) : copy);
                      }}
                    >
                      Move up
                    </button>
                  )}
                  {!team && label !== "testimonials" && label !== "DOCTORS" && <button
                    type="button"
                    className="secondary"
                    onClick={() => change([...value, item])}
                  >
                    Duplicate
                  </button>}
                  {label !== "DOCTORS" && !team && <button
                    type="button"
                    className="secondary"
                    onClick={() => change(value.filter((_, n) => n !== i))}
                  >
                    Remove
                  </button>}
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
                team ? teamProfile(crypto.randomUUID(), Math.max(0, ...(value as TeamProfile[]).map(p => p.displayOrder)) + 1)
                  : label === "DOCTORS"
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
        {Object.entries(value).filter(([key]) => label !== "followUp" || key !== "whatsapp").map(([key, v]) => (
          profile && key === "photo" && !preview ?
            <PortraitPicker key={profile} portal profile={profile} value={String(v)}
              change={photo => change({...value,photo,approved:false,published:false})} /> :
          profile && key === "id" ? null :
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
            change={(next) => change({
              ...value, [key]: next,
              ...(key === "archived" && next ? { published: false, ...("onlineBooking" in value ? { onlineBooking: false } : {}) } : {}),
              ...("approved" in value && !["displayOrder","approved","published","archived"].includes(key)
                ? { approved: false, published: false } : {}),
            })}
          />
        ))}
      </div>
    );
  if (!preview && label === "medicalTeam" && typeof value === "string")
    return <label>Medical team<select value={value} onChange={e => change(e.target.value)}>
      {Object.entries(medicalTeams).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select></label>;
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
      ) : value.length > 100 || ["quote","text","overview","message","treatment","description","hospitalResponsibilities","partnerResponsibilities","consultationProcess"].includes(label) || ["privacy", "terms"].includes(label) ? (
        <textarea value={value} onChange={(e) => change(e.target.value)} />
      ) : (
        <input list={label === "hero" ? "public-photos" : undefined} value={value} onChange={(e) => change(e.target.value)} />
      )}
    </label>
  );
}
export function IvfFields({ value, change }: { value: IvfCopy; change: (copy: IvfCopy) => void }) {
  return <div className="my-5 grid gap-4">
    {(Object.keys(ivfFields) as (keyof IvfCopy)[]).map(key => {
      const props = {
        className: "form-control mt-1", value: value[key],
        onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
          change({ ...value, [key]: event.target.value }),
      };
      return <label key={key} className="text-sm font-semibold text-slate-700">{ivfFields[key]}
        {["heading", "image", "imageAlt", "appointmentCTA"].includes(key)
          ? <input {...props} /> : <textarea {...props} rows={3} />}
      </label>;
    })}
  </div>;
}

export default function Editor({
  area,
  section,
  initial,
  template,
  publish,
  mediaEnabled,
}: {
  area: string;
  section: Section;
  initial: string;
  template: string;
  publish: boolean;
  mediaEnabled?: boolean;
}) {
  const [value, set] = useState<Value>(() => JSON.parse(initial) as Value);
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
      {section === "HOSPITAL_CONFIG" && <p>Public contacts only. Confirm changed numbers with FH before marking verified. Keep emergency and helpline visible. Choose one WhatsApp destination. Patient follow-up appears only on Contact Us. Leave youtubeUrl blank until the hospital supplies its channel.</p>}
      {section === "DOCTORS" && <p>Use one permanent ID per doctor. Use title for the public specialty or clinical designation. Employment, services, prior qualifications, highlights and schedules are internal. Dr. Sumit Kumar is archived. Keep the separate intensivist Dr. Kumar Sumit under review until FH confirms identity. Select all verified services. Leave unconfirmed classifications unchecked. Use a department ID and a public media path for the portrait. Confirm details and portrait approval before publishing.</p>}
      {(section === "clinicalStaff" || section === "management") && <p>Save a draft to retain the selected portrait. Changing a portrait clears approval and publication in the edited draft. Management requires a designation. Clinical support requires a designation or qualifications. Department and biography are optional. Local display of the supplied profiles does not record client approval. Mark approved only after FH confirms the details and portrait. Select published to show on About Us. Move up renumbers the list.</p>}
      {section === "testimonials" && <p>Hospital feedback only. Never copy Google reviews. Use the exact wording, permitted display name, original whole-star rating (1–5) and date (YYYY-MM-DD). Confirm written permission for public display and check for sensitive information before approval. Leave published off to hide an entry, then publish the section to apply changes.</p>}
      {section === "awards" && <p>Save a draft before opening the private preview. Enter only confirmed recipients, issuer and year (YYYY or YYYY-MM-DD). Leave unknown details blank. Use a hospital-authorized WebP photo or certificate from /images/ or /api/media/. Keep originals outside the project. Move up sets display order. The first published award appears in homepage milestones. Confirm the wording, evidence and image permissions before checking approved and published. To withdraw, clear published and publish the section.</p>}
      {section === "institution" && <p>Enter a YouTube link in videoUrl for the About page or clear it to hide the video. Use leadership for the founder’s message and additional approved messages. The signature is optional.</p>}
      {section === "hospitalImages" && <p>Choose an approved photograph from public media or enter its path, then describe the image in heroAlt.</p>}
      {["institution", "awards"].includes(section) && <p>Only mark completed, client-approved items as published. Use public media paths for photographs and logos.</p>}
      {preview && (section === "clinicalStaff" || section === "management") && (
        <TeamSection horizontal={section === "clinicalStaff"} title={section === "clinicalStaff" ? "Clinical Support Team" : "Leadership & Management Team"}
          profiles={[...(value as TeamProfile[])].sort((a,b) => a.displayOrder - b.displayOrder)} />
      )}
      {section === "ivf" && !preview ? <>
        <IvfFields value={value as IvfCopy} change={copy => set({ ...(value as IvfCopy), ...copy })} />
        <label>Published <input type="checkbox" checked={Boolean((value as Record<string,Value>).published)}
          onChange={e => set({ ...(value as IvfCopy), published: e.target.checked })} /></label>
      </> : <Field
        value={value}
        mediaEnabled={mediaEnabled}
        change={set}
        label={section}
        preview={preview}
        template={JSON.parse(template)}
      />}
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
