"use client";

import { useState } from "react";
import type {
  InviteWish,
  SectionHeading as SectionHeadingType,
} from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";
import { SectionHeading } from "@/components/invite/SectionHeading";

interface WishesSectionProps {
  slug: string;
  isDemo?: boolean;
  initialWishes: InviteWish[];
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

export function WishesSection({
  slug,
  isDemo,
  initialWishes,
  heading,
  theme,
}: WishesSectionProps) {
  const [wishes, setWishes] = useState<InviteWish[]>(initialWishes);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setFeedback("Please write a wish before posting.");
      return;
    }

    const author = name.trim() || "A loved one";

    if (isDemo) {
      setWishes((prev) => [{ who: author, msg: message.trim() }, ...prev]);
      setName("");
      setMessage("");
      setFeedback("Wish added to preview!");
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/invites/${encodeURIComponent(slug)}/wishes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: author,
            message: message.trim(),
          }),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedback(data.error || "Could not post wish. Please try again.");
      } else {
        setWishes((prev) => [{ who: author, msg: message.trim() }, ...prev]);
        setName("");
        setMessage("");
        setFeedback("Thank you for your warm wish!");
      }
    } catch {
      setFeedback("Network error while posting wish.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <SectionHeading heading={heading} theme={theme} />
      <div className="wishes-wrap">
        {wishes.map((w, i) => (
          <div key={w.id ?? `${w.who}-${i}`} className="wish">
            <b>{w.who}</b>
            {w.msg}
          </div>
        ))}
        <form onSubmit={handleSubmit}>
          <input
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <textarea
            rows={2}
            placeholder="Write a wish…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <br />
          <br />
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? "Posting…" : "Post Wish"}
          </button>
          {feedback && (
            <p className="gift-text" role="status">
              {feedback}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
