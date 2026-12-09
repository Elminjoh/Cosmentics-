import Link from "next/link";
import type { Booking } from "@prisma/client";
import { confirmBooking, declineBooking } from "@/app/admin/(panel)/bookings/actions";
import { formatDateShort, formatTimeRange } from "@/lib/time";
import { StatusBadge } from "./server-ui";
import { SubmitButton } from "./ui";

export function BookingRow({ b, showDate = true, quickActions = true }: { b: Booking; showDate?: boolean; quickActions?: boolean }) {
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-5">
      <Link href={`/admin/bookings/${b.id}`} className="group flex min-w-0 flex-1 items-start gap-4">
        <div className="w-24 shrink-0 text-sm">
          {showDate && <p className="font-medium text-ink">{formatDateShort(b.date)}</p>}
          <p className="text-muted">{formatTimeRange(b.startMinute, b.endMinute).replace(" – ", "–")}</p>
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-ink group-hover:underline">{b.customerName}</p>
          <p className="truncate text-sm text-muted">{b.serviceName}</p>
        </div>
      </Link>
      <div className="flex shrink-0 items-center gap-2 pl-28 sm:pl-0">
        {b.status === "PENDING" && quickActions ? (
          <>
            <form action={confirmBooking.bind(null, b.id)}>
              <SubmitButton className="btn rounded-md bg-emerald-700 px-3.5 py-2 text-white hover:bg-emerald-800" pendingLabel="…">
                Confirm
              </SubmitButton>
            </form>
            <form action={declineBooking.bind(null, b.id)}>
              <SubmitButton className="btn rounded-md border border-line px-3.5 py-2 text-ink hover:border-ink" pendingLabel="…" confirmMessage={`Decline ${b.customerName}'s request? They'll get an email.`}>
                Decline
              </SubmitButton>
            </form>
          </>
        ) : (
          <StatusBadge status={b.status} />
        )}
      </div>
    </li>
  );
}
