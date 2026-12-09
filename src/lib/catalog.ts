import "server-only";
import { prisma } from "./prisma";

/** Visible categories with their visible services, in Chelsey's order. */
export async function getPublicCatalog() {
  const categories = await prisma.serviceCategory.findMany({
    where: { isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { services: { where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
  });
  return categories
    .filter((c) => c.services.length > 0)
    .map((c) => ({ ...c, minPricePence: Math.min(...c.services.map((s) => s.pricePence)) }));
}

export type PublicCategory = Awaited<ReturnType<typeof getPublicCatalog>>[number];

export async function getPublicReviews(limit?: number) {
  const reviews = await prisma.review.findMany({
    where: { status: "APPROVED" },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
  return reviews.map((r) => ({
    id: r.id,
    name: r.name,
    rating: r.rating,
    body: r.body,
    serviceName: r.serviceName,
    verified: Boolean(r.bookingId),
    createdAt: r.createdAt,
  }));
}

export async function getReviewStats() {
  const agg = await prisma.review.aggregate({ where: { status: "APPROVED" }, _avg: { rating: true }, _count: true });
  return { average: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : null, count: agg._count };
}
