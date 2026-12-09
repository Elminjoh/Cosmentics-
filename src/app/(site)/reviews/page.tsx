import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { ReviewCard } from "@/components/site/ReviewCard";
import { ReviewForm } from "@/components/site/ReviewForm";
import { Stars } from "@/components/site/Stars";
import { getPublicCatalog, getPublicReviews, getReviewStats } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  const { b } = await searchParams;
  const [s, reviews, stats, catalog] = await Promise.all([getSettings(), getPublicReviews(), getReviewStats(), getPublicCatalog()]);

  // Arrived from the "how was your appointment?" email → prefill.
  let prefill: { name: string; serviceName: string; token: string } | null = null;
  if (b) {
    const booking = await prisma.booking.findUnique({ where: { manageToken: b }, select: { customerName: true, serviceName: true, status: true } });
    if (booking?.status === "COMPLETED") prefill = { name: booking.customerName, serviceName: booking.serviceName, token: b };
  }
  const serviceNames = Array.from(new Set(catalog.flatMap((c) => c.services.map((x) => x.name))));

  return (
    <>
      <PageHeader eyebrow="Reviews" title={s.reviewsTitle} subtitle={s.reviewsSubtitle}>
        {stats.average && (
          <div className="mt-8 flex items-center gap-4">
            <span className="font-display text-5xl">{stats.average.toFixed(1)}</span>
            <div>
              <Stars rating={Math.round(stats.average)} size={16} />
              <p className="mt-1 text-sm text-muted">
                from {stats.count} review{stats.count === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        )}
      </PageHeader>

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        {reviews.length ? (
          <div className="columns-1 gap-6 md:columns-2 lg:columns-3 [&>*]:mb-6 [&>*]:break-inside-avoid">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </div>
        ) : (
          <p className="text-muted">No reviews yet — yours could be the first.</p>
        )}
      </div>

      <section id="write" className="scroll-mt-24 border-t border-line bg-surface/60">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-4">
            <p className="eyebrow">Your turn</p>
            <h2 className="display mt-4 text-4xl leading-tight">Leave a review</h2>
            <p className="mt-4 leading-relaxed text-muted">Had your hair done recently? I&apos;d love to hear how it went. Reviews appear once approved.</p>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <ReviewForm services={serviceNames} prefill={prefill} />
          </div>
        </div>
      </section>
    </>
  );
}
