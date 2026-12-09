import type { Metadata } from "next";
import Link from "next/link";
import type { ReviewStatus } from "@prisma/client";
import { BadgeCheck, Star } from "lucide-react";
import { Card, EmptyState, PageTitle } from "@/components/admin/server-ui";
import { ActionForm, Field, SubmitButton } from "@/components/admin/ui";
import { Stars } from "@/components/site/Stars";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addReview, deleteReview, setReviewStatus, toggleReviewFeatured } from "./actions";

export const metadata: Metadata = { title: "Reviews" };

const TABS: { key: ReviewStatus; label: string }[] = [
  { key: "PENDING", label: "To approve" },
  { key: "APPROVED", label: "On website" },
  { key: "HIDDEN", label: "Hidden" },
];

const dateFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const { tab } = await searchParams;
  const counts = Object.fromEntries((await prisma.review.groupBy({ by: ["status"], _count: true })).map((g) => [g.status, g._count])) as Partial<Record<ReviewStatus, number>>;
  const active: ReviewStatus = TABS.some((t) => t.key === tab) ? (tab as ReviewStatus) : counts.PENDING ? "PENDING" : "APPROVED";
  const reviews = await prisma.review.findMany({ where: { status: active }, orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }] });

  return (
    <>
      <PageTitle title="Reviews" description="New reviews wait here until you approve them, so nothing appears on your site without your OK. Featured reviews show first on the home page." />

      <nav className="mb-5 flex gap-1">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/reviews?tab=${t.key}`} className={`rounded-full px-3.5 py-1.5 text-sm ${active === t.key ? "bg-ink text-bg" : "text-muted hover:bg-line/60 hover:text-ink"}`}>
            {t.label} <span className="opacity-60">{counts[t.key] ?? 0}</span>
          </Link>
        ))}
      </nav>

      <div className="space-y-3">
        {reviews.length === 0 && <EmptyState>{active === "PENDING" ? "No reviews waiting for approval." : "Nothing here."}</EmptyState>}
        {reviews.map((r) => (
          <div key={r.id} className="rounded-md border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Stars rating={r.rating} />
              <span className="font-medium">{r.name}</span>
              {r.serviceName && <span className="text-sm text-muted">· {r.serviceName}</span>}
              {r.bookingId && (
                <span className="inline-flex items-center gap-1 text-xs text-accent">
                  <BadgeCheck size={13} /> Verified booking
                </span>
              )}
              {r.isFeatured && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent">Featured</span>}
              <span className="ml-auto text-xs text-muted">{dateFmt.format(r.createdAt)}</span>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink">{r.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {r.status !== "APPROVED" && (
                <form action={setReviewStatus.bind(null, r.id, "APPROVED")}>
                  <SubmitButton className="btn rounded-md bg-emerald-700 px-3.5 py-2 text-white hover:bg-emerald-800" pendingLabel="…">
                    Approve
                  </SubmitButton>
                </form>
              )}
              {r.status !== "HIDDEN" && (
                <form action={setReviewStatus.bind(null, r.id, "HIDDEN")}>
                  <SubmitButton className="btn rounded-md border border-line px-3.5 py-2 hover:border-ink" pendingLabel="…">
                    Hide
                  </SubmitButton>
                </form>
              )}
              {r.status === "APPROVED" && (
                <form action={toggleReviewFeatured.bind(null, r.id, !r.isFeatured)}>
                  <SubmitButton className="btn rounded-md border border-line px-3.5 py-2 hover:border-ink" pendingLabel="…">
                    <Star size={14} fill={r.isFeatured ? "currentColor" : "none"} /> {r.isFeatured ? "Unfeature" : "Feature"}
                  </SubmitButton>
                </form>
              )}
              <form action={deleteReview.bind(null, r.id)} className="ml-auto">
                <SubmitButton className="btn px-3 py-2 text-xs text-muted hover:text-red-700" confirmMessage="Delete this review permanently?" pendingLabel="…">
                  Delete
                </SubmitButton>
              </form>
            </div>
          </div>
        ))}
      </div>

      <Card className="mt-8" title="Add a review yourself" description="Got lovely feedback by text or Instagram? Add it here (with their permission) and it goes straight onto the website.">
        <ActionForm action={addReview} submitLabel="Add review" resetOnSuccess>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Client's name">
              <input name="name" required className="field rounded-md" />
            </Field>
            <Field label="Rating">
              <select name="rating" defaultValue="5" className="field rounded-md">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {"★".repeat(n)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Service (optional)">
              <input name="serviceName" className="field rounded-md" />
            </Field>
          </div>
          <Field label="Review">
            <textarea name="body" required rows={3} className="field rounded-md" />
          </Field>
        </ActionForm>
      </Card>
    </>
  );
}
