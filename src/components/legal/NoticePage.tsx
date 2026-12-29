import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import NoticeBody from "./NoticeBody";
import type { Notice } from "./notices";

export default function NoticePage({ notice }: { notice: Notice }) {
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <NoticeBody notice={notice} />
      <Footer />
    </>
  );
}
