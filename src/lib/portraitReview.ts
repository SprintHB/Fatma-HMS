import "server-only";
import { can, current, rows } from "./store";
import { defaults, upgrade, type Content } from "./catalog";

import { localReview, type Group } from "./localPortraits";
export { localReview, portrait } from "./localPortraits";

export async function mayReview(groups: Group[]) {
  if (!localReview) return false;
  const actor = await current();
  return actor && actor.role !== "patient" && groups.every(group => can(actor, "cms." + group));
}

// Use the latest saved content, including drafts, without writing a revision.
export async function latestProfiles<G extends Group>(group: G): Promise<Content[G]> {
  const [row] = await rows<{content: string}>(
    "SELECT content FROM hms.revisions WHERE section=? ORDER BY id DESC LIMIT 1", group);
  return row ? upgrade(group, JSON.parse(row.content)) as Content[G] : defaults[group];
}
