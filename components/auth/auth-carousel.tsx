"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Pause, Play } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

const SLIDES = [
  { src: "fort-frederick", position: "center 40%" },
  { src: "snorkel", position: "center 45%" },
  { src: "temple-coast", position: "70% center" },
  { src: "pigeon-island", position: "center 55%" },
  { src: "swami-rock-view", position: "center" },
];
const ORDER_TO_CAPTION = [1, 0, 2, 3, 4]; // caption index in messages (slides[] order)
const INTERVAL = 6000;

export function AuthCarousel({ className, compact }: { className?: string; compact?: boolean }) {
  const { raw } = useI18n();
  const captions = raw<{ title: string; place: string }[]>("auth.slides");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync with a browser media query
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const go = useCallback((i: number) => setIndex((i + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    if (paused || reduced) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [index, paused, reduced, go]);

  const cap = captions[ORDER_TO_CAPTION[index]] ?? { title: "", place: "" };

  return (
    <section
      className={cn("group relative isolate overflow-hidden bg-navy", className)}
      aria-roledescription="carousel"
      aria-label="Trincomalee highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      {SLIDES.map((s, i) => (
        <picture key={s.src}>
          <source srcSet={`/images/auth/${s.src}.webp`} type="image/webp" />
          <img
            src={`/images/auth/${s.src}.jpg`}
            alt=""
            aria-hidden={i !== index}
            loading={i === 0 ? "eager" : "lazy"}
            fetchPriority={i === 0 ? "high" : "auto"}
            style={{ objectPosition: s.position }}
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ease-out",
              i === index ? "opacity-100" : "opacity-0",
              i === index && !reduced && "animate-ken-burns",
            )}
          />
        </picture>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-navy/30" />

      {/* Caption */}
      <div className={cn("absolute inset-x-0 bottom-0 text-white", compact ? "p-5 pb-6" : "p-8 pb-10 xl:p-12")} aria-live={paused ? "polite" : "off"}>
        <div key={index} className="animate-fade-up">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
            <MapPin className="size-3.5 text-teal-brand" /> {cap.place}
          </p>
          <h2 className={cn("mt-2 font-display font-semibold leading-tight text-balance", compact ? "text-2xl" : "text-4xl xl:text-5xl")}>{cap.title}</h2>
        </div>

        {/* Story-style progress indicators */}
        <div className={cn("flex items-center gap-3", compact ? "mt-4" : "mt-8")}>
          <div className="flex flex-1 gap-1.5" role="tablist" aria-label="Slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.src}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1} of ${SLIDES.length}`}
                onClick={() => go(i)}
                className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"
              >
                <span
                  key={`${i}-${index}-${paused}`}
                  className={cn("absolute inset-y-0 left-0 rounded-full bg-white", i < index && "w-full", i > index && "w-0", i === index && (paused || reduced ? "w-full" : "animate-progress"))}
                  style={i === index && !paused && !reduced ? { animationDuration: `${INTERVAL}ms` } : undefined}
                />
              </button>
            ))}
          </div>
          {!compact && (
            <div className="flex gap-1">
              <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className="grid size-9 place-items-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25"><ChevronLeft className="size-4" /></button>
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play slideshow" : "Pause slideshow"} className="grid size-9 place-items-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25">{paused ? <Play className="size-4" /> : <Pause className="size-4" />}</button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className="grid size-9 place-items-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25"><ChevronRight className="size-4" /></button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
