import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus, ChevronLeft, ChevronRight, Smartphone } from "lucide-react";
import { BookingRow } from "@/components/admin/BookingRow";
import { Card, EmptyState, PageTitle, STATUS_DOT } from "@/components/admin/server-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mergeRanges } from "@/lib/slots";
import {
  addMonths,
  formatDateLong,
  formatMonth,
  formatTime,
  isDateKey,
  isMonthKey,
  monthDates,
  monthOf,
  todayKey,
  WEEKDAYS_SHORT,
  weekdayIndex,
} from "@/lib/time";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string; day?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const today = todayKey();
  const month = isMonthKey(sp.month) ? sp.month : isDateKey(sp.day) ? monthOf(sp.day) : monthOf(today);
  const selected = isDateKey(sp.day) && monthOf(sp.day) === month ? sp.day : month === monthOf(today) ? today : null;
  const dates = monthDates(month);
  const first = dates[0];
  const last = dates[dates.length - 1];

  const [bookings, windows] = await Promise.all([
    prisma.booking.findMany({
      where: { date: { gte: first, lte: last }, status: { in: ["PENDING", "CONFIRMED", "COMPLETED", "NO_SHOW"] } },
      orderBy: [{ date: "asc" }, { startMinute: "asc" }],
    }),
    prisma.availabilityWindow.findMany({ where: { date: { gte: first, lte: last } } }),
  ]);

  const byDate = new Map<string, typeof bookings>();
  for (const b of bookings) byDate.set(b.date, [...(byDate.get(b.date) ?? []), b]);
  const openByDate = new Map<string, { start: number; end: number }[]>();
  for (const w of windows) openByDate.set(w.date, [...(openByDate.get(w.date) ?? []), { start: w.startMinute, end: w.endMinute }]);

  const lead = weekdayIndex(first);
  const selectedBookings = selected ? (byDate.get(selected) ?? []) : [];
  const selectedOpen = selected ? mergeRanges(openByDate.get(selected) ?? []) : [];

  return (
    <>
      <PageTitle
        title="Calendar"
        description="Your month at a glance. Green shading shows days you're open; dots are appointments."
        actions={
          <Link href="/admin/settings#calendar" className="btn rounded-md border border-line bg-surface px-4 py-2.5 hover:border-ink">
            <Smartphone size={16} /> Sync to my phone
          </Link>
        }
      />

      <Card>
        <div className="mb-5 flex items-center justify-between">
          <Link href={`/admin/calendar?month=${addMonths(month, -1)}`} className="grid h-10 w-10 place-items-center rounded-md hover:bg-line/50" aria-label="Previous month">
            <ChevronLeft size={20} />
          </Link>
          <div className="text-center">
            <p className="font-display text-2xl">{formatMonth(month)}</p>
            {month !== monthOf(today) && (
              <Link href="/admin/calendar" className="text-xs text-accent hover:underline">
                Back to today
              </Link>
            )}
          </div>
          <Link href={`/admin/calendar?month=${addMonths(month, 1)}`} className="grid h-10 w-10 place-items-center rounded-md hover:bg-line/50" aria-label="Next month">
            <ChevronRight size={20} />
          </Link>
        </div>

        <div className="grid grid-cols-7 border-l border-t border-line text-sm">
          {WEEKDAYS_SHORT.map((d) => (
            <div key={d} className="border-b border-r border-line bg-bg px-2 py-2 text-center text-xs font-medium text-muted">
              {d}
            </div>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <div key={`l${i}`} className="min-h-16 border-b border-r border-line bg-bg/50 sm:min-h-28" />
          ))}
          {dates.map((date) => {
            const items = byDate.get(date) ?? [];
            const open = openByDate.has(date);
            const isSel = date === selected;
            return (
              <Link
                key={date}
                href={`/admin/calendar?day=${date}`}
                className={`group relative min-h-16 border-b border-r border-line p-1.5 transition-colors sm:min-h-28 sm:p-2 ${open ? "bg-emerald-50/70" : ""} ${
                  isSel ? "outline-2 -outline-offset-2 outline-ink" : "hover:bg-line/30"
                }`}
              >
                <span className={`inline-grid h-6 w-6 place-items-center rounded-full text-xs ${date === today ? "bg-ink font-semibold text-bg" : "text-ink"}`}>{Number(date.slice(8))}</span>
                {/* Phone: dots. Larger screens: names. */}
                <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                  {items.map((b) => (
                    <span key={b.id} className={`h-2 w-2 rounded-full ${STATUS_DOT[b.status]}`} />
                  ))}
                </div>
                <ul className="mt-1 hidden space-y-1 sm:block">
                  {items.slice(0, 3).map((b) => (
                    <li key={b.id} className="flex items-center gap-1.5 truncate text-[0.7rem] leading-tight">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[b.status]}`} />
                      <span className="truncate">
                        {formatTime(b.startMinute).replace(":00", "").replace(" ", "")} {b.customerName.split(" ")[0]}
                      </span>
                    </li>
                  ))}
                  {items.length > 3 && <li className="text-[0.7rem] text-muted">+{items.length - 3} more</li>}
                </ul>
              </Link>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-emerald-200 bg-emerald-50" /> Open for bookings
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT.PENDING}`} /> Needs reply
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT.CONFIRMED}`} /> Confirmed
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT.COMPLETED}`} /> Done
          </span>
        </div>
      </Card>

      {selected && (
        <Card
          className="mt-6"
          title={formatDateLong(selected)}
          description={
            selectedOpen.length ? `Open ${selectedOpen.map((r) => `${formatTime(r.start)}–${formatTime(r.end)}`).join(", ")}` : "Not open for online bookings on this day."
          }
          actions={
            <div className="flex gap-2">
              <Link href={`/admin/availability?week=${selected}`} className="btn rounded-md border border-line px-3 py-2 text-xs hover:border-ink">
                Edit hours
              </Link>
              <Link href={`/admin/bookings/new?date=${selected}`} className="btn rounded-md bg-ink px-3 py-2 text-xs text-bg hover:bg-accent">
                <CalendarPlus size={14} /> Add booking
              </Link>
            </div>
          }
        >
          {selectedBookings.length ? (
            <ul className="-my-4 divide-y divide-line">
              {selectedBookings.map((b) => (
                <BookingRow key={b.id} b={b} showDate={false} />
              ))}
            </ul>
          ) : (
            <EmptyState>No appointments on this day.</EmptyState>
          )}
        </Card>
      )}
    </>
  );
}
