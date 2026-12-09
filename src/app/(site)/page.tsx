import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Accent, plain } from "@/components/site/Accent";
import { FaqList } from "@/components/site/FaqList";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { ImageOrPlaceholder } from "@/components/site/ImageOrPlaceholder";
import { ReviewCard } from "@/components/site/ReviewCard";
import { Stars } from "@/components/site/Stars";
import { getPublicCatalog, getPublicReviews, getReviewStats } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings, type Settings } from "@/lib/settings";

export default async function HomePage() {
  const s = await getSettings();
  const [catalog, reviews, stats, gallery, faqs] = await Promise.all([
    getPublicCatalog(),
    getPublicReviews(3),
    getReviewStats(),
    prisma.galleryImage.findMany({ where: { isVisible: true }, orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }], take: 4 }),
    prisma.faq.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" }, take: 5 }),
  ]);

  const hidden = new Set(s.homeSectionHidden);
  const sections: Record<string, React.ReactNode> = {
    hero: <Hero key="hero" s={s} stats={stats} />,
    intro: s.aboutBody || s.aboutImage ? <Intro key="intro" s={s} /> : null,
    services: catalog.length ? <ServicesPreview key="services" s={s} catalog={catalog} /> : null,
    gallery: gallery.length ? <GalleryPreview key="gallery" s={s} items={gallery} /> : null,
    reviews: <ReviewsPreview key="reviews" s={s} reviews={reviews} stats={stats} />,
    faq: faqs.length ? <FaqPreview key="faq" s={s} faqs={faqs} /> : null,
    cta: <Cta key="cta" s={s} />,
  };

  return <>{s.homeSectionOrder.filter((k) => !hidden.has(k)).map((k) => sections[k] ?? null)}</>;
}

type Stats = { average: number | null; count: number };

function RatingLine({ stats, light = false }: { stats: Stats; light?: boolean }) {
  if (!stats.average || stats.count === 0) return null;
  return (
    <Link href="/reviews" className={`inline-flex items-center gap-3 text-sm ${light ? "text-white/85" : "text-muted"} hover:underline`}>
      <Stars rating={Math.round(stats.average)} />
      <span>
        {stats.average.toFixed(1)} from {stats.count} review{stats.count === 1 ? "" : "s"}
      </span>
    </Link>
  );
}

