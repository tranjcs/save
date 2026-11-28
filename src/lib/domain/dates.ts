import type { ISODate, ISODateTime } from "./types";

const DAY_MS = 86_400_000;

/** Local calendar date (YYYY-MM-DD) for a Date. */
export function toISODate(date: Date): ISODate {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD as a local-midnight Date. */
export function parseISODate(value: ISODate): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Whole calendar days from `from` to `to` (local dates, DST-safe). */
export function calendarDaysBetween(from: Date | ISODate, to: Date | ISODate): number {
  const a = typeof from === "string" ? parseISODate(from) : startOfDay(from);
  const b = typeof to === "string" ? parseISODate(to) : startOfDay(to);
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The app's notion of "now": real time shifted by the demo clock. */
export function shiftedNow(offsetDays: number, real: number = Date.now()): Date {
  return new Date(real + offsetDays * DAY_MS);
}

export function formatDate(value: ISODate | ISODateTime | Date, opts?: { year?: boolean }): string {
  const date = typeof value === "string"
    ? value.length === 10 ? parseISODate(value) : new Date(value)
    : value;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(opts?.year ? { year: "numeric" } : {}),
  });
}

export function formatTime(value: ISODateTime): string {
  return new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** "today", "yesterday", "3 days ago" relative to `now`. */
export function formatRelativeDay(value: ISODate | ISODateTime, now: Date): string {
  const day = value.length === 10 ? (value as ISODate) : toISODate(new Date(value));
  const diff = calendarDaysBetween(day, now);
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  if (diff < 7) return `${diff} days ago`;
  return formatDate(day);
}

/** Copy for an adjustment window: "7 days left", "Last day", "Expires tomorrow". */
export function formatDaysLeft(daysLeft: number): string {
  if (daysLeft < 0) return daysLeft === -1 ? "Closed yesterday" : `Closed ${-daysLeft} days ago`;
  if (daysLeft === 0) return "Last day";
  if (daysLeft === 1) return "Ends tomorrow";
  return `${daysLeft} days left`;
}
