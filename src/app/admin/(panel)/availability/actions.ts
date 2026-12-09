"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mergeRanges, type Range } from "@/lib/slots";
import { addDays, isDateKey, startOfWeek, todayKey, weekdayIndex } from "@/lib/time";

function cleanRanges(input: unknown): Range[] | null {
  if (!Array.isArray(input)) return null;
  const ranges: Range[] = [];
  for (const r of input) {
    const start = Number((r as Range)?.start);
    const end = Number((r as Range)?.end);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 1440 || end <= start) return null;
    ranges.push({ start, end });
  }
  return mergeRanges(ranges);
}

/** Replace the open hours for each day of one week (past days are left alone). */
export async function saveWeek(week: string, days: Record<string, Range[]>): Promise<ActionState> {
  await requireAdmin();
  if (!isDateKey(week) || startOfWeek(week) !== week) return fail("Invalid week.");
  const today = todayKey();
  const dates = Array.from({ length: 7 }, (_, i) => addDays(week, i)).filter((d) => d >= today);

  const cleaned: Record<string, Range[]> = {};
  for (const date of dates) {
    const ranges = cleanRanges(days[date] ?? []);
    if (!ranges) return fail("One of the time ranges isn't valid — check the end time is after the start time.");
    cleaned[date] = ranges;
  }

  await prisma.$transaction([
    prisma.availabilityWindow.deleteMany({ where: { date: { in: dates } } }),
    prisma.availabilityWindow.createMany({
      data: dates.flatMap((date) => cleaned[date].map((r) => ({ date, startMinute: r.start, endMinute: r.end }))),
    }),
  ]);
  revalidatePath("/", "layout");
  return ok("Week saved — clients can now book these times");
}

export async function getWeekWindows(week: string): Promise<Record<string, Range[]>> {
  await requireAdmin();
  if (!isDateKey(week)) return {};
  const end = addDays(week, 6);
  const rows = await prisma.availabilityWindow.findMany({ where: { date: { gte: week, lte: end } }, orderBy: { startMinute: "asc" } });
  const out: Record<string, Range[]> = {};
  for (const r of rows) (out[r.date] ??= []).push({ start: r.startMinute, end: r.endMinute });
  return out;
}

/** Save the "usual week" template. `days[0]` is Monday. */
export async function saveTemplate(days: Range[][]): Promise<ActionState> {
  await requireAdmin();
  if (!Array.isArray(days) || days.length !== 7) return fail("Invalid template.");
  const rows: { weekday: number; startMinute: number; endMinute: number }[] = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    const ranges = cleanRanges(days[weekday]);
    if (!ranges) return fail("One of the time ranges isn't valid — check the end time is after the start time.");
    for (const r of ranges) rows.push({ weekday, startMinute: r.start, endMinute: r.end });
  }
  await prisma.$transaction([prisma.availabilityTemplate.deleteMany({}), prisma.availabilityTemplate.createMany({ data: rows })]);
  revalidatePath("/admin/availability");
  return ok("Usual week saved");
}

/** Stamp the usual week onto one or more weeks, starting at `fromWeek`. */
export async function applyTemplate(fromWeek: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  if (!isDateKey(fromWeek)) return fail("Invalid week.");
  const weeks = Math.min(12, Math.max(1, Number(fd.get("weeks")) || 1));
  const overwrite = fd.get("overwrite") === "on";

  const template = await prisma.availabilityTemplate.findMany();
  if (template.length === 0) return fail("Set up your usual week first (below), then apply it.");

  const today = todayKey();
  const start = startOfWeek(fromWeek);
  const dates = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i)).filter((d) => d >= today);
  const existing = new Set(
    (await prisma.availabilityWindow.findMany({ where: { date: { in: dates } }, select: { date: true }, distinct: ["date"] })).map((r) => r.date),
  );
  const targets = overwrite ? dates : dates.filter((d) => !existing.has(d));

  await prisma.$transaction([
    prisma.availabilityWindow.deleteMany({ where: { date: { in: targets } } }),
    prisma.availabilityWindow.createMany({
      data: targets.flatMap((date) =>
        template.filter((t) => t.weekday === weekdayIndex(date)).map((t) => ({ date, startMinute: t.startMinute, endMinute: t.endMinute })),
      ),
    }),
  ]);
  revalidatePath("/", "layout");
  const skipped = dates.length - targets.length;
  return ok(`Applied to ${weeks} week${weeks === 1 ? "" : "s"}${skipped ? ` (kept ${skipped} day${skipped === 1 ? "" : "s"} you'd already set)` : ""}`);
}
