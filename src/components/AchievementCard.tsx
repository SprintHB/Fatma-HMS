import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { achievementPath, type Achievement } from "@/lib/announcements";
import { photoLibrary, photoUrl } from "@/lib/achievementPhotos";

export default function AchievementCard({
  item,
  ivf = false,
}: {
  item: Achievement;
  ivf?: boolean;
}) {
  const { award } = item;
  const Wrapper = ivf ? "div" : "article";
  return (
    <Wrapper
      id={item.id || undefined}
      className="clinical-card flex scroll-mt-36 items-center gap-4 overflow-hidden p-4 sm:gap-6 sm:p-5"
    >
      <div className="relative h-36 w-24 shrink-0 rounded-lg bg-slate-50 sm:h-44 sm:w-28">
        <Image
          fill
          sizes="112px"
          src={photoUrl(award.featured)}
          alt={photoLibrary[award.featured]}
          className="rounded-lg object-contain"
        />
      </div>
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
          {ivf ? award.event : item.category}
        </p>
        <h2 className="mt-2 font-display text-base font-bold leading-snug text-slate-900 sm:text-xl">
          {ivf ? "National Recognition in Fertility Care" : item.title}
        </h2>
        <p className="mt-2 text-sm leading-5 text-slate-600">
          {ivf ? award.recipient + " · " + award.name : item.summary}
        </p>
        <a
          href={achievementPath(award)}
          className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-teal-800 hover:underline"
        >
          View Achievement <ArrowUpRight size={16} aria-hidden />
        </a>
      </div>
    </Wrapper>
  );
}
