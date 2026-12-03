"use client";

import { useState } from "react";
import type { SectionHeading as SectionHeadingType } from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";
import { SectionHeading } from "@/components/invite/SectionHeading";

interface RsvpSectionProps {
  slug: string;
  isDemo?: boolean;
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

type RsvpChoice = "yes" | "maybe" | "no";

export function RsvpSection({
  slug,
  isDemo,
  heading,
  theme,
}: RsvpSectionProps) {
  const [guestName, setGuestName] = useState("");
  const [status, setStatus] = useState<RsvpChoice>("yes");
  const [headcount, setHeadcount] = useState("2");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      setFeedback("Please enter your name.");
      return;
    }

    if (isDemo) {
      setFeedback(
        `Demo RSVP recorded for ${guestName.trim()} (${status.toUpperCase()}, ${
          Number(headcount) || 1
        } guest${Number(headcount) === 1 ? "" : "s"}).`
      );
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/invites/${encodeURIComponent(slug)}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: guestName.trim(),
          status,
          headcount: Math.max(1, Math.min(50, Number(headcount) || 1)),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedback(data.error || "Could not save RSVP. Please try again.");
      } else {
        setFeedback("Thank you! Your RSVP has been recorded.");
        setGuestName("");
      }
    } catch {
      setFeedback("Network error while sending RSVP.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <SectionHeading heading={heading} theme={theme} />
      <form className="rsvp-form" onSubmit={handleSubmit}>
        <input
          placeholder="Your name"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
        />
        <div className="rsvp-opts">
          {(
            [
              ["yes", "Yes"],
              ["maybe", "Maybe"],
              ["no", "No"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={status === val ? "on" : undefined}
              onClick={() => setStatus(val)}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="number"
          min={1}
          max={50}
          placeholder="Number of guests"
          value={headcount}
          onChange={(e) => setHeadcount(e.target.value)}
        />
        <br />
        <br />
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? "Sending…" : "Send RSVP"}
        </button>
        {feedback && (
          <p className="gift-text" role="status">
            {feedback}
          </p>
        )}
      </form>
    </section>
  );
}
