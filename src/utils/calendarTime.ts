
export const CALENDAR_YEAR = 2026;
export const UNLOCK_HOUR = 8;
export const TIME_ZONE = "Europe/Berlin";

export function isLocalPreview(): boolean {
  if (typeof window === "undefined") return false;

  return (
    import.meta.env.DEV &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1")
  );
}

function berlinDateParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
  };
}

export function isDayUnlocked(
  day: number,
  now = new Date()
): boolean {
  if (day < 1 || day > 24) return false;

  // Nur der lokale Vite-Entwicklungsserver darf alle
  // Türchen vorab anzeigen. Diese Ausnahme greift nicht
  // auf GitHub Pages oder einer anderen Veröffentlichung.
  if (isLocalPreview()) return true;

  const date = berlinDateParts(now);

  if (date.year > CALENDAR_YEAR) return true;
  if (date.year < CALENDAR_YEAR) return false;

  if (date.month < 12) return false;

  if (date.day > day) return true;
  if (date.day < day) return false;

  return date.hour >= UNLOCK_HOUR;
}

export function getUnlockMessage(day: number): string {
  return `Dieses Türchen öffnet sich am ${day}. Dezember ${CALENDAR_YEAR} um 8:00 Uhr.`;
}
