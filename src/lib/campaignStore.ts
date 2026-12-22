import { localReview } from "@/lib/localReview";
import "server-only";
import { cache } from "react";
import { publicOnly, rows } from "./database";
import { cleanCopy, type CampaignCopy } from "./ayushman";

const initialCopy: CampaignCopy = {
  overview: "Questions about eligibility, treatment costs or seeing a doctor? Talk to our team before you visit.",
  eligibility: "Check the official PM-JAY portal to see if your name is listed. A callback cannot confirm eligibility.",
  treatments: "Ask which hospitals and treatments are covered. PM-JAY coverage at Fatma Hospital is unconfirmed.",
  consultation: "Call before you travel to ask about doctor availability, consultation fees and what to bring.",
  overviewHi: "आयुष्मान कार्ड, इलाज के खर्च या डॉक्टर से मिलने के बारे में कोई सवाल है? आने से पहले हमसे बात करें।",
  eligibilityHi: "सरकारी पोर्टल पर देखें कि आपका नाम सूची में है या नहीं। सिर्फ़ फ़ोन पर बात करने से पात्रता तय नहीं होती।",
  treatmentsHi: "पहले पता करें कि योजना में कौन सा इलाज कहाँ मिलता है। फ़ातमा अस्पताल में इस योजना के तहत इलाज की पुष्टि अभी नहीं हुई है।",
  consultationHi: "आने से पहले पूछ लें कि डॉक्टर कब मिलेंगे, कितनी फ़ीस लगेगी और कौन से कागज़ साथ लाने हैं।",
};

export async function campaign(draft = false, review = false) {
  if (publicOnly) return localReview && review && !draft ? { copy: cleanCopy(initialCopy), revision: "0" } : null;
  const [row] = await rows<{id:string;content:string}>(
    "SELECT id,content FROM hms.revisions WHERE section='ayushman' " +
    (draft ? "ORDER BY id DESC LIMIT 1" : "AND live<=? ORDER BY live DESC,id DESC LIMIT 1"),
    ...(draft ? [] : [Date.now()])
  );
  if (localReview && review && !draft && !row) return { copy: cleanCopy(initialCopy), revision: "0" };
  const value = row ? JSON.parse(row.content) : initialCopy;
  const copy = cleanCopy(value);
  if (!draft && (value.published !== true || !Object.values(copy).every(Boolean))) return null;
  return {copy, revision: String(row?.id ?? 0)};
}

export const publicCampaign = cache(async function publicCampaign() {
  try { return (await campaign(false, true))?.copy; }
  catch { console.error("Campaign content unavailable."); }
});
