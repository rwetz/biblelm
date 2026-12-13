// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The app's "today". Everything fixed by the date (the church year, Daily's
// readings and painting, the verse of the day, the omen, the front room) asks
// here instead of `new Date()`, so developer mode can pretend it is another
// day, and pin the spirit of the day, without waiting for the calendar. The
// store sets these (src/store/study.ts) only while developer mode is on.

let pretendDay: string | null = null;
let pinnedSpirit: number | null = null;

export function setPretend(date: string | null, spirit: number | null) {
  pretendDay = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
  pinnedSpirit = spirit && spirit >= 1 && spirit <= 72 ? spirit : null;
}

/** Now, or now's time of day on the pretend date. */
export function now(): Date {
  const t = new Date();
  if (!pretendDay) return t;
  const [y, m, d] = pretendDay.split("-").map(Number);
  return new Date(y, m - 1, d, t.getHours(), t.getMinutes(), t.getSeconds());
}

export const pinnedSpiritOfTheDay = () => pinnedSpirit;
export const pretending = () => pretendDay !== null;

/** A date as yyyy-mm-dd in local time. */
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The day `n` days from `iso`. */
export function shiftDay(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return isoDay(new Date(y, m - 1, d + n));
}
