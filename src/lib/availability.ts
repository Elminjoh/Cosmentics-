import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import type { Settings } from "./settings";
import { computeSlots, type Range } from "./slots";
import { addDays, monthDates, toZoned, todayKey } from "./time";

export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED"] as const;

type Db = Prisma.TransactionClient;

/** First instant a customer may book (now + notice) and the last date shown. */
export function bookingHorizon(settings: Pick<Settings, "minNoticeHours" | "maxAdvanceDays">) {
  const earliest = toZoned(new Date(Date.now() + settings.minNoticeHours * 3_600_000));
  return { firstDate: earliest.date, firstMinute: earliest.minutes, lastDate: addDays(todayKey(), settings.maxAdvanceDays) };
}

function groupByDate<T extends { date: string }>(rows: T[]) {
  const map = new Map<string, T[]>();
  for (const r of rows) {
    const list = map.get(r.date);
    if (list) list.push(r);
    else map.set(r.date, [r]);
  }
  return map;
}

/**
 * Bookable start times per date for an appointment of `duration` minutes.
 * Dates with no free slot are omitted.
 */
export async function getSlotsForDates(
  db: Db,
  dates: string[],
  duration: number,
  settings: Settings,
  opts: { excludeBookingId?: string } = {},
): Promise<Record<string, number[]>> {
  const { firstDate, firstMinute, lastDate } = bookingHorizon(settings);
  const inRange = dates.filter((d) => d >= firstDate && d <= lastDate).sort();
  if (inRange.length === 0) return {};
  const from = inRange[0];
  const to = inRange[inRange.length - 1];

  const [windows, bookings] = await Promise.all([
    db.availabilityWindow.findMany({ where: { date: { gte: from, lte: to } } }),
    db.booking.findMany({
      where: {
        date: { gte: from, lte: to },
        status: { in: [...ACTIVE_STATUSES] },
        ...(opts.excludeBookingId ? { id: { not: opts.excludeBookingId } } : {}),
      },
      select: { date: true, startMinute: true, endMinute: true },
    }),
  ]);

  const windowsByDate = groupByDate(windows);
  const bookingsByDate = groupByDate(bookings);
  const result: Record<string, number[]> = {};

  for (const date of inRange) {
    const w = windowsByDate.get(date);
    if (!w) continue;
    const slots = computeSlots({
      windows: w.map<Range>((x) => ({ start: x.startMinute, end: x.endMinute })),
      busy: (bookingsByDate.get(date) ?? []).map((b) => ({ start: b.startMinute, end: b.endMinute })),
      duration,
      interval: settings.slotIntervalMinutes,
      buffer: settings.bufferMinutes,
      earliest: date === firstDate ? firstMinute : 0,
    });
    if (slots.length) result[date] = slots;
  }
  return result;
}

export async function getMonthSlots(month: string, duration: number, settings: Settings) {
  return getSlotsForDates(prisma, monthDates(month), duration, settings);
}

/** Active bookings that overlap a time range (for admin bookings/reschedules). */
export async function findClashes(db: Db, date: string, start: number, end: number, excludeId?: string) {
  return db.booking.findMany({
    where: {
      date,
      status: { in: [...ACTIVE_STATUSES] },
      startMinute: { lt: end },
      endMinute: { gt: start },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true, reference: true, customerName: true, startMinute: true, endMinute: true },
  });
}
