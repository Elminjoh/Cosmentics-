import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/server-ui";
import { TextItemsAdmin } from "@/components/admin/TextItemsAdmin";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "FAQs" };

export default async function FaqsAdmin() {
  await requireAdmin();
  const faqs = await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageTitle title="FAQs" description="Answer the questions clients always ask. The first five also appear on the home page." />
      <TextItemsAdmin
        kind="faq"
        items={faqs.map((f) => ({ id: f.id, title: f.question, body: f.answer, isVisible: f.isVisible }))}
        titleLabel="Question"
        bodyLabel="Answer"
        addLabel="Add a question"
      />
    </>
  );
}
