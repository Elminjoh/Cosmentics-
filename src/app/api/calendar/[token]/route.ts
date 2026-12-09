import { timingSafeEqual } from "node:crypto";
import { buildIcs } from "@/lib/ics";
import { prisma } from "@/lib/prisma";
import { getSettings, siteUrl } from "@/lib/settings";

/**
 * Private iCal feed of Chelsey's appointments. She subscribes to this URL once
 * in Google / Apple / Outlook calendar and bookings appear automatically.
 * URL: /api/calendar/<token>.ics
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supplied = Buffer.from(token.replace(/\.ics$/, ""));
  const settings = await getSettings();
  const expected = Buffer.from(settings.calendarToken);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return new Response("Not found", { status: 404 });
  }

  const since = new Date(Date.now() - 60 * 86_400_000);
  const bookings = await prisma.booking.findMany({
    where: {
      startsAt: { gte: since },
      status: { in: settings.calendarIncludePending ? ["PENDING", "CONFIRMED", "COMPLETED"] : ["CONFIRMED", "COMPLETED"] },
    },
    orderBy: { startsAt: "asc" },
  });

  const ics = buildIcs({
    name: `${settings.businessName} — Appointments`,
    events: bookings.map((b) => ({
      uid: `${b.id}@bookings`,
      start: b.startsAt,
      end: b.endsAt,
      updated: b.updatedAt,
      summary: `${b.status === "PENDING" ? "[Pending] " : ""}${b.serviceName} — ${b.customerName}`,
      description: [
        `Phone: ${b.customerPhone}`,
        b.customerEmail ? `Email: ${b.customerEmail}` : "",
        b.notes ? `Notes: ${b.notes}` : "",
        b.adminNotes ? `My notes: ${b.adminNotes}` : "",
        `Ref: ${b.reference}`,
        `${siteUrl()}/admin/bookings/${b.id}`,
      ]
        .filter(Boolean)
        .join("\n"),
      status: b.status === "PENDING" ? "TENTATIVE" : "CONFIRMED",
    })),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="appointments.ics"',
      "Cache-Control": "no-store",
    },
  });
}
