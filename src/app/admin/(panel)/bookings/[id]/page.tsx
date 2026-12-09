import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarPlus, Mail, MessageCircle, Phone } from "lucide-react";
import { Card, PageTitle, StatusBadge } from "@/components/admin/server-ui";
import { ActionForm, Field, SubmitButton, Toggle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDuration, formatPrice, telLink, whatsappLink } from "@/lib/format";
import { googleCalendarLink } from "@/lib/ics";
import { prisma } from "@/lib/prisma";
import { getSettings, siteUrl } from "@/lib/settings";
import { TIMEZONE, formatDateLong, formatDateShort, formatTime, formatTimeRange, minutesToHHMM, todayKey } from "@/lib/time";
import {
  cancelBooking,
  completeBooking,
  confirmBooking,
  declineBooking,
  deleteBooking,
  markNoShow,
  reopenBooking,
  reschedule,
  saveAdminNotes,
} from "../actions";

export const metadata: Metadata = { title: "Booking" };

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: TIMEZONE });

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [b, s] = await Promise.all([prisma.booking.findUnique({ where: { id } }), getSettings()]);
  if (!b) notFound();

  const firstName = b.customerName.split(" ")[0];
  const wa = whatsappLink(b.customerPhone, `Hi ${firstName}, it's ${s.businessName} about your ${b.serviceName} on ${formatDateShort(b.date)} at ${formatTime(b.startMinute)}.`);
  const tel = telLink(b.customerPhone);
  const isPast = b.date < todayKey();
  const gcal = googleCalendarLink({
    title: `${b.serviceName} — ${b.customerName}`,
    date: b.date,
    startMinute: b.startMinute,
    endMinute: b.endMinute,
    details: [`Phone: ${b.customerPhone}`, b.customerEmail ? `Email: ${b.customerEmail}` : "", b.notes ? `Notes: ${b.notes}` : "", `${siteUrl()}/admin/bookings/${b.id}`].filter(Boolean).join("\n"),
  });

  return (
    <>
      <Link href="/admin/bookings" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={15} /> All bookings
      </Link>
      <PageTitle
        title={b.customerName}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={b.status} /> <span>Ref {b.reference}</span> <span>·</span>
            <span>{b.source === "ONLINE" ? "Booked online" : "Added by you"}</span>
            <span>·</span>
            <span>{dateTime.format(b.createdAt)}</span>
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card title="Appointment">
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <Item label="Service" value={b.serviceName} />
              <Item label="Price" value={formatPrice(b.pricePence, b.priceIsFrom)} />
              <Item label="Date" value={formatDateLong(b.date)} />
              <Item label="Time" value={`${formatTimeRange(b.startMinute, b.endMinute)} · ${formatDuration(b.durationMinutes)}`} />
            </dl>
            {b.notes && (
              <div className="mt-5 rounded-md bg-bg p-4 text-sm">
                <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted">Client&apos;s notes</p>
                <p className="whitespace-pre-line text-ink">{b.notes}</p>
              </div>
            )}
          </Card>

          {b.status === "PENDING" && (
            <Card title="Reply to this request" description="The time is held until you confirm or decline. The client gets an email either way.">
              <div className="grid gap-5 md:grid-cols-2">
                <form action={confirmBooking.bind(null, b.id)} className="space-y-3 rounded-md border border-emerald-200 bg-emerald-50/50 p-4">
                  <Field label="Message (optional)">
                    <textarea name="message" rows={2} className="field rounded-md text-sm" placeholder="e.g. Please bring 3 packs of hair!" />
                  </Field>
                  <Toggle name="silent" label="Don't email the client" />
                  <SubmitButton className="btn w-full rounded-md bg-emerald-700 text-white hover:bg-emerald-800">Confirm booking</SubmitButton>
                </form>
                <form action={declineBooking.bind(null, b.id)} className="space-y-3 rounded-md border border-line p-4">
                  <Field label="Reason (optional)">
                    <textarea name="message" rows={2} className="field rounded-md text-sm" placeholder="e.g. I'm fully booked that day, could you do Saturday?" />
                  </Field>
                  <Toggle name="silent" label="Don't email the client" />
                  <SubmitButton className="btn w-full rounded-md border border-ink/20 text-ink hover:border-ink" confirmMessage="Decline this request?">
                    Decline
                  </SubmitButton>
                </form>
              </div>
            </Card>
          )}

          {b.status === "CONFIRMED" && (
            <Card title="After the appointment">
              <div className="flex flex-wrap gap-3">
                <form action={completeBooking.bind(null, b.id)}>
                  <SubmitButton className="btn rounded-md bg-ink px-4 py-2.5 text-bg hover:bg-accent">Mark as done{b.customerEmail && s.sendReviewRequests ? " & ask for a review" : ""}</SubmitButton>
                </form>
                <form action={markNoShow.bind(null, b.id)}>
                  <SubmitButton className="btn rounded-md border border-line px-4 py-2.5 hover:border-ink" confirmMessage="Mark as a no-show?">
                    No-show
                  </SubmitButton>
                </form>
              </div>
              {!isPast && <p className="mt-3 text-xs text-muted">Use these once the appointment has happened.</p>}
            </Card>
          )}

          {(b.status === "PENDING" || b.status === "CONFIRMED") && (
            <Card title="Move appointment" description="Pick a new date and start time. Only checks for clashes with other bookings — not your availability.">
              <ActionForm action={reschedule.bind(null, b.id)} submitLabel="Move appointment">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="New date">
                    <input type="date" name="date" required defaultValue={b.date} className="field rounded-md" />
                  </Field>
                  <Field label="New start time">
                    <input type="time" name="time" required step={900} defaultValue={minutesToHHMM(b.startMinute)} className="field rounded-md" />
                  </Field>
                </div>
                <Field label="Message to client (optional)">
                  <input name="message" className="field rounded-md" placeholder="e.g. Thanks for being flexible!" />
                </Field>
                <Toggle name="notify" defaultChecked={Boolean(b.customerEmail)} label="Email the client the new time" />
              </ActionForm>
            </Card>
          )}

          <Card title="Private notes" description="Only you can see these. They're also added to your calendar feed.">
            <ActionForm action={saveAdminNotes.bind(null, b.id)} submitLabel="Save notes">
              <textarea name="adminNotes" rows={3} defaultValue={b.adminNotes} className="field rounded-md" placeholder="Deposit paid, hair colour, packs needed…" />
            </ActionForm>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Client">
            <dl className="space-y-3 text-sm">
              <Item label="Name" value={b.customerName} />
              <Item label="Phone" value={b.customerPhone} />
              {b.customerEmail && <Item label="Email" value={b.customerEmail} />}
            </dl>
            <div className="mt-5 grid gap-2">
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="btn rounded-md bg-[#1f8a4c] px-4 py-2.5 text-white hover:opacity-90">
                  <MessageCircle size={16} /> WhatsApp
                </a>
              )}
              {tel && (
                <a href={tel} className="btn rounded-md border border-line px-4 py-2.5 hover:border-ink">
                  <Phone size={16} /> Call
                </a>
              )}
              {b.customerEmail && (
                <a href={`mailto:${b.customerEmail}?subject=${encodeURIComponent(`Your ${b.serviceName} appointment`)}`} className="btn rounded-md border border-line px-4 py-2.5 hover:border-ink">
                  <Mail size={16} /> Email
                </a>
              )}
              <a href={gcal} target="_blank" rel="noreferrer" className="btn rounded-md border border-line px-4 py-2.5 hover:border-ink">
                <CalendarPlus size={16} /> Add to Google Calendar
              </a>
            </div>
          </Card>

          <Card title="More">
            <div className="space-y-3">
              {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                <form action={cancelBooking.bind(null, b.id)} className="space-y-3">
                  <input name="message" className="field rounded-md text-sm" placeholder="Reason (optional, sent to client)" />
                  <Toggle name="silent" label="Don't email the client" />
                  <SubmitButton className="btn w-full rounded-md border border-red-200 px-4 py-2.5 text-red-800 hover:bg-red-50" confirmMessage="Cancel this appointment? The time becomes free again.">
                    Cancel appointment
                  </SubmitButton>
                </form>
              )}
              {!(b.status === "PENDING" || b.status === "CONFIRMED") && (
                <ActionForm action={reopenBooking.bind(null, b.id)} submitLabel="Set back to confirmed" className="space-y-2">
                  <p className="text-xs text-muted">Re-activates this booking (no email is sent).</p>
                </ActionForm>
              )}
              <form action={deleteBooking.bind(null, b.id)}>
                <SubmitButton className="w-full py-2 text-center text-xs text-muted hover:text-red-700" confirmMessage="Permanently delete this booking? This can't be undone.">
                  Delete booking permanently
                </SubmitButton>
              </form>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-ink">{value}</dd>
    </div>
  );
}
