"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { moveInList } from "@/lib/reorder";
import { deleteStoredFile } from "@/lib/storage";

const refresh = () => revalidatePath("/", "layout");

export async function addGalleryImage(img: { url: string; width: number; height: number }) {
  await requireAdmin();
  if (typeof img?.url !== "string" || !img.url) return;
  const first = await prisma.galleryImage.findFirst({ orderBy: { sortOrder: "asc" }, select: { sortOrder: true } });
  await prisma.galleryImage.create({
    data: {
      url: img.url.slice(0, 500),
      width: Math.max(1, Math.round(Number(img.width) || 1200)),
      height: Math.max(1, Math.round(Number(img.height) || 1500)),
      sortOrder: (first?.sortOrder ?? 0) - 10,
    },
  });
  refresh();
}

export async function updateGalleryImage(id: string, patch: { caption?: string; alt?: string; isVisible?: boolean; isFeatured?: boolean }) {
  await requireAdmin();
  await prisma.galleryImage.update({
    where: { id },
    data: {
      ...(typeof patch.caption === "string" ? { caption: patch.caption.trim().slice(0, 120) } : {}),
      ...(typeof patch.alt === "string" ? { alt: patch.alt.trim().slice(0, 200) } : {}),
      ...(typeof patch.isVisible === "boolean" ? { isVisible: patch.isVisible } : {}),
      ...(typeof patch.isFeatured === "boolean" ? { isFeatured: patch.isFeatured } : {}),
    },
  });
  refresh();
}

export async function deleteGalleryImage(id: string) {
  await requireAdmin();
  const img = await prisma.galleryImage.delete({ where: { id } });
  if (!img.url.startsWith("/placeholders/")) await deleteStoredFile(img.url);
  refresh();
}

export async function moveGalleryImage(id: string, direction: "up" | "down") {
  await requireAdmin();
  const all = await prisma.galleryImage.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], select: { id: true } });
  const next = moveInList(all, id, direction);
  await prisma.$transaction(next.map((g, i) => prisma.galleryImage.update({ where: { id: g.id }, data: { sortOrder: i * 10 } })));
  refresh();
}
