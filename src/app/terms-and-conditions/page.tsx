import NoticePage from "@/components/legal/NoticePage";
import { terms } from "@/components/legal/notices";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/terms-and-conditions", terms.title[0] + " | Fatma Hospital", terms.summary[0] + " Effective from 29 December 2026.",
);

export default function Page() {
  return <NoticePage notice={terms} />;
}
