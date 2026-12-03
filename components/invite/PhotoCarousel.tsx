"use client";

import { useEffect, useRef, useState } from "react";
import type {
  InvitePhoto,
  SectionHeading as SectionHeadingType,
} from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";
import { SectionHeading } from "@/components/invite/SectionHeading";

interface PhotoCarouselProps {
  photos: InvitePhoto[];
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

export function PhotoCarousel({ photos, heading, theme }: PhotoCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = photos.length;

  const goTo = (index: number) => {
    const track = trackRef.current;
    if (!track || count === 0) return;
    const nextIdx = ((index % count) + count) % count;
    track.scrollTo({ left: track.clientWidth * nextIdx, behavior: "smooth" });
    setActiveIndex(nextIdx);
  };

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = setInterval(() => {
      const track = trackRef.current;
      if (!track || !track.clientWidth) return;
      const current = Math.round(track.scrollLeft / track.clientWidth);
      const nextIdx = (current + 1) % count;
      track.scrollTo({ left: track.clientWidth * nextIdx, behavior: "smooth" });
      setActiveIndex(nextIdx);
    }, 3500);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (count === 0) return null;

  return (
    <section>
      <SectionHeading heading={heading} theme={theme} />
      <div className="carousel">
        <div
          ref={trackRef}
          className="track"
          onPointerDown={() => setPaused(true)}
          onScroll={() => {
            const track = trackRef.current;
            if (!track || !track.clientWidth) return;
            setActiveIndex(Math.round(track.scrollLeft / track.clientWidth));
          }}
        >
          {photos.map((photo, i) => (
            <figure key={photo.id ?? `${photo.url}-${i}`} className="slide">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={photo.caption || `Event photo ${i + 1}`}
                loading="lazy"
              />
              {photo.caption && <figcaption>{photo.caption}</figcaption>}
            </figure>
          ))}
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              className="nav prev"
              aria-label="Previous photo"
              onClick={() => {
                setPaused(true);
                goTo(activeIndex - 1);
              }}
            >
              ‹
            </button>
            <button
              type="button"
              className="nav next"
              aria-label="Next photo"
              onClick={() => {
                setPaused(true);
                goTo(activeIndex + 1);
              }}
            >
              ›
            </button>
            <div className="dots">
              {photos.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Photo ${i + 1}`}
                  className={i === activeIndex ? "on" : undefined}
                  onClick={() => {
                    setPaused(true);
                    goTo(i);
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
