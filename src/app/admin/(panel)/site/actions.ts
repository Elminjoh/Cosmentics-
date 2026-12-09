"use server";

import { revalidatePath } from "next/cache";
import { bool, fail, ok, str, type ActionState } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { deleteStoredFile } from "@/lib/storage";
import { FONT_PAIRINGS, HOME_SECTIONS, PALETTES, isHexColor } from "@/lib/theme";

// Text fields Chelsey can edit, with max lengths. Only fields present in the
// submitted form are updated, so each card on the page saves independently.
const TEXT_FIELDS: Record<string, number> = {
  businessName: 60,
  tagline: 140,
  heroEyebrow: 80,
  heroTitle: 140,
  heroSubtitle: 400,
  heroCtaLabel: 40,
  aboutTitle: 120,
  aboutBody: 3000,
  servicesTitle: 120,
  servicesSubtitle: 400,
  galleryTitle: 120,
  gallerySubtitle: 400,
  reviewsTitle: 120,
  reviewsSubtitle: 400,
  faqTitle: 120,
  policiesTitle: 120,
  policiesIntro: 400,
  bookingTitle: 120,
  bookingIntro: 400,
  ctaTitle: 120,
  ctaBody: 400,
  phone: 30,
  email: 120,
  instagram: 120,
  tiktok: 120,
  whatsapp: 30,
  locationArea: 120,
  locationAddress: 300,
};

const IMAGE_FIELDS = ["heroImage", "aboutImage"] as const;

export async function saveSite(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const current = await getSettings();
  const data: Record<string, unknown> = {};

  for (const [key, max] of Object.entries(TEXT_FIELDS)) {
    if (fd.has(key)) data[key] = str(fd, key, max);
  }
  if (fd.has("businessName") && !data.businessName) return fail("Your business name can't be empty.");
  if (fd.has("email") && data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))) return fail("That email address doesn't look right.");

  const replacedImages: string[] = [];
  for (const key of IMAGE_FIELDS) {
    if (!fd.has(key)) continue;
    const value = str(fd, key, 500) || null;
    data[key] = value;
    if (current[key] && current[key] !== value) replacedImages.push(current[key]!);
  }

  if (fd.has("palette")) {
    const palette = str(fd, "palette");
    if (PALETTES[palette]) data.palette = palette;
    const accent = str(fd, "accentColor");
    data.accentColor = bool(fd, "useCustomAccent") && isHexColor(accent) ? accent : "";
  }
  if (fd.has("fontPairing")) {
    const font = str(fd, "fontPairing");
    if (FONT_PAIRINGS[font]) data.fontPairing = font;
  }
  if (fd.has("heroLayout")) data.heroLayout = str(fd, "heroLayout") === "full" ? "full" : "split";

  if (fd.has("homeSectionOrder")) {
    const order = str(fd, "homeSectionOrder")
      .split(",")
      .filter((k) => k in HOME_SECTIONS);
    const missing = Object.keys(HOME_SECTIONS).filter((k) => !order.includes(k));
    data.homeSectionOrder = [...new Set([...order, ...missing])];
    data.homeSectionHidden = str(fd, "homeSectionHidden")
      .split(",")
      .filter((k) => k in HOME_SECTIONS);
  }

  await prisma.siteSettings.update({ where: { id: 1 }, data });
  await Promise.all(replacedImages.filter((u) => !u.startsWith("/placeholders/")).map(deleteStoredFile));
  revalidatePath("/", "layout");
  return ok("Saved — refresh the website to see it");
}
