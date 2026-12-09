import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CancelBookingForm } from "@/components/booking/CancelBookingForm";
import { formatDuration, formatPrice, whatsappLink } from "@/lib/format";
import { googleCalendarLink } from "@/lib/ics";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { formatDateLong, formatTimeRange, zonedToUtc } from "@/lib/time";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };

const STATUS: Record<string, { label: string; note: string; tone: string }> = {
  PENDING: { label: "Awaiting confirmation", note: "Your time is held. You'll get an email as soon as it's confirmed.", tone: "bg-amber-50 text-amber-900 border-amber-200" },
  CONFIRMED: { label: "Confirmed", note: "You're all booked in. See you soon!", tone: "bg-emerald-50 text-emerald-900 border-emerald-200" },
  DECLINED: { label: "Not available", note: "Sorry, this time couldn't be confirmed. Please choose another time.", tone: "bg-stone-100 text-stone-800 border-stone-200" },
  CANCELLED: { label: "Cancelled", note: "This booking has been cancelled.", tone: "bg-stone-100 text-stone-800 border-stone-200" },
  COMPLETED: { label: "Completed", note: "Thanks for visiting!", tone: "bg-stone-100 text-stone-800 border-stone-200" },
  NO_SHOW: { label: "Missed", note: "This appointment was missed.", tone: "bg-stone-100 text-stone-800 border-stone-200" },
};

function isBefore(ms: number) {
  return Date.now() < ms;
}

export default async function ManageBookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [booking, s] = await Promise.all([prisma.booking.findUnique({ where: { manageToken: token } }), getSettings()]);
  if (!booking) notFound();

  const status = STATUS[booking.status];
  const active = booking.status === "PENDING" || booking.status === "CONFIRMED";
  const cutoff = zonedToUtc(booking.date, booking.startMinute).getTime() - s.customerCancelHours * 3_600_000;
  const canCancel = active && isBefore(cutoff);
  const where = booking.status === "CONFIRMED" ? s.locationAddress || s.locationArea : s.locationArea;
  const wa = s.whatsapp ? whatsappLink(s.whatsapp, `Hi, it's ${booking.customerName} about booking ${booking.reference}`) : null;

  return (
    <div className="mx-auto max-w-2xl px-5 py-14 sm:px-8 lg:py-20">
      <p className="eyebrow">Booking {booking.reference}</p>
      <h1 className="display mt-4 text-4xl sm:text-5xl">{booking.serviceName}</h1>
      <div className={`mt-8 border px-5 py-4 ${status.tone}`}>
        <p className="font-medium">{status.label}</p>
        <p className="mt-1 text-sm opacity-80">{status.note}</p>
      </div>

      <dl className="mt-8 space-y-4 border border-line bg-surface p-6 text-sm sm:p-8">
        {[
          ["When", formatDateLong(booking.date)],
          ["Time", formatTimeRange(booking.startMinute, booking.endMinute)],
          ["Length", formatDuration(booking.durationMinutes)],
          ["Price", formatPrice(booking.pricePence, booking.priceIsFrom)],
          ["Where", where],
          ["Name", booking.customerName],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="grid grid-cols-[6rem_1fr] gap-3">
              <dt className="text-muted">{k}</dt>
              <dd className="whitespace-pre-line text-ink">{v}</dd>
            </div>
          ))}
      </dl>

      <div className="mt-8 flex flex-wrap gap-3">
        {booking.status === "CONFIRMED" && (
          <a
            className="btn-primary"
            target="_blank"
            rel="noreferrer"
            href={googleCalendarLink({
              title: `${booking.serviceName} with ${s.businessName}`,
              date: booking.date,
              startMinute: booking.startMinute,
              endMinute: booking.endMinute,
              location: where || undefined,
              details: `Booking ref ${booking.reference}`,
            })}
          >
            Add to Google Calendar
          </a>
        )}
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="btn-outline">
            Message on WhatsApp
          </a>
        )}
        {!active && (
          <Link href="/book" className="btn-outline">
            Book again
          </Link>
        )}
      </div>

      {active && (
        <div className="mt-12 border-t border-line pt-8">
          <h2 className="font-display text-2xl">Need to cancel?</h2>
          {canCancel ? (
            <>
              <p className="mt-2 text-sm leading-relaxed text-muted">You can cancel online up to {s.customerCancelHours} hours before your appointment.</p>
              <CancelBookingForm token={token} />
            </>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-muted">
              It&apos;s within {s.customerCancelHours} hours of your appointment, so please get in touch directly
              {s.phone ? ` on ${s.phone}` : ""}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
