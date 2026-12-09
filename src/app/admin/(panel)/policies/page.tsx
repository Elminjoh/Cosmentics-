import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/server-ui";
import { TextItemsAdmin } from "@/components/admin/TextItemsAdmin";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Policies" };

export default async function PoliciesAdmin() {
  await requireAdmin();
  const policies = await prisma.policy.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageTitle title="Booking policies" description="Deposits, lateness, cancellations, hair prep… Clients tick to say they've read these when booking." />
      <TextItemsAdmin
        kind="policy"
        items={policies.map((p) => ({ id: p.id, title: p.title, body: p.body, isVisible: p.isVisible }))}
        titleLabel="Title"
        bodyLabel="Policy"
        addLabel="Add a policy"
      />
    </>
  );
}
