import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ImageOrPlaceholder } from "@/components/site/ImageOrPlaceholder";
import { PageHeader } from "@/components/site/PageHeader";
import { getPublicCatalog } from "@/lib/catalog";
import { formatDuration, formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Services & prices" };

export default async function ServicesPage() {
  const [s, catalog] = await Promise.all([getSettings(), getPublicCatalog()]);

  return (
    <>
      <PageHeader eyebrow="Price list" title={s.servicesTitle} subtitle={s.servicesSubtitle}>
        {catalog.length > 1 && (
          <nav aria-label="Categories" className="mt-10 flex flex-wrap gap-2">
            {catalog.map((c) => (
              <a key={c.id} href={`#${c.slug}`} className="border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-ink hover:text-ink">
                {c.name}
              </a>
            ))}
          </nav>
        )}
      </PageHeader>

      {catalog.length === 0 && <p className="mx-auto max-w-7xl px-5 py-24 text-muted sm:px-8">The price list is being updated — please check back soon.</p>}

      {catalog.map((c, i) => {
        const imageFirst = i % 2 === 1;
        return (
          <section key={c.id} id={c.slug} className="scroll-mt-20 border-b border-line lg:scroll-mt-24">
            <div className={`grid ${c.image ? "lg:grid-cols-2" : ""}`}>
              {c.image && (
                <div className={`relative min-h-[300px] sm:min-h-[420px] ${imageFirst ? "lg:order-first" : "lg:order-last"}`}>
                  <div className="absolute inset-0">
                    <ImageOrPlaceholder src={c.image} alt={c.name} />
                  </div>
                </div>
              )}
              <div className={`px-5 py-16 sm:px-8 lg:py-24 ${c.image ? "lg:px-16" : "mx-auto w-full max-w-4xl"}`}>
                <p className="eyebrow">{c.name}</p>
                {c.headline && <h2 className="display mt-4 max-w-md text-4xl leading-tight sm:text-[2.75rem]">{c.headline}</h2>}
                <p className="mt-4 text-[0.75rem] font-medium uppercase tracking-[0.14em] text-accent">
                  {c.services.length} service{c.services.length === 1 ? "" : "s"} · from {formatPrice(c.minPricePence)}
                </p>
                {c.description && <p className="mt-5 max-w-lg leading-relaxed text-muted">{c.description}</p>}
                <ul className="mt-10 border-t border-line">
                  {c.services.map((svc) => (
                    <li key={svc.id} className="flex flex-col gap-2 border-b border-line py-6 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div className="min-w-0">
                        <h3 className="font-display text-xl text-ink sm:text-[1.4rem]">{svc.name}</h3>
                        {svc.description && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{svc.description}</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-5 sm:pt-1">
                        <span className="text-sm text-ink">
                          <span className="font-medium">{formatPrice(svc.pricePence, svc.priceIsFrom)}</span>
                          <span className="text-muted"> · {formatDuration(svc.durationMinutes)}</span>
                        </span>
                        {svc.isBookable ? (
                          <Link href={`/book?service=${svc.id}`} className="link-arrow" aria-label={`Book ${svc.name}`}>
                            Book <ArrowRight size={13} />
                          </Link>
                        ) : (
                          <span className="text-[0.7rem] uppercase tracking-[0.16em] text-muted">Enquire</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        );
      })}

      <section className="mx-auto max-w-7xl px-5 py-16 text-center sm:px-8">
        <p className="text-muted">
          Prices are a guide; complex or extra-long styles are quoted on the day.{" "}
          <Link href="/policies" className="text-ink underline underline-offset-4">
            Read the booking policies
          </Link>
          .
        </p>
      </section>
    </>
  );
}
