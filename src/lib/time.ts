// Date/time helpers. Calendar dates are plain "YYYY-MM-DD" strings in the
// business timezone, and times of day are minutes from midnight. Only the
// functions that touch "now" or produce real instants care about timezones.

export const TIMEZONE = process.env.NEXT_PUBLIC_BUSINESS_TIMEZONE || "Europe/London";

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;

export function isDateKey(s: unknown): s is string {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isMonthKey(s: unknown): s is string {
  return typeof s === "string" && MONTH_RE.test(s) && Number(s.slice(5)) >= 1 && Number(s.slice(5)) <= 12;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toDateKey(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function parseDateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

function keyToUtcDate(key: string) {
  const { y, m, d } = parseDateKey(key);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(key: string, n: number) {
  const { y, m, d } = parseDateKey(key);
  return toDateKey(y, m, d + n);
}

/** 0 = Monday … 6 = Sunday */
export function weekdayIndex(key: string) {
  return (keyToUtcDate(key).getUTCDay() + 6) % 7;
}

export function startOfWeek(key: string) {
  return addDays(key, -weekdayIndex(key));
}

export function monthOf(key: string) {
  return key.slice(0, 7);
}

export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}`;
}

export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function monthDates(month: string) {
  const n = daysInMonth(month);
  return Array.from({ length: n }, (_, i) => `${month}-${pad(i + 1)}`);
}

export function diffDays(a: string, b: string) {
  return Math.round((keyToUtcDate(b).getTime() - keyToUtcDate(a).getTime()) / 86_400_000);
}

// ---------------------------------------------------------------------------
// Timezone-aware pieces

function zoneParts(instant: Date, tz: string) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p: Record<string, number> = {};
  for (const part of dtf.formatToParts(instant)) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, min: p.minute, s: p.second };
}

/** The wall-clock date and minute-of-day in `tz` at a given instant. */
export function toZoned(instant: Date, tz = TIMEZONE) {
  const p = zoneParts(instant, tz);
  return { date: toDateKey(p.y, p.m, p.d), minutes: p.h * 60 + p.min };
}

export function nowInZone(tz = TIMEZONE) {
  return toZoned(new Date(), tz);
}

export function todayKey(tz = TIMEZONE) {
  return nowInZone(tz).date;
}

function offsetMs(utcMs: number, tz: string) {
  const p = zoneParts(new Date(utcMs), tz);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Convert a wall-clock date + minutes in `tz` to a real instant. */
export function zonedToUtc(key: string, minutes: number, tz = TIMEZONE) {
  const { y, m, d } = parseDateKey(key);
  const naive = Date.UTC(y, m - 1, d, 0, minutes);
  const first = offsetMs(naive, tz);
  let result = naive - first;
  const second = offsetMs(result, tz);
  if (second !== first) result = naive - second;
  return new Date(result);
}

// ---------------------------------------------------------------------------
// Display

export function formatTime(minutes: number) {
  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const suffix = h24 < 12 ? "am" : "pm";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

export function formatTimeRange(start: number, end: number) {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

/** 24h "HH:MM" — used for <select> values and inputs. */
export function minutesToHHMM(minutes: number) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function hhmmToMinutes(value: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 24 || m > 59 || (h === 24 && m !== 0)) return null;
  return h * 60 + m;
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" });
const longFmt = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const mediumFmt = fmt({ weekday: "long", day: "numeric", month: "long" });
const shortFmt = fmt({ weekday: "short", day: "numeric", month: "short" });
const monthFmt = fmt({ month: "long", year: "numeric" });
const dayMonthFmt = fmt({ day: "numeric", month: "short" });

export const formatDateLong = (key: string) => longFmt.format(keyToUtcDate(key));
export const formatDateMedium = (key: string) => mediumFmt.format(keyToUtcDate(key));
export const formatDateShort = (key: string) => shortFmt.format(keyToUtcDate(key));
export const formatDayMonth = (key: string) => dayMonthFmt.format(keyToUtcDate(key));
export const formatMonth = (month: string) => monthFmt.format(keyToUtcDate(`${month}-01`));
