import "server-only";
import { randomBytes } from "node:crypto";
import type { Booking, Prisma } from "@prisma/client";
import { findClashes, getSlotsForDates } from "./availability";
import { prisma } from "./prisma";
import { getSettings } from "./settings";
import { zonedToUtc } from "./time";

// All booking writes take the same Postgres advisory lock, so two customers
// can never grab the same slot at the same moment.
const BOOKING_LOCK = "SELECT pg_advisory_xact_lock(727274)";

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomReference() {
  const bytes = randomBytes(6);
  return Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join("");
}

async function uniqueReference(tx: Prisma.TransactionClient) {
  for (let i = 0; i < 8; i++) {
    const ref = randomReference();
    if (!(await tx.booking.findUnique({ where: { reference: ref }, select: { id: true } }))) return ref;
  }
  throw new Error("Could not generate a booking reference");
}

export type BookingResult = { ok: true; booking: Booking } | { ok: false; error: string; code?: "SLOT_TAKEN" | "CLASH" | "INVALID" };

type Customer = { name: string; email: string | null; phone: string; notes: string };

/** A customer booking from the website. Must land on a currently free slot. */
export async function createOnlineBooking(input: {
  serviceId: string;
  date: string;
  startMinute: number;
  customer: Customer;
}): Promise<BookingResult> {
  const settings = await getSettings();
  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, isVisible: true, isBookable: true, category: { isVisible: true } },
  });
  if (!service) return { ok: false, error: "That service is no longer available. Please choose another.", code: "INVALID" };

  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRawUnsafe(BOOKING_LOCK);
      const slots = (await getSlotsForDates(tx, [input.date], service.durationMinutes, settings))[input.date] ?? [];
      if (!slots.includes(input.startMinute)) {
        return { ok: false as const, code: "SLOT_TAKEN" as const, error: "Sorry — that time has just been taken. Please pick another." };
      }
      const endMinute = input.startMinute + service.durationMinutes;
      const booking = await tx.booking.create({
        data: {
          reference: await uniqueReference(tx),
          manageToken: randomBytes(24).toString("base64url"),
          status: "PENDING",
          source: "ONLINE",
          serviceId: service.id,
          serviceName: service.name,
          pricePence: service.pricePence,
          priceIsFrom: service.priceIsFrom,
          durationMinutes: service.durationMinutes,
          date: input.date,
          startMinute: input.startMinute,
          endMinute,
          startsAt: zonedToUtc(input.date, input.startMinute),
          endsAt: zonedToUtc(input.date, endMinute),
          customerName: input.customer.name,
          customerEmail: input.customer.email,
          customerPhone: input.customer.phone,
          notes: input.customer.notes,
        },
      });
      return { ok: true as const, booking };
    },
    { timeout: 15_000, maxWait: 10_000 },
  );
}

/**
 * Chelsey adding a booking herself (e.g. from an Instagram DM). Ignores her
 * availability windows but still refuses to double-book.
 */
export async function createAdminBooking(input: {
  serviceId: string | null;
  serviceName: string;
  pricePence: number;
  priceIsFrom: boolean;
  durationMinutes: number;
  date: string;
  startMinute: number;
  status: "PENDING" | "CONFIRMED";
  customer: Customer;
  adminNotes: string;
}): Promise<BookingResult> {
  const endMinute = input.startMinute + input.durationMinutes;
  if (endMinute > 24 * 60) return { ok: false, error: "The appointment must finish before midnight.", code: "INVALID" };

  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRawUnsafe(BOOKING_LOCK);
      const clashes = await findClashes(tx, input.date, input.startMinute, endMinute);
      if (clashes.length) {
        return { ok: false as const, code: "CLASH" as const, error: `That overlaps an existing booking (${clashes.map((c) => c.customerName).join(", ")}).` };
      }
      const booking = await tx.booking.create({
        data: {
          reference: await uniqueReference(tx),
          manageToken: randomBytes(24).toString("base64url"),
          status: input.status,
          source: "ADMIN",
          serviceId: input.serviceId,
          serviceName: input.serviceName,
          pricePence: input.pricePence,
          priceIsFrom: input.priceIsFrom,
          durationMinutes: input.durationMinutes,
          date: input.date,
          startMinute: input.startMinute,
          endMinute,
          startsAt: zonedToUtc(input.date, input.startMinute),
          endsAt: zonedToUtc(input.date, endMinute),
          customerName: input.customer.name,
          customerEmail: input.customer.email,
          customerPhone: input.customer.phone,
          notes: input.customer.notes,
          adminNotes: input.adminNotes,
          confirmedAt: input.status === "CONFIRMED" ? new Date() : null,
        },
      });
      return { ok: true as const, booking };
    },
    { timeout: 15_000, maxWait: 10_000 },
  );
}

export async function rescheduleBooking(id: string, date: string, startMinute: number): Promise<BookingResult> {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRawUnsafe(BOOKING_LOCK);
      const current = await tx.booking.findUnique({ where: { id } });
      if (!current) return { ok: false as const, error: "Booking not found.", code: "INVALID" as const };
      const endMinute = startMinute + current.durationMinutes;
      if (endMinute > 24 * 60) return { ok: false as const, error: "The appointment must finish before midnight.", code: "INVALID" as const };
      const clashes = await findClashes(tx, date, startMinute, endMinute, id);
      if (clashes.length) {
        return { ok: false as const, code: "CLASH" as const, error: `That overlaps an existing booking (${clashes.map((c) => c.customerName).join(", ")}).` };
      }
      const booking = await tx.booking.update({
        where: { id },
        data: { date, startMinute, endMinute, startsAt: zonedToUtc(date, startMinute), endsAt: zonedToUtc(date, endMinute) },
      });
      return { ok: true as const, booking };
    },
    { timeout: 15_000, maxWait: 10_000 },
  );
}
