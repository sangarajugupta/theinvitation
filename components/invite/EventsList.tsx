import type {
  InviteSubEvent,
  SectionHeading as SectionHeadingType,
} from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";
import { SectionHeading } from "@/components/invite/SectionHeading";

interface EventsListProps {
  events: InviteSubEvent[];
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

export function EventsList({ events, heading, theme }: EventsListProps) {
  if (events.length === 0) return null;

  return (
    <section>
      <SectionHeading heading={heading} theme={theme} />
      {events.map((ev) => {
        const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          ev.mapsQuery || ev.where
        )}`;
        return (
          <div key={ev.id} className="card">
            <h4>{ev.name}</h4>
            <p className="meta">
              📅 {ev.when}
              <br />
              📍 {ev.where}
              {ev.note && (
                <>
                  <br />
                  {ev.note}
                </>
              )}
            </p>
            <a
              className="btn"
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Get Directions
            </a>
          </div>
        );
      })}
    </section>
  );
}
