"use server";

import { redirect } from "next/navigation";
import { fail, str, type ActionState } from "@/lib/action-state";
import { endSession, startSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { rateLimited } from "@/lib/rate-limit";

export async function login(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (await rateLimited("login", 8, 15 * 60_000)) return fail("Too many attempts. Please wait 15 minutes and try again.");

  const email = str(fd, "email", 200).toLowerCase();
  const password = str(fd, "password", 200);
  const admin = email ? await prisma.adminUser.findUnique({ where: { email } }) : null;
  const valid = admin ? await verifyPassword(password, admin.passwordHash) : false;
  if (!admin || !valid) return fail("That email and password don't match.");

  await startSession(admin.id, admin.sessionVersion);
  const next = str(fd, "next", 200);
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
