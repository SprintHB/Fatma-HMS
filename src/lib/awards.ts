export const awardTemplate = {
  title: "", subtitle: "", description: "", recipients: "", issuingOrganization: "",
  year: "", photos: [] as string[], certificate: "", approved: false, published: false,
};
export type Recognition = typeof awardTemplate;

// The first visible item in CMS order is featured in the milestones strip.
export function awardAsset(path: string) {
  return /^\/images\/(?:[\w &-]+\/)*[\w &-]+\.webp$|^\/api\/media\/[a-f0-9]{64}$/.test(path);
}

export function verifiedAward(item: Recognition) {
  const date = item.year.trim();
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const validDate = !date || (date <= today && (/^\d{4}$/.test(date) ||
    (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().startsWith(date))));
  const media = [...item.photos, ...(item.certificate ? [item.certificate] : [])];
  return item.approved === true && !!item.title.trim() && !!item.description.trim() &&
    validDate && media.length > 0 && media.every(awardAsset);
}
