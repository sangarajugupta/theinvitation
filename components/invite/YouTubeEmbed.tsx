"use client";

import { useState } from "react";
import { extractYouTubeId } from "@/lib/invite-loader";
import type { SectionHeading as SectionHeadingType } from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";
import { SectionHeading } from "@/components/invite/SectionHeading";

interface YouTubeEmbedProps {
  youtubeUrl?: string;
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

export function YouTubeEmbed({ youtubeUrl, heading, theme }: YouTubeEmbedProps) {
  const [playing, setPlaying] = useState(false);
  const videoId = extractYouTubeId(youtubeUrl);

  if (!videoId || !youtubeUrl) return null;

  return (
    <section>
      <SectionHeading heading={heading} theme={theme} />
      <div
        className="video"
        role={playing ? undefined : "button"}
        tabIndex={playing ? undefined : 0}
        aria-label={playing ? undefined : "Play video"}
        onClick={() => {
          if (!playing) setPlaying(true);
        }}
        onKeyDown={(e) => {
          if (!playing && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setPlaying(true);
          }
        }}
      >
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            title="Event video"
          />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
              alt="Video thumbnail"
              loading="lazy"
            />
            <button type="button" className="play" aria-label="Play">
              ▶
            </button>
          </>
        )}
      </div>
      <a
        className="yt-link"
        href={youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Watch on YouTube ↗
      </a>
    </section>
  );
}
