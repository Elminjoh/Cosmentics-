"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { bool, fail, int, ok, str, type ActionState } from "@/lib/action-state";
import { requireAdmin, startSession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

const refresh = () => revalidatePath("/", "layout");

export async function saveBookingRules(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.siteSettings.update({
    where: { id: 1 },
    data: {
      slotIntervalMinutes: int(fd, "slotIntervalMinutes", 60, 15, 240),
      minNoticeHours: int(fd, "minNoticeHours", 24, 0, 24 * 14),
      maxAdvanceDays: int(fd, "maxAdvanceDays", 60, 1, 365),
      bufferMinutes: int(fd, "bufferMinutes", 0, 0, 240),
      customerCancelHours: int(fd, "customerCancelHours", 48, 0, 24 * 14),
      requirePolicyAgree: bool(fd, "requirePolicyAgree"),
      bookingSuccessMessage: str(fd, "bookingSuccessMessage", 400) || "Thank you! Your request has been sent.",
    },
  });
  refresh();
  return ok();
}

export async function saveNotifications(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const notificationEmail = str(fd, "notificationEmail", 120).toLowerCase();
  if (notificationEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notificationEmail)) return fail("That email address doesn't look right.");
  await prisma.siteSettings.update({
    where: { id: 1 },
    data: {
      notificationEmail,
      sendCustomerEmails: bool(fd, "sendCustomerEmails"),
      sendReviewRequests: bool(fd, "sendReviewRequests"),
      notifyOnNewReview: bool(fd, "notifyOnNewReview"),
    },
  });
  refresh();
  return ok();
}

export async function saveCalendarPrefs(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.siteSettings.update({ where: { id: 1 }, data: { calendarIncludePending: bool(fd, "calendarIncludePending") } });
  refresh();
  return ok();
}

export async function regenerateCalendarToken(): Promise<ActionState> {
  await requireAdmin();
  await prisma.siteSettings.update({ where: { id: 1 }, data: { calendarToken: randomUUID() } });
  refresh();
  return ok("New link created — re-add it to your calendar");
}

export async function saveAccount(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
  const current = str(fd, "currentPassword", 200);
  if (!(await verifyPassword(current, user.passwordHash))) return fail("Your current password isn't right.");

  const name = str(fd, "name", 60) || user.name;
  const email = str(fd, "email", 120).toLowerCase() || user.email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("That email address doesn't look right.");
  const newPassword = str(fd, "newPassword", 200);
  if (newPassword && newPassword.length < 10) return fail("Please use at least 10 characters for your new password.");
  if (newPassword && newPassword !== str(fd, "confirmPassword", 200)) return fail("The new passwords don't match.");
  if (email !== user.email && (await prisma.adminUser.findUnique({ where: { email } }))) return fail("That email is already in use.");

  const updated = await prisma.adminUser.update({
    where: { id: user.id },
    data: {
      name,
      email,
      ...(newPassword ? { passwordHash: await hashPassword(newPassword), sessionVersion: { increment: 1 } } : {}),
    },
  });
  // Changing the password signs out every other device; keep this one signed in.
  if (newPassword) await startSession(updated.id, updated.sessionVersion);
  refresh();
  return ok(newPassword ? "Saved — other devices have been signed out" : "Saved");
}
