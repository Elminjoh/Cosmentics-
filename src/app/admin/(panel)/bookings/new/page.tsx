import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewBookingForm } from "@/components/admin/NewBookingForm";
import { Card, PageTitle } from "@/components/admin/server-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isDateKey, todayKey } from "@/lib/time";

export const metadata: Metadata = { title: "Add booking" };

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  await requireAdmin();
  const { date } = await searchParams;
  const categories = await prisma.serviceCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { services: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, durationMinutes: true, pricePence: true, priceIsFrom: true } } },
  });

  return (
    <>
      <Link href="/admin/bookings" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={15} /> All bookings
      </Link>
      <PageTitle title="Add a booking" description="For clients who booked by message or in person. You can book any time — it only checks that you're not double-booked." />
      <Card className="max-w-3xl">
        <NewBookingForm categories={categories} defaultDate={isDateKey(date) ? date : todayKey()} />
      </Card>
    </>
  );
}
