import Image from "next/image";
import { type AwardDetails } from "@/lib/announcements";
import { photoLibrary, photoUrl } from "@/lib/achievementPhotos";

const fields = {
  slug: "Detail page slug",
  recipient: "Recipient",
  name: "Award",
  event: "Event",
  conference: "Conference",
  dates: "Event dates",
  location: "Location",
  theme: "Theme",
  doctorId: "Doctor profile ID (optional)",
} as const;
export default function AwardFields({
  award,
  change,
  publish,
  status,
}: {
  award: AwardDetails;
  change: (value: AwardDetails) => void;
  publish: boolean;
  status: string;
}) {
  function patch(update: Partial<AwardDetails>) {
    change({ ...award, ...update });
  }
  return (
    <fieldset className="min-w-0 space-y-4 rounded-xl border border-teal-100 p-4 md:col-span-2">
      <legend className="px-2 font-bold text-teal-800">Award details</legend>
      <div className="grid gap-3 md:grid-cols-2">
        {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
          <label key={k}>
            {fields[k]}
            <input
              className="mt-1 block w-full rounded-lg border p-2 font-normal"
              maxLength={k === "slug" ? 120 : 240}
              value={award[k]}
              onChange={(e) => patch({ [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <label className="block">
        Featured photograph
        <select
          className="mt-1 block w-full rounded-lg border p-2 font-normal"
          value={award.featured}
          onChange={(e) =>
            patch({
              featured: e.target.value,
              gallery: award.gallery.filter((id) => id !== e.target.value),
            })
          }
        >
          {Object.entries(photoLibrary).map(([id, alt]) => (
            <option key={id} value={id}>
              {alt}
            </option>
          ))}
        </select>
      </label>
      <p>Gallery · Select up to six in display order</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {Object.entries(photoLibrary).map(([id, alt]) => {
          const featured = award.featured === id,
            index = award.gallery.indexOf(id);
          return (
            <label key={id} className="rounded-lg border p-2 text-xs">
              <span className="relative mb-2 block h-24">
                <Image
                  src={photoUrl(id)}
                  fill
                  sizes="140px"
                  alt={alt}
                  className="object-contain"
                />
              </span>
              {featured ? (
                "Featured"
              ) : (
                <>
                  <input
                    type="checkbox"
                    aria-label={alt}
                    checked={index >= 0}
                    disabled={index < 0 && award.gallery.length === 6}
                    onChange={(e) =>
                      patch({
                        gallery: e.target.checked
                          ? [...award.gallery, id]
                          : award.gallery.filter((x) => x !== id),
                      })
                    }
                  />{" "}
                  {index >= 0 ? "Photo " + (index + 1) : "Include"}
                </>
              )}
            </label>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4">
        {(
          [
            ["about", "About Us"],
            ["ivf", "IVF page"],
            ["review", "Show draft on localhost"],
            ["approved", "Approved for publication"],
          ] as const
        ).map(([k, label]) => (
          <label key={k}>
            <input
              type="checkbox"
              disabled={
                (k === "approved" && !publish) ||
                (k === "review" && status !== "draft")
              }
              checked={award[k]}
              onChange={(e) => patch({ [k]: e.target.checked })}
            />{" "}
            {label}
          </label>
        ))}
      </div>
      <p className="text-xs font-normal text-slate-600">
        A doctor ID links the award to that profile. Publishing requires
        approval and a future expiry. Unpublishing or archiving ends local
        review.
      </p>
    </fieldset>
  );
}
