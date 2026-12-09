import { BadgeCheck } from "lucide-react";
import { initials, shortName } from "@/lib/format";
import { Stars } from "./Stars";

export type PublicReview = {
  id: string;
  name: string;
  rating: number;
  body: string;
  serviceName: string;
  verified: boolean;
  createdAt: Date;
};

const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export function ReviewCard({ review }: { review: PublicReview }) {
  return (
    <figure className="flex h-full flex-col border border-line bg-surface p-7 sm:p-8">
      <Stars rating={review.rating} />
      <blockquote className="mt-5 flex-1 font-display text-lg leading-relaxed text-ink sm:text-xl">“{review.body}”</blockquote>
      <figcaption className="mt-7 flex items-center gap-3 border-t border-line pt-5">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/12 font-display text-sm text-accent">
          {initials(review.name)}
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-ink">{shortName(review.name)}</span>
          <span className="block text-xs text-muted">
            {[review.serviceName, monthYear.format(review.createdAt)].filter(Boolean).join(" · ")}
          </span>
        </span>
        {review.verified && (
          <span className="ml-auto inline-flex items-center gap-1 text-[0.65rem] uppercase tracking-[0.14em] text-accent" title="Left after a booked appointment">
            <BadgeCheck size={14} strokeWidth={1.75} /> Verified
          </span>
        )}
      </figcaption>
    </figure>
  );
}
