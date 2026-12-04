export function resolveGoogleMapsHref(
  mapsQuery: string,
  fallbackVenue = ""
): string {
  const raw = (mapsQuery || fallbackVenue).trim();
  if (!raw) return "https://maps.google.com";

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch {
      // Fall back to Maps search query if URL is malformed
    }
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(raw)}`;
}
