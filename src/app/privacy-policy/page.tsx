import NoticePage from "@/components/legal/NoticePage";
import { privacy } from "@/components/legal/notices";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/privacy-policy", privacy.title[0] + " | Fatma Hospital", privacy.summary[0] + " Effective from 29 December 2026.",
);

export default function Page() {
  return <NoticePage notice={privacy} />;
}
