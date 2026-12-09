"use server";

import { revalidatePath } from "next/cache";
import { bool, fail, ok, str, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { moveInList } from "@/lib/reorder";

// FAQs and policies share one shape: a title, a body, an order, and a
// visibility flag. These actions handle both.

export type TextKind = "faq" | "policy";

const refresh = () => revalidatePath("/", "layout");

function fields(fd: FormData) {
  return { title: str(fd, "title", 200), body: str(fd, "body", 4000), isVisible: bool(fd, "isVisible") };
}

async function list(kind: TextKind) {
  return kind === "faq"
    ? prisma.faq.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true } })
    : prisma.policy.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true } });
}

export async function createTextItem(kind: TextKind, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { title, body } = fields(fd);
  if (!title || !body) return fail("Please fill in both boxes.");
  const sortOrder = (await list(kind)).length * 10;
  if (kind === "faq") await prisma.faq.create({ data: { question: title, answer: body, sortOrder } });
  else await prisma.policy.create({ data: { title, body, sortOrder } });
  refresh();
  return ok("Added");
}

export async function updateTextItem(kind: TextKind, id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { title, body, isVisible } = fields(fd);
  if (!title || !body) return fail("Please fill in both boxes.");
  if (kind === "faq") await prisma.faq.update({ where: { id }, data: { question: title, answer: body, isVisible } });
  else await prisma.policy.update({ where: { id }, data: { title, body, isVisible } });
  refresh();
  return ok();
}

export async function deleteTextItem(kind: TextKind, id: string) {
  await requireAdmin();
  if (kind === "faq") await prisma.faq.delete({ where: { id } });
  else await prisma.policy.delete({ where: { id } });
  refresh();
}

export async function moveTextItem(kind: TextKind, id: string, direction: "up" | "down") {
  await requireAdmin();
  const next = moveInList(await list(kind), id, direction);
  await prisma.$transaction(
    next.map((item, i) =>
      kind === "faq" ? prisma.faq.update({ where: { id: item.id }, data: { sortOrder: i * 10 } }) : prisma.policy.update({ where: { id: item.id }, data: { sortOrder: i * 10 } }),
    ),
  );
  refresh();
}
