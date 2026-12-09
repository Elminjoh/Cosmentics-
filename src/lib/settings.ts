import "server-only";
import { cache } from "react";
import { prisma } from "./prisma";

/** The single settings row, created with defaults on first use. */
export const getSettings = cache(async () => {
  const existing = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.siteSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
});

export type Settings = Awaited<ReturnType<typeof getSettings>>;

export function siteUrl() {
  const url = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}
