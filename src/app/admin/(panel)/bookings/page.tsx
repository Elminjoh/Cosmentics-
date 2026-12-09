import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { CalendarPlus, Search } from "lucide-react";
import { BookingRow } from "@/components/admin/BookingRow";
import { Card, EmptyState, PageTitle } from "@/components/admin/server-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayKey } from "@/lib/time";

export const metadata: Metadata = { title: "Bookings" };

const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "PENDING", label: "Needs reply" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled & declined" },
  { key: "all", label: "All" },
] as const;

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin();
  const { status = "upcoming", q = "" } = await searchParams;
  const today = todayKey();
  const query = q.trim();

  const where: Prisma.BookingWhereInput = {};
  let orderBy: Prisma.BookingOrderByWithRelationInput = { startsAt: "asc" };
  if (status === "upcoming") Object.assign(where, { date: { gte: today }, status: { in: ["PENDING", "CONFIRMED"] } });
  else if (status === "PENDING") where.status = "PENDING";
  else if (status === "past") {
    Object.assign(where, { date: { lt: today }, status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW"] } });
    orderBy = { startsAt: "desc" };
  } else if (status === "cancelled") {
    where.status = { in: ["CANCELLED", "DECLINED"] };
    orderBy = { startsAt: "desc" };
  } else orderBy = { startsAt: "desc" };

  if (query) {
    where.OR = [
      { customerName: { contains: query, mode: "insensitive" } },
      { customerPhone: { contains: query } },
      { customerEmail: { contains: query, mode: "insensitive" } },
      { reference: { contains: query.toUpperCase() } },
    ];
  }

  const bookings = await prisma.booking.findMany({ where, orderBy, take: 200 });

  return (
    <>
      <PageTitle
        title="Bookings"
        description="Every appointment request and booking. Tap one to see the client's details, confirm, reschedule or message them."
        actions={
          <Link href="/admin/bookings/new" className="btn-primary rounded-md px-4 py-2.5">
            <CalendarPlus size={16} /> Add booking
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav className="-mx-1 flex gap-1 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin/bookings?status=${t.key}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm ${status === t.key ? "bg-ink text-bg" : "text-muted hover:bg-line/60 hover:text-ink"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form className="relative lg:w-72">
          <input type="hidden" name="status" value={status} />
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={query} placeholder="Search name, phone, ref…" className="field rounded-md py-2 pl-9" />
        </form>
      </div>

      <Card>
        {bookings.length ? (
          <ul className="-my-4 divide-y divide-line">
            {bookings.map((b) => (
              <BookingRow key={b.id} b={b} />
            ))}
          </ul>
        ) : (
          <EmptyState>{query ? "No bookings match that search." : "Nothing here yet."}</EmptyState>
        )}
      </Card>
    </>
  );
}
