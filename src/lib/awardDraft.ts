import "server-only";
import { awardTemplate, type Recognition } from "./awards";
import { upgrade } from "./catalog";
import { rows } from "./store";

// No factual attribution or sample evidence in the public catalog.
export function awardDraft(content?: string): Recognition[] {
  return content ? upgrade("awards", JSON.parse(content)) as Recognition[] : [{
    ...awardTemplate,
    title: "Corona Warrior Award",
    subtitle: "Honouring Courage, Compassion & Commitment",
    description: "A tribute to the courage and compassion of doctors caring for patients during the COVID-19 pandemic.",
  }];
}

export async function latestAwards() {
  const [row] = await rows<{content: string}>(
    "SELECT content FROM hms.revisions WHERE section='awards' ORDER BY id DESC LIMIT 1",
  );
  return awardDraft(row?.content);
}
