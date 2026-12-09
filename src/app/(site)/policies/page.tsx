import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Booking policies" };

export default async function PoliciesPage() {
  const [s, policies] = await Promise.all([getSettings(), prisma.policy.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" } })]);

  return (
    <>
      <PageHeader eyebrow="Before you book" title={s.policiesTitle} subtitle={s.policiesIntro} />
      <div className="mx-auto max-w-4xl px-5 py-16 sm:px-8 lg:py-24">
        <ol className="border-t border-line">
          {policies.map((p, i) => (
            <li key={p.id} className="grid gap-3 border-b border-line py-9 sm:grid-cols-[4rem_1fr]">
              <span className="font-display text-lg text-accent">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h2 className="font-display text-2xl text-ink">{p.title}</h2>
                <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{p.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-14 text-center">
          <Link href="/book" className="btn-primary">
            I&apos;m ready to book
          </Link>
        </div>
      </div>
    </>
  );
}
