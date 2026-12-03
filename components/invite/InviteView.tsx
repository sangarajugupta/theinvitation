import type { InviteData } from "@/lib/types";
import { getThemeBySlug, GOOGLE_FONTS_STYLESHEET } from "@/themes/registry";
import "@/themes/css/all.css";
import { Hero } from "@/components/invite/Hero";
import { Countdown } from "@/components/invite/Countdown";
import { PhotoCarousel } from "@/components/invite/PhotoCarousel";
import { YouTubeEmbed } from "@/components/invite/YouTubeEmbed";
import { EventsList } from "@/components/invite/EventsList";
import { RsvpSection } from "@/components/invite/RsvpSection";
import { GiftsSection } from "@/components/invite/GiftsSection";
import { WishesSection } from "@/components/invite/WishesSection";

interface InviteViewProps {
  data: InviteData;
}

export function InviteView({ data }: InviteViewProps) {
  const theme = getThemeBySlug(data.themeSlug);
  const rootClasses = `invite-root ${theme.slug}${theme.left ? " left" : ""}`;

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="stylesheet"
        href={GOOGLE_FONTS_STYLESHEET}
        precedence="default"
      />
      <div className={rootClasses}>
        <div className="screen">
          <Hero
            theme={theme}
            small={data.small}
            n1={data.n1}
            amp={data.amp}
            n2={data.n2}
            date={data.date}
            city={data.city}
          />

          {data.sections.countdown && data.iso && (
            <Countdown
              iso={data.iso}
              heading={data.heads.countdown}
              theme={theme}
            />
          )}

          {data.sections.photos && data.photos.length > 0 && (
            <PhotoCarousel
              photos={data.photos}
              heading={data.heads.moments}
              theme={theme}
            />
          )}

          {data.sections.video && data.youtubeUrl && (
            <YouTubeEmbed
              youtubeUrl={data.youtubeUrl}
              heading={data.heads.film}
              theme={theme}
            />
          )}

          {data.sections.events && data.events.length > 0 && (
            <EventsList
              events={data.events}
              heading={data.heads.events}
              theme={theme}
            />
          )}

          {data.sections.rsvp && (
            <RsvpSection
              slug={data.slug}
              isDemo={data.isDemo}
              heading={data.heads.rsvp}
              theme={theme}
            />
          )}

          {data.sections.gifts && (
            <GiftsSection
              giftText={data.giftText}
              upiId={data.upiId}
              upiQrUrl={data.upiQrUrl}
              heading={data.heads.gifts}
              theme={theme}
            />
          )}

          {data.sections.wishes && (
            <WishesSection
              slug={data.slug}
              isDemo={data.isDemo}
              initialWishes={data.wishes}
              heading={data.heads.wishes}
              theme={theme}
            />
          )}

          <footer>Made with ♥ theInvitation</footer>
        </div>
      </div>
    </>
  );
}
