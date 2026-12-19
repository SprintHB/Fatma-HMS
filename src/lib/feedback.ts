// Manually checked on the hospital's Google Maps Reviews tab. Refresh all three fields together.
export const googleProfile = {
  rating: 4.1,
  count: 419,
  checked: "2026-12-19",
  reviews: "https://www.google.com/maps/place/Fatma+Hospital/@25.786107,87.501542,17z/data=!4m8!3m7!1s0x39eff8551bde0113:0x9d672be0383a2808!8m2!3d25.786107!4d87.501542!9m1!1b1!16s%2Fg%2F11gcx_pqp5",
  write: "https://search.google.com/local/writereview?placeid=ChIJEwHeG1X47zkRCCg6OOArZ50",
};

export const feedbackTemplate = {
  name: "", quote: "", rating: 0, date: "", hospitalCollected: false,
  consentConfirmed: false, approved: false, published: false,
};
export type Feedback = typeof feedbackTemplate;

export function readyForDisplay(item: Feedback) {
  if (!item || item.hospitalCollected !== true || item.consentConfirmed !== true ||
      item.approved !== true || item.published !== true) return false;
  const { name, quote, rating, date } = item;
  return typeof name === "string" && !!name.trim() && name.length <= 70 &&
    typeof quote === "string" && !!quote.trim() && quote.length <= 650 &&
    !/@|https?:|www\.|(?:\d[\s()+.-]*){7}/i.test(name + " " + quote) &&
    Number.isInteger(rating) && rating >= 1 && rating <= 5 &&
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date) &&
    date <= new Date(Date.now() + 19800000).toISOString().slice(0, 10);
}

export function publicFeedback(items: Feedback[]) {
  return items.filter(readyForDisplay).map(({ name, quote, rating, date }) => ({ name, quote, rating, date }));
}

export function reviewDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
}
