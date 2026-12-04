const MONTHS_SHORT = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function defaultYearFromIso(fallbackIso?: string): number {
  if (fallbackIso) {
    const match = fallbackIso.match(/^(\d{4})-/);
    if (match) return Number(match[1]);
  }
  return new Date().getFullYear();
}

export function extractDateAndTimeFromIso(iso?: string): {
  date: string;
  time: string;
} {
  if (!iso) return { date: "", time: "09:30" };
  const direct = iso.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/);
  if (direct) {
    return {
      date: direct[1],
      time: direct[2] ?? "09:30",
    };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "09:30" };
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
  };
}

/**
 * Parses a human schedule label like "Fri, 12 Feb · 10:00 AM" or ISO string
 * into HTML input values (`YYYY-MM-DD` and `HH:mm`).
 */
export function parseScheduleWhenToInputs(
  whenStr: string,
  fallbackIso?: string
): { date: string; time: string } {
  const raw = (whenStr || "").trim();
  const fallback = extractDateAndTimeFromIso(fallbackIso);

  if (!raw) return fallback;

  // Match ISO datetime directly if stored
  const isoMatch = raw.match(/^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}:\d{2}))?/);
  if (isoMatch) {
    return {
      date: isoMatch[1],
      time: isoMatch[2] ?? fallback.time,
    };
  }

  let parsedDate = fallback.date;
  let parsedTime = fallback.time;

  // Extract day + month like "12 Feb" or "20 Dec 2026"
  const dateMatch = raw.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})(?:\s+(\d{4}))?/);
  if (dateMatch) {
    const day = Number(dateMatch[1]);
    const monthKey = dateMatch[2].slice(0, 3).toLowerCase();
    const monthIdx = MONTHS_SHORT.indexOf(monthKey);
    const year = dateMatch[3]
      ? Number(dateMatch[3])
      : defaultYearFromIso(fallbackIso);
    if (monthIdx >= 0 && day >= 1 && day <= 31) {
      parsedDate = `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`;
    }
  }

  // Extract time like "10:00 AM", "7:00 PM", or "19:30"
  const timeMatch = raw.match(/\b(\d{1,2}):(\d{2})\s*(AM|PM)?\b/i);
  if (timeMatch) {
    let hour = Number(timeMatch[1]);
    const min = Number(timeMatch[2]);
    const ampm = timeMatch[3]?.toUpperCase();
    if (ampm === "PM" && hour < 12) hour += 12;
    if (ampm === "AM" && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && min >= 0 && min <= 59) {
      parsedTime = `${pad2(hour)}:${pad2(min)}`;
    }
  }

  return { date: parsedDate, time: parsedTime };
}

/**
 * Formats HTML `YYYY-MM-DD` + `HH:mm` values into clean invitation display text,
 * e.g. "Fri, 12 Feb · 10:00 AM".
 */
export function formatScheduleDateTime(
  dateVal: string,
  timeVal: string
): string {
  const safeDate = dateVal.trim();
  const safeTime = timeVal.trim() || "10:00";
  if (!safeDate) return safeTime;

  const [y, m, d] = safeDate.split("-").map(Number);
  const [hh, mm] = safeTime.split(":").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0);
  if (Number.isNaN(dt.getTime())) return `${safeDate} · ${safeTime}`;

  const weekday = dt.toLocaleDateString("en-US", { weekday: "short" });
  const day = dt.getDate();
  const month = dt.toLocaleDateString("en-US", { month: "short" });
  const timeFormatted = dt.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${weekday}, ${day} ${month} · ${timeFormatted}`;
}
