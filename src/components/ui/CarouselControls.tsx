"use client";

import { useEffect, useState, type RefObject } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CarouselControlsProps = {
  trackRef: RefObject<HTMLDivElement | null>;
  itemCount: number;
  itemLabel: string;
  resetKey?: string;
  responsive?: boolean;
};

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

export default function CarouselControls({
  trackRef,
  itemCount,
  itemLabel,
  resetKey,
  responsive = false,
}: CarouselControlsProps) {
  const [positions, setPositions] = useState(itemCount);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    track.scrollTo({ left: 0, behavior: "auto" });
    setActiveIndex(0);

    const updateActiveIndex = () => {
      const trackLeft = track.getBoundingClientRect().left;
      const cards = Array.from(track.children).filter(
        (card): card is HTMLElement => card instanceof HTMLElement,
      );
      if (cards.length === 0) return;

      const nearestIndex = cards.reduce(
        (nearest, card, index) => {
          const distance = Math.abs(card.getBoundingClientRect().left - trackLeft);
          return distance < nearest.distance ? { index, distance } : nearest;
        },
        { index: 0, distance: Number.POSITIVE_INFINITY },
      ).index;
      setActiveIndex(nearestIndex);
    };

    const resize = () => {
      const first = track.firstElementChild;
      if (!first) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = first.getBoundingClientRect().width + gap;
      setPositions(1 + Math.round((track.scrollWidth - track.clientWidth) / step));
      updateActiveIndex();
    };
    track.addEventListener("scroll", updateActiveIndex, { passive: true });
    const observer = new ResizeObserver(resize);
    observer.observe(track);
    resize();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", updateActiveIndex);
    };
  }, [itemCount, resetKey, trackRef]);

  if (itemCount < 1 || positions <= 1) return null;

  const scrollToIndex = (index: number) => {
    const card = trackRef.current?.children[index];
    if (card instanceof HTMLElement) {
      card.scrollIntoView({ behavior: getScrollBehavior(), inline: "start", block: "nearest" });
    }
  };

  const scrollByCard = (direction: -1 | 1) => {
    const track = trackRef.current;
    const firstCard = track?.firstElementChild;
    if (!track || !(firstCard instanceof HTMLElement)) return;
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: getScrollBehavior(),
    });
  };

  return (
    <div role="group" className={`mt-3 flex items-center justify-between gap-3 ${responsive ? "" : "md:hidden"}`} aria-label={`${itemLabel} carousel controls`}>
      <div className="flex min-w-0 flex-1 items-center justify-center overflow-x-auto">
        {Array.from({ length: positions }, (_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Show ${itemLabel} group ${index + 1} of ${positions}`}
            aria-pressed={activeIndex === index}
            onClick={() => scrollToIndex(index)}
            className="grid size-8 shrink-0 place-items-center rounded-full"
          >
            <span className={`h-2 rounded-full ${activeIndex === index ? "w-5 bg-teal-700" : "w-2 bg-slate-300"}`} />
          </button>
        ))}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label={`Previous ${itemLabel}`}
          disabled={activeIndex === 0}
          onClick={() => scrollByCard(-1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-teal-600 hover:text-teal-700 active:scale-[0.98] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Next ${itemLabel}`}
          disabled={activeIndex >= positions - 1}
          onClick={() => scrollByCard(1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-teal-600 hover:text-teal-700 active:scale-[0.98] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