function Hero({ s, stats }: { s: Settings; stats: Stats }) {
  if (s.heroLayout === "full") {
    return (
      <section className="relative isolate flex min-h-[78vh] items-end overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <ImageOrPlaceholder src={s.heroImage} alt="" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10" />
        </div>
        <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-40 sm:px-8 lg:pb-24">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.2em] text-white/80">{s.heroEyebrow}</p>
          <h1 className="mt-6 max-w-4xl font-display text-5xl leading-[1.02] text-white sm:text-6xl lg:text-[5.5rem]">
            <Accent text={s.heroTitle} className="italic" />
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/85">{s.heroSubtitle}</p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link href="/book" className="btn bg-white text-[#141414] hover:bg-white/90">
              {s.heroCtaLabel} <ArrowRight size={16} />
            </Link>
            <Link href="/services" className="btn border border-white/40 text-white hover:border-white">
              View prices
            </Link>
          </div>
          <div className="mt-8">
            <RatingLine stats={stats} light />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pb-28 lg:pt-16">
      <div className="lg:col-span-6 lg:pr-6">
        <p className="eyebrow">{s.heroEyebrow}</p>
        <h1 className="display mt-6 text-[2.9rem] leading-[1.02] sm:text-6xl lg:text-[5rem]">
          <Accent text={s.heroTitle} />
        </h1>
        <p className="mt-7 max-w-md text-lg leading-relaxed text-muted">{s.heroSubtitle}</p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link href="/book" className="btn-primary">
            {s.heroCtaLabel} <ArrowRight size={16} />
          </Link>
          <Link href="/services" className="btn-outline">
            View prices
          </Link>
        </div>
        <div className="mt-8">
          <RatingLine stats={stats} />
        </div>
      </div>
      <div className="lg:col-span-6">
        <div className="relative aspect-[4/5] overflow-hidden lg:ml-6">
          <ImageOrPlaceholder src={s.heroImage} alt={`${s.businessName} — featured style`} />
        </div>
      </div>
    </section>
  );
}

function Intro({ s }: { s: Settings }) {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 md:grid-cols-12 lg:py-28">
        <div className="md:col-span-5">
          <div className="aspect-[4/5] overflow-hidden">
            <ImageOrPlaceholder src={s.aboutImage} alt={plain(s.aboutTitle)} />
          </div>
        </div>
        <div className="self-center md:col-span-6 md:col-start-7">
          <p className="eyebrow">About</p>
          <h2 className="display mt-5 text-4xl leading-tight sm:text-5xl">
            <Accent text={s.aboutTitle} />
          </h2>
          <div className="mt-7 space-y-4 whitespace-pre-line text-lg leading-relaxed text-muted">{s.aboutBody}</div>
          <Link href="/book" className="link-arrow mt-9">
            Book with me <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function SectionTitle({ eyebrow, title, link }: { eyebrow: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-12 flex flex-wrap items-end justify-between gap-6 lg:mb-16">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display mt-4 text-4xl leading-tight sm:text-5xl">
          <Accent text={title} />
        </h2>
      </div>
      {link && (
        <Link href={link.href} className="link-arrow">
          {link.label} <ArrowRight size={13} />
        </Link>
      )}
    </div>
  );
}

function ServicesPreview({ s, catalog }: { s: Settings; catalog: Awaited<ReturnType<typeof getPublicCatalog>> }) {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <SectionTitle eyebrow="Services" title={s.servicesTitle} link={{ href: "/services", label: "Full price list" }} />
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.map((c) => (
            <Link key={c.id} href={`/services#${c.slug}`} className="group block">
              <div className="aspect-[4/3] overflow-hidden">
                <ImageOrPlaceholder src={c.image} alt={c.name} className="transition-transform duration-700 group-hover:scale-[1.03]" />
              </div>
              <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-line pb-5">
                <h3 className="font-display text-2xl text-ink">{c.name}</h3>
                <span className="shrink-0 text-sm text-muted">from {formatPrice(c.minPricePence)}</span>
              </div>
              <p className="mt-3 text-sm text-muted">
                {c.services.length} service{c.services.length === 1 ? "" : "s"}
                {c.headline ? ` · ${c.headline}` : ""}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function GalleryPreview({ s, items }: { s: Settings; items: { id: string; url: string; width: number; height: number; caption: string; alt: string }[] }) {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <SectionTitle eyebrow="Portfolio" title={s.galleryTitle} link={{ href: "/gallery", label: "View the full gallery" }} />
        <GalleryGrid items={items} />
      </div>
    </section>
  );
}

function ReviewsPreview({ s, reviews, stats }: { s: Settings; reviews: Awaited<ReturnType<typeof getPublicReviews>>; stats: Stats }) {
  return (
    <section className="border-t border-line bg-surface/60">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <SectionTitle eyebrow="Reviews" title={s.reviewsTitle} link={{ href: "/reviews", label: reviews.length ? "All reviews" : "Leave a review" }} />
        {reviews.length ? (
          <>
            <div className="mb-10">
              <RatingLine stats={stats} />
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
          </>
        ) : (
          <div className="border border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl">Be the first to leave a review.</p>
            <Link href="/reviews#write" className="link-arrow mt-5">
              Write a review <ArrowRight size={13} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

function FaqPreview({ s, faqs }: { s: Settings; faqs: { id: string; question: string; answer: string }[] }) {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-4">
          <p className="eyebrow">FAQs</p>
          <h2 className="display mt-4 text-4xl leading-tight sm:text-5xl">
            <Accent text={s.faqTitle} />
          </h2>
          <div className="mt-8 flex flex-col items-start gap-4">
            <Link href="/faq" className="link-arrow">
              All questions <ArrowRight size={13} />
            </Link>
            <Link href="/policies" className="link-arrow">
              Booking policies <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <FaqList items={faqs} />
        </div>
      </div>
    </section>
  );
}

function Cta({ s }: { s: Settings }) {
  return (
    <section className="bg-deep text-deep-ink">
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-20 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:py-24">
        <div>
          <h2 className="font-display text-4xl leading-tight sm:text-6xl">
            <Accent text={s.ctaTitle} className="italic" />
          </h2>
          <p className="mt-5 max-w-lg text-lg text-deep-ink/75">{s.ctaBody}</p>
        </div>
        <Link href="/book" className="btn-accent shrink-0">
          {s.heroCtaLabel} <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
