import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/site/FaqList";
import { PageHeader } from "@/components/site/PageHeader";
import { whatsappLink } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "FAQs" };

export default async function FaqPage() {
  const [s, faqs] = await Promise.all([getSettings(), prisma.faq.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" } })]);
  const wa = s.whatsapp ? whatsappLink(s.whatsapp) : null;

  return (
    <>
      <PageHeader eyebrow="Help" title={s.faqTitle} />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-8">{faqs.length ? <FaqList items={faqs} /> : <p className="text-muted">No questions yet.</p>}</div>
        <aside className="lg:col-span-3 lg:col-start-10">
          <div className="border border-line bg-surface p-6">
            <p className="font-display text-xl">Still wondering?</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">Have a read of the booking policies, or get in touch — happy to help.</p>
            <div className="mt-5 flex flex-col gap-2">
              <Link href="/policies" className="btn-outline py-2.5">
                Booking policies
              </Link>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="btn-outline py-2.5">
                  WhatsApp me
                </a>
              )}
              {s.email && (
                <a href={`mailto:${s.email}`} className="btn-outline py-2.5">
                  Email me
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
