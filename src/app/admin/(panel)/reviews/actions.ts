"use server";

import { revalidatePath } from "next/cache";
import type { ReviewStatus } from "@prisma/client";
import { fail, int, ok, str, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const refresh = () => revalidatePath("/", "layout");

export async function setReviewStatus(id: string, status: ReviewStatus) {
  await requireAdmin();
  await prisma.review.update({ where: { id }, data: { status } });
  refresh();
}

export async function toggleReviewFeatured(id: string, featured: boolean) {
  await requireAdmin();
  await prisma.review.update({ where: { id }, data: { isFeatured: featured } });
  refresh();
}

export async function deleteReview(id: string) {
  await requireAdmin();
  await prisma.review.delete({ where: { id } });
  refresh();
}

/** For kind words received elsewhere (Instagram DMs, texts). */
export async function addReview(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd, "name", 60);
  const body = str(fd, "body", 1500);
  const rating = int(fd, "rating", 5, 1, 5);
  if (name.length < 2) return fail("Please add the client's name.");
  if (body.length < 5) return fail("Please add the review text.");
  await prisma.review.create({ data: { name, body, rating, serviceName: str(fd, "serviceName", 100), status: "APPROVED" } });
  refresh();
  return ok("Review added");
}
