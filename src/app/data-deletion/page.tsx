import NoticePage from "@/components/legal/NoticePage";
import { deletion } from "@/components/legal/notices";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/data-deletion", deletion.title[0] + " | Fatma Hospital", deletion.summary[0], { index: false },
);

export default function Page() {
  return <NoticePage notice={deletion} />;
}
