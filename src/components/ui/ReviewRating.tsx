import { Star } from "lucide-react";
import { googleProfile, reviewDate } from "@/lib/feedback";

export function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span role="img" aria-label={rating + " out of 5 stars"} className="inline-flex shrink-0">
      {[0, 1, 2, 3, 4].map(index => (
        <span key={index} className="relative" aria-hidden="true">
          <Star size={size} className="text-current opacity-40" />
          <span className="absolute inset-y-0 left-0 overflow-hidden"
            style={{ width: Math.round(100 * Math.min(1, Math.max(0, rating - index))) + "%" }}>
            <Star size={size} className="max-w-none fill-amber-400 text-amber-400" />
          </span>
        </span>
      ))}
    </span>
  );
}

export function ReviewLink({ mobile = false }: { mobile?: boolean }) {
  const { rating, count, checked, reviews } = googleProfile;
  const label = `Google Reviews · ${rating} out of 5 from ${count} reviews · checked ${reviewDate(checked)}`;
  return (
    <a href={reviews} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
      className={"flex shrink-0 items-center rounded-md focus-visible:outline-offset-2 " +
        (mobile ? "flex-col py-1 text-slate-900 lg:hidden" : "gap-1.5 px-3 py-1.5 text-white")}>
      <span className="inline-flex items-center gap-1 text-xs">
        <strong className="font-numeric">{rating}</strong>
        <Stars rating={rating} size={mobile ? 12 : 14} />
      </span>
      <span className="text-xs font-normal">{mobile ? "Google Maps" : "Google Reviews"}</span>
    </a>
  );
}
