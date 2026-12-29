import "server-only";
import { catalog, upgrade, type Catalog, type Section } from "./catalog";
import { postgres, rows } from "./database";
import { site } from "./store";

export function referencesImage(data: Catalog, path: string) {
  return data.management.some(p => p.photo === path) ||
    data.clinicalStaff.some(p => p.photo === path) ||
    data.awards.some(a => a.photos.includes(path) || a.certificate === path) ||
    data.institution.leadership.some(p => p.published && (p.photo === path || p.signature === path)) ||
    (data.homepage.sections.includes("Gallery") && data.homepage.gallery.includes(path)) ||
    [data.hospitalImages.about, data.hospitalImages.hero, data.hospitalImages.consultation].some(url => url === path) ||
    data.DOCTORS.some(d => d.image === path) || data.BLOG_POSTS.some(p => p.coverImage === path) ||
    (data.ivf.published && data.ivf.image === path);
}

type ImageRow = { mime: string; body: Uint8Array };
type VisibilityRow = ImageRow & { linked: boolean; sections: Partial<Record<Section, unknown>> | null };

export async function libraryImage(id: string) {
  const path = "/api/media/" + id;
  if (!postgres) {
    const [image] = await rows<ImageRow>("SELECT mime,body FROM hms.media WHERE id=?", id);
    return image && { image, visible: referencesImage(await site(), path) };
  }
  // One snapshot per browser miss. Rank before filtering to exclude superseded
  // references. Never send the entire doctor roster or page catalog over the wire.
  const [image] = await rows<VisibilityRow>(`
    WITH target AS (SELECT ?::text AS path), latest AS (
      SELECT DISTINCT ON (section) section,content FROM hms.revisions
      WHERE live<=? AND section IN ('management','clinicalStaff','awards','institution','homepage','hospitalImages','ivf')
      ORDER BY section,live DESC,id DESC
    )
    SELECT mime,body,
      (SELECT jsonb_object_agg(section,content::jsonb) FROM latest WHERE strpos(content,target.path)>0) AS sections,
      EXISTS (
        SELECT 1 FROM public.doctors WHERE is_active AND id<>'dr-sumit-kumar' AND portrait_url=target.path
        UNION ALL SELECT 1 FROM public.blogs b JOIN public.doctors d ON d.id=b.author_doctor_id
          WHERE d.is_active AND d.id<>'dr-sumit-kumar' AND b.status='published' AND b.cover_image_url=target.path
        UNION ALL SELECT 1 FROM public.announcements WHERE image_url=target.path
          AND (status='published' OR (status='scheduled' AND starts_at IS NOT NULL))
          AND (starts_at IS NULL OR starts_at<=now()) AND (ends_at IS NULL OR ends_at>now())
        UNION ALL SELECT 1 FROM public.events WHERE banner_image_url=target.path
          AND status='published' AND (ends_at IS NULL OR ends_at>now())
      ) AS linked
    FROM hms.media CROSS JOIN target WHERE id=?`, path, Date.now(), id);
  if (!image) return null;
  const content = Object.fromEntries(Object.entries(image.sections ?? {}).map(([key,value]) =>
    [key, upgrade(key as Section, value)]));
  return { image, visible: image.linked || (!!image.sections && referencesImage(catalog(content), path)) };
}
