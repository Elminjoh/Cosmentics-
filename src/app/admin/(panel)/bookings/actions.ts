"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { BookingStatus } from "@prisma/client";
import { bool, fail, int, ok, str, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { findClashes } from "@/lib/availability";
import { createAdminBooking, rescheduleBooking } from "@/lib/booking";
import { parsePriceToPence } from "@/lib/format";
import { notifyCustomer, sendReviewRequest, type StatusEmailKind } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { hhmmToMinutes, isDateKey } from "@/lib/time";

function refresh() {
  revalidatePath("/", "layout");
}

async function setStatus(id: string, status: BookingStatus, email?: { kind: StatusEmailKind; message: string; send: boolean }) {
  await requireAdmin();
  const now = new Date();
  const booking = await prisma.booking.update({
    where: { id },
    data: {
      status,
      ...(status === "CONFIRMED" ? { confirmedAt: now } : {}),
      ...(status === "CANCELLED" || status === "DECLINED" ? { cancelledAt: now } : {}),
    },
  });
  if (email?.send) after(() => notifyCustomer(booking, email.kind, email.message));
  refresh();
  return booking;
}

// Quick-action buttons email the client by default; the detail page offers a
// "don't email" checkbox (name="silent") and an optional personal message.
function emailOpts(kind: StatusEmailKind, fd?: FormData) {
  return { kind, message: fd ? str(fd, "message", 1000) : "", send: !(fd && bool(fd, "silent")) };
}

export async function confirmBooking(id: string, fd?: FormData) {
  await setStatus(id, "CONFIRMED", emailOpts("confirmed", fd));
}

export async function declineBooking(id: string, fd?: FormData) {
  await setStatus(id, "DECLINED", emailOpts("declined", fd));
}

export async function cancelBooking(id: string, fd?: FormData) {
  await setStatus(id, "CANCELLED", emailOpts("cancelled", fd));
}

export async function completeBooking(id: string) {
  const booking = await setStatus(id, "COMPLETED");
  if (!booking.reviewRequestedAt && booking.customerEmail) {
    after(async () => {
      if (await sendReviewRequest(booking)) {
        await prisma.booking.update({ where: { id }, data: { reviewRequestedAt: new Date() } });
      }
    });
  }
}

export async function markNoShow(id: string) {
  await setStatus(id, "NO_SHOW");
}

export async function reopenBooking(id: string): Promise<ActionState> {
  await requireAdmin();
  const b = await prisma.booking.findUnique({ where: { id } });
  if (!b) return fail("Booking not found.");
  const clashes = await findClashes(prisma, b.date, b.startMinute, b.endMinute, id);
  if (clashes.length) return fail(`That time is now taken by ${clashes.map((c) => c.customerName).join(", ")}. Move this booking first.`);
  await setStatus(id, "CONFIRMED");
  return ok("Booking set back to confirmed");
}

export async function saveAdminNotes(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.booking.update({ where: { id }, data: { adminNotes: str(fd, "adminNotes", 4000) } });
  refresh();
  return ok("Notes saved");
}

export async function reschedule(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const date = str(fd, "date");
  const start = hhmmToMinutes(str(fd, "time"));
  if (!isDateKey(date) || start === null) return fail("Please choose a valid date and time.");
  const result = await rescheduleBooking(id, date, start);
  if (!result.ok) return fail(result.error);
  if (bool(fd, "notify")) after(() => notifyCustomer(result.booking, "rescheduled", str(fd, "message", 1000)));
  refresh();
  return ok("Appointment moved");
}

export async function deleteBooking(id: string) {
  await requireAdmin();
  await prisma.booking.delete({ where: { id } });
  refresh();
  redirect("/admin/bookings");
}

export async function createBooking(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const date = str(fd, "date");
  const start = hhmmToMinutes(str(fd, "time"));
  const name = str(fd, "name", 80);
  const phone = str(fd, "phone", 30);
  const email = str(fd, "email", 120).toLowerCase() || null;
  if (!isDateKey(date) || start === null) return fail("Please choose a valid date and time.");
  if (name.length < 2) return fail("Please add the client's name.");
  if (!phone) return fail("Please add a phone number.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("That email address doesn't look right.");

  const serviceId = str(fd, "serviceId");
  let service: { id: string | null; name: string; pricePence: number; priceIsFrom: boolean; durationMinutes: number };
  if (serviceId && serviceId !== "custom") {
    const s = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!s) return fail("Please choose a service.");
    service = { id: s.id, name: s.name, pricePence: s.pricePence, priceIsFrom: s.priceIsFrom, durationMinutes: s.durationMinutes };
  } else {
    const customName = str(fd, "customName", 100);
    const price = parsePriceToPence(str(fd, "customPrice") || "0");
    const duration = int(fd, "customDuration", 0, 15, 12 * 60);
    if (!customName) return fail("Please name the custom service.");
    if (price === null) return fail("Please enter a valid price, e.g. 45 or 45.50.");
    service = { id: null, name: customName, pricePence: price, priceIsFrom: false, durationMinutes: duration };
  }

  const status = str(fd, "status") === "PENDING" ? "PENDING" : "CONFIRMED";
  const result = await createAdminBooking({
    serviceId: service.id,
    serviceName: service.name,
    pricePence: service.pricePence,
    priceIsFrom: service.priceIsFrom,
    durationMinutes: service.durationMinutes,
    date,
    startMinute: start,
    status,
    customer: { name, phone, email, notes: str(fd, "notes", 1000) },
    adminNotes: str(fd, "adminNotes", 4000),
  });
  if (!result.ok) return fail(result.error);

  const booking = result.booking;
  if (status === "CONFIRMED" && bool(fd, "notify") && booking.customerEmail) after(() => notifyCustomer(booking, "confirmed"));
  refresh();
  redirect(`/admin/bookings/${booking.id}`);
}
