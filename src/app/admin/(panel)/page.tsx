import Link from "next/link";
import { AlertCircle, ArrowRight, CalendarPlus, Clock, Star } from "lucide-react";
import { BookingRow } from "@/components/admin/BookingRow";
import { Card, EmptyState, PageTitle } from "@/components/admin/server-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDays, formatDateMedium, nowInZone, startOfWeek } from "@/lib/time";

export default async function Dashboard() {
  const admin = await requireAdmin();
  const now = nowInZone();
  const today = now.date;
  const weekEnd = addDays(today, 6);
  const nextWeekStart = addDays(startOfWeek(today), 7);

  const [pending, todays, upcoming, reviewCount, windowsNext7, windowsNextWeek] = await Promise.all([
    prisma.booking.findMany({ where: { status: "PENDING" }, orderBy: { startsAt: "asc" } }),
    prisma.booking.findMany({ where: { date: today, status: { in: ["CONFIRMED", "COMPLETED"] } }, orderBy: { startMinute: "asc" } }),
    prisma.booking.findMany({ where: { date: { gt: today, lte: weekEnd }, status: "CONFIRMED" }, orderBy: { startsAt: "asc" } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.availabilityWindow.count({ where: { date: { gte: today, lte: weekEnd } } }),
    prisma.availabilityWindow.count({ where: { date: { gte: nextWeekStart, lte: addDays(nextWeekStart, 6) } } }),
  ]);

  const hour = Math.floor(now.minutes / 60);
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageTitle
        title={`${greeting}, ${admin.name}`}
        description={formatDateMedium(today)}
        actions={
          <Link href="/admin/bookings/new" className="btn-primary rounded-md px-4 py-2.5">
            <CalendarPlus size={16} /> Add booking
          </Link>
        }
      />

      {(windowsNext7 === 0 || windowsNextWeek === 0) && (
        <Link
          href={`/admin/availability?week=${windowsNext7 === 0 ? startOfWeek(today) : nextWeekStart}`}
          className="mb-6 flex items-start gap-3 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 hover:border-amber-400"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">
            <strong className="font-semibold">{windowsNext7 === 0 ? "No times are open in the next 7 days." : "You haven't opened any times for next week yet."}</strong> Clients can only book times
            you&apos;ve made available. Set your availability <ArrowRight size={14} className="inline" />
          </span>
        </Link>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Needs reply" value={pending.length} href="/admin/bookings?status=PENDING" highlight={pending.length > 0} />
        <Stat label="Today" value={todays.length} href="/admin/calendar" />
        <Stat label="Next 7 days" value={upcoming.length + todays.length} href="/admin/bookings" />
        <Stat label="Reviews to approve" value={reviewCount} href="/admin/reviews" highlight={reviewCount > 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Booking requests" description="These are holding their slot until you reply." className="lg:col-span-2">
          {pending.length ? (
            <ul className="-my-4 divide-y divide-line">
              {pending.map((b) => (
                <BookingRow key={b.id} b={b} />
              ))}
            </ul>
          ) : (
            <EmptyState>All caught up — no requests waiting.</EmptyState>
          )}
        </Card>

        <Card title="Today" actions={<Clock size={18} className="text-muted" />}>
          {todays.length ? (
            <ul className="-my-4 divide-y divide-line">
              {todays.map((b) => (
                <BookingRow key={b.id} b={b} showDate={false} />
              ))}
            </ul>
          ) : (
            <EmptyState>Nothing booked today.</EmptyState>
          )}
        </Card>

        <Card
          title="Coming up this week"
          actions={
            <Link href="/admin/calendar" className="text-sm text-accent hover:underline">
              Calendar
            </Link>
          }
        >
          {upcoming.length ? (
            <ul className="-my-4 divide-y divide-line">
              {upcoming.map((b) => (
                <BookingRow key={b.id} b={b} />
              ))}
            </ul>
          ) : (
            <EmptyState>No confirmed appointments in the next 7 days.</EmptyState>
          )}
        </Card>
      </div>

      {reviewCount > 0 && (
        <Link href="/admin/reviews" className="mt-6 flex items-center gap-3 rounded-md border border-line bg-surface p-4 text-sm hover:border-ink">
          <Star size={18} className="text-accent" />
          <span className="flex-1">
            {reviewCount} new review{reviewCount === 1 ? "" : "s"} waiting for approval
          </span>
          <ArrowRight size={16} />
        </Link>
      )}
    </>
  );
}

function Stat({ label, value, href, highlight }: { label: string; value: number; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className={`rounded-md border p-4 transition-colors hover:border-ink ${highlight ? "border-amber-300 bg-amber-50" : "border-line bg-surface"}`}>
      <p className="text-3xl font-semibold tabular-nums text-ink">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </Link>
  );
}
