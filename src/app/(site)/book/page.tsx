import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { Accent } from "@/components/site/Accent";
import { bookingHorizon } from "@/lib/availability";
import { getPublicCatalog } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { monthOf, todayKey } from "@/lib/time";

export const metadata: Metadata = { title: "Book an appointment" };

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const [s, catalog] = await Promise.all([getSettings(), getPublicCatalog()]);

  const categories = catalog
    .map((c) => ({
      id: c.id,
      name: c.name,
      headline: c.headline,
      services: c.services
        .filter((x) => x.isBookable)
        .map((x) => ({ id: x.id, name: x.name, description: x.description, pricePence: x.pricePence, priceIsFrom: x.priceIsFrom, durationMinutes: x.durationMinutes })),
    }))
    .filter((c) => c.services.length > 0);

  const { lastDate } = bookingHorizon(s);

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-10 sm:px-8 lg:pt-14">
      <header className="mb-10 max-w-2xl">
        <h1 className="display text-4xl leading-tight sm:text-5xl">
          <Accent text={s.bookingTitle} />
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">{s.bookingIntro}</p>
      </header>
      {categories.length === 0 ? (
        <p className="border border-line bg-surface p-8 text-muted">Online booking isn&apos;t open right now — please get in touch directly.</p>
      ) : (
        <BookingFlow
          categories={categories}
          initialServiceId={service}
          options={{
            requirePolicyAgree: s.requirePolicyAgree,
            successMessage: s.bookingSuccessMessage,
            locationArea: s.locationArea,
            firstMonth: monthOf(todayKey()),
            lastMonth: monthOf(lastDate),
            today: todayKey(),
          }}
        />
      )}
    </div>
  );
}
