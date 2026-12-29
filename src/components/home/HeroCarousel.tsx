"use client";

import Image from "next/image";
import { HeartPulse, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const slides = [
  ["entrance", "Welcome to Fatma Hospital", "Your health. Our commitment.", "", "object-[48%_48%] lg:object-[50%_45%]"],
  ["hero-smile", "Expertise you can trust", "Experienced hands. Compassionate hearts.", "Medical team in a hospital corridor", "object-[52%_35%] lg:object-[50%_40%]"],
  ["consultation-hero", "Care that puts you first", "Personalized care at every step.", "A doctor listening to a family during a consultation", "object-[38%_38%] lg:object-[45%_40%]"],
  ["infrastructure", "Equipped to care", "Modern facilities. Dedicated care.", "Overview of reception and critical care facilities", "object-[55%_50%] lg:object-center"],
  ["happy-journey-home", "Compassion beyond treatment", "Supporting your journey home.", "A patient with a care team preparing to leave hospital", "object-[65%_38%] lg:object-[60%_40%]"],
] as const;

export default function HeroCarousel({ hero, heroAlt }: { hero: string; heroAlt: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [active, setActive] = useState(0);
  const [requested, request] = useState(0);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [mounted, setMounted] = useState([0]);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [error, setError] = useState<number | null>(null);
  const playing = visible && !paused && !hover && !focus;
  const ready = loaded.includes(active);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setPaused(motion.matches);
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(frame.current!);
    updateMotion();
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  function prepare(index: number) {
    setMounted(previous => previous.includes(index) ? previous : [...previous, index]);
  }

  useEffect(() => {
    if (loaded.includes(requested)) setActive(requested);
  }, [requested, loaded]);

  useEffect(() => {
    if (!playing || !ready || requested !== active) return;
    const next = (active + 1) % slides.length;
    const preload = window.setTimeout(() => prepare(next), 4000);
    const advance = window.setTimeout(() => request(next), 6000);
    return () => {
      clearTimeout(preload);
      clearTimeout(advance);
    };
  }, [active, playing, ready, requested]);

  function select(index: number) {
    const target = (index + slides.length) % slides.length;
    prepare(target);
    request(target);
  }

  return (
    <div
      ref={frame}
      role="region"
      aria-label="Hospital highlights"
      aria-roledescription="carousel"
      className="relative mx-auto w-full max-w-[610px] overflow-hidden rounded-2xl bg-[#0B1D3A] text-white shadow-card sm:rounded-[1.7rem]"
      onPointerEnter={e => setHover(e.pointerType === "mouse")}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false); }}
      onKeyDown={e => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          select(active + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className="relative aspect-video touch-pan-y bg-slate-100"
        onTouchStart={e => {
          const point = e.touches[0];
          touch.current = { x: point.clientX, y: point.clientY };
        }}
        onTouchEnd={e => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current.x;
          const dy = e.changedTouches[0].clientY - touch.current.y;
          if (Math.abs(dx) > Math.max(40, Math.abs(dy))) select(active + (dx < 0 ? 1 : -1));
          touch.current = null;
        }}
      >
        {slides.map(([file, , , alt, position], index) => mounted.includes(index) && (
          <Image key={file} unoptimized={!index && hero.startsWith("/api/")}
            src={index ? `/images/home_hero/fatma-hospital-${file}.webp` : hero}
            alt={index ? alt : heroAlt}
            aria-hidden={index !== active}
            fill priority={index === 0}
            loading={index ? "eager" : undefined}
            sizes="(min-width: 1280px) 580px, (min-width: 1024px) calc(49vw - 47px), (min-width: 660px) 610px, calc(100vw - 2rem)"
            draggable={false}
            onLoad={() => setLoaded(prev => prev.includes(index) ? prev : [...prev, index])}
            onError={() => { setPaused(true); setError(index); }}
            className={`object-cover ${position} transition-opacity duration-[800ms] motion-reduce:transition-none ${active === index ? "opacity-100" : "opacity-0"}`}
          />
        ))}
      </div>
      <div className="grid px-4 pt-3 sm:px-6 sm:pt-4" aria-live={playing ? "off" : "polite"}>
        {slides.map(([file, eyebrow, caption], index) => (
          <div key={file} aria-hidden={active !== index}
            className={`col-start-1 row-start-1 transition-opacity duration-[800ms] motion-reduce:transition-none ${active === index ? "opacity-100" : "opacity-0"}`}>
            <p className="text-[11px] font-bold uppercase tracking-[.12em] text-teal-200">{eyebrow}</p>
            <p className="mt-1 text-base font-bold leading-snug sm:text-xl">{caption}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-1 px-3 pb-1 sm:px-5 sm:pb-2">
        <span className="flex items-center gap-1 text-xs font-semibold text-teal-100">
          <HeartPulse size={16} className="hidden sm:block" aria-hidden />24/7 Emergency care
        </span>
        <div className="flex shrink-0 items-center">
          {slides.map(([file, title], index) => (
            <button type="button" key={file} aria-label={`Show slide ${index + 1}: ${title}`}
              aria-pressed={active === index} disabled={error === index} onClick={() => select(index)}
              className="grid h-11 w-6 place-items-center rounded-lg focus-visible:outline-offset-[-4px] sm:w-8">
              <span className={`h-2 rounded-full ${active === index ? "w-4 bg-teal-300" : "w-2 bg-slate-400"}`} />
            </button>
          ))}
          <button type="button" className="grid size-11 place-items-center rounded-full focus-visible:outline-offset-[-4px]"
            aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={17} /> : <Pause size={17} />}
          </button>
        </div>
      </div>
    </div>
  );
}
