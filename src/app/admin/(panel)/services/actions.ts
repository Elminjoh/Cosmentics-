"use server";

import { revalidatePath } from "next/cache";
import { bool, fail, int, ok, str, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { parsePriceToPence, slugify } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { moveInList } from "@/lib/reorder";
import { deleteStoredFile } from "@/lib/storage";

const refresh = () => revalidatePath("/", "layout");

async function uniqueSlug(name: string, excludeId?: string) {
  const base = slugify(name);
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const clash = await prisma.serviceCategory.findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } });
    if (!clash) return slug;
  }
  return `${base}-${Date.now()}`;
}

function categoryData(fd: FormData) {
  return {
    name: str(fd, "name", 60),
    headline: str(fd, "headline", 120),
    description: str(fd, "description", 600),
    image: str(fd, "image", 500) || null,
    isVisible: bool(fd, "isVisible"),
  };
}

export async function createCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const data = categoryData(fd);
  if (!data.name) return fail("Please give the category a name.");
  const count = await prisma.serviceCategory.count();
  await prisma.serviceCategory.create({ data: { ...data, isVisible: true, slug: await uniqueSlug(data.name), sortOrder: count * 10 } });
  refresh();
  return ok("Category added");
}

export async function updateCategory(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const data = categoryData(fd);
  if (!data.name) return fail("Please give the category a name.");
  const current = await prisma.serviceCategory.findUnique({ where: { id } });
  if (!current) return fail("Category not found.");
  await prisma.serviceCategory.update({
    where: { id },
    data: { ...data, slug: current.name === data.name ? current.slug : await uniqueSlug(data.name, id) },
  });
  if (current.image && current.image !== data.image) await deleteStoredFile(current.image);
  refresh();
  return ok();
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  const cat = await prisma.serviceCategory.delete({ where: { id } });
  await deleteStoredFile(cat.image);
  refresh();
}

export async function moveCategory(id: string, direction: "up" | "down") {
  await requireAdmin();
  const all = await prisma.serviceCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const next = moveInList(all, id, direction);
  await prisma.$transaction(next.map((c, i) => prisma.serviceCategory.update({ where: { id: c.id }, data: { sortOrder: i * 10 } })));
  refresh();
}

function serviceData(fd: FormData) {
  const price = parsePriceToPence(str(fd, "price"));
  const duration = int(fd, "durH", 0, 0, 12) * 60 + int(fd, "durM", 0, 0, 59);
  return {
    price,
    duration,
    data: {
      name: str(fd, "name", 100),
      description: str(fd, "description", 400),
      priceIsFrom: bool(fd, "priceIsFrom"),
      isVisible: bool(fd, "isVisible"),
      isBookable: bool(fd, "isBookable"),
    },
  };
}

function validateService(s: ReturnType<typeof serviceData>) {
  if (!s.data.name) return "Please give the service a name.";
  if (s.price === null) return "Please enter a price like 45 or 45.50.";
  if (s.duration < 15) return "Please set how long the appointment takes (at least 15 minutes).";
  return null;
}

export async function createService(categoryId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const s = serviceData(fd);
  const error = validateService(s);
  if (error) return fail(error);
  const count = await prisma.service.count({ where: { categoryId } });
  await prisma.service.create({
    data: { ...s.data, isVisible: true, isBookable: true, categoryId, pricePence: s.price!, durationMinutes: s.duration, sortOrder: count * 10 },
  });
  refresh();
  return ok("Service added");
}

export async function updateService(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const s = serviceData(fd);
  const error = validateService(s);
  if (error) return fail(error);
  const categoryId = str(fd, "categoryId");
  await prisma.service.update({
    where: { id },
    data: { ...s.data, pricePence: s.price!, durationMinutes: s.duration, ...(categoryId ? { categoryId } : {}) },
  });
  refresh();
  return ok();
}

export async function deleteService(id: string) {
  await requireAdmin();
  await prisma.service.delete({ where: { id } });
  refresh();
}

export async function moveService(id: string, direction: "up" | "down") {
  await requireAdmin();
  const svc = await prisma.service.findUnique({ where: { id }, select: { categoryId: true } });
  if (!svc) return;
  const all = await prisma.service.findMany({ where: { categoryId: svc.categoryId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const next = moveInList(all, id, direction);
  await prisma.$transaction(next.map((s, i) => prisma.service.update({ where: { id: s.id }, data: { sortOrder: i * 10 } })));
  refresh();
}
