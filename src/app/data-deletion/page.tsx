import NoticePage from "@/components/legal/NoticePage";
import { deletion } from "@/components/legal/notices";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/data-deletion", deletion.title[0] + " | Fatma Hospital", deletion.summary[0] + " Effective from 29 December 2026.",
);

export default function Page() {
  return <NoticePage notice={deletion} />;
}
