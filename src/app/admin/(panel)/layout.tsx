import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [s, bookings, reviews] = await Promise.all([
    getSettings(),
    prisma.booking.count({ where: { status: "PENDING" } }),
    prisma.review.count({ where: { status: "PENDING" } }),
  ]);
  return (
    <div className="admin-theme min-h-screen bg-bg font-sans text-ink">
      <AdminNav businessName={s.businessName} counts={{ bookings, reviews }} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
