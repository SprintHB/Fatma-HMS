import "server-only";
import { defaults, upgrade, type Content } from "./catalog";
import { rows, type Revision } from "./store";
import { ivfLabel } from "./ivf";

const initial = {
  ...defaults.ivf,
  heading: ivfLabel,
  overview: "Fertility consultations are available at Fatma Hospital. If you choose IVF, we coordinate your care with an associated fertility centre where the procedures take place.",
  consultation: "At Fatma Hospital, we listen to your concerns, review your health history and talk about what matters most to you.",
  guidance: "We explain your options in plain language, including what IVF involves, so you can ask questions and decide at your own pace.",
  referral: "If you choose IVF, we coordinate your referral and explain the next steps. An associated fertility centre performs the IVF procedures.",
  image: "/images/home_hero/fatma-hospital-consultation-hero.webp",
  imageAlt: "A doctor speaking with a couple during a consultation at Fatma Hospital",
  appointmentCTA: "Book a Consultation",
};

export async function latestIvf() {
  const [row] = await rows<Revision>("SELECT id,content FROM hms.revisions WHERE section='ivf' ORDER BY id DESC LIMIT 1");
  const value = row ? upgrade("ivf", JSON.parse(row.content)) as Content["ivf"] : initial;
  return { value, revision: String(row?.id ?? 0) };
}
