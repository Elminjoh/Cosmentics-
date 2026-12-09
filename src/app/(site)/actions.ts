"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, ok, str, type ActionState } from "@/lib/action-state";
import { createOnlineBooking } from "@/lib/booking";
import { notifyNewBooking, notifyNewReview, notifyOwnerCustomerCancelled } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { rateLimited } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { zonedToUtc } from "@/lib/time";
import { bookingRequestSchema, firstIssue, reviewSchema } from "@/lib/validation";

export type BookingActionResult =
  | { ok: true; reference: string; manageToken: string }
  | { ok: false; error: string; slotTaken?: boolean };

export async function requestBooking(input: unknown): Promise<BookingActionResult> {
  const parsed = bookingRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const data = parsed.data;

  // Honeypot filled in → almost certainly a bot. Pretend all is well.
  if (data.website) return { ok: true, reference: "RECEIVED", manageToken: "" };

  const settings = await getSettings();
  if (settings.requirePolicyAgree && !data.agreed) return { ok: false, error: "Please confirm you've read the booking policies." };
  if (await rateLimited("booking", 5, 10 * 60_000)) return { ok: false, error: "Too many booking attempts — please wait a few minutes and try again." };

  const result = await createOnlineBooking({
    serviceId: data.serviceId,
    date: data.date,
    startMinute: data.startMinute,
    customer: { name: data.name, email: data.email.toLowerCase(), phone: data.phone, notes: data.notes },
  });
  if (!result.ok) return { ok: false, error: result.error, slotTaken: result.code === "SLOT_TAKEN" };

  const booking = result.booking;
  after(() => notifyNewBooking(booking));
  revalidatePath("/admin", "layout");
  return { ok: true, reference: booking.reference, manageToken: booking.manageToken };
}

export async function cancelBookingByToken(token: string): Promise<ActionState> {
  const booking = await prisma.booking.findUnique({ where: { manageToken: token } });
  if (!booking) return fail("Booking not found.");
  if (booking.status !== "PENDING" && booking.status !== "CONFIRMED") return fail("This booking can no longer be cancelled online.");

  const settings = await getSettings();
  const cutoff = zonedToUtc(booking.date, booking.startMinute).getTime() - settings.customerCancelHours * 3_600_000;
  if (Date.now() > cutoff) {
    return fail(`Bookings can only be cancelled online up to ${settings.customerCancelHours} hours before. Please contact me directly.`);
  }

  const updated = await prisma.booking.update({ where: { id: booking.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
  after(() => notifyOwnerCustomerCancelled(updated));
  revalidatePath("/", "layout");
  return ok("Your booking has been cancelled.");
}

export async function submitReview(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = reviewSchema.safeParse({
    name: str(fd, "name"),
    rating: str(fd, "rating"),
    body: str(fd, "body"),
    serviceName: str(fd, "serviceName"),
    website: str(fd, "website"),
  });
  if (!parsed.success) return fail(firstIssue(parsed.error));
  if (parsed.data.website) return ok();
  if (await rateLimited("review", 3, 30 * 60_000)) return fail("You've sent a few reviews already — please try again later.");

  // A review sent from the post-appointment email link is tied to the booking.
  let bookingId: string | null = null;
  const token = str(fd, "b", 100);
  if (token) {
    const booking = await prisma.booking.findUnique({ where: { manageToken: token }, include: { reviews: { select: { id: true } } } });
    if (booking && booking.status === "COMPLETED") {
      if (booking.reviews.length) return fail("You've already left a review for this appointment — thank you!");
      bookingId = booking.id;
    }
  }

  const { name, rating, body, serviceName } = parsed.data;
  const review = await prisma.review.create({
    data: { name, rating, body, serviceName, bookingId, status: "PENDING" },
  });
  after(() => notifyNewReview(review));
  revalidatePath("/admin", "layout");
  return ok("Thank you! Your review will appear once it's been approved.");
}
