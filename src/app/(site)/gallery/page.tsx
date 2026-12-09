import type { Metadata } from "next";
import Link from "next/link";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { PageHeader } from "@/components/site/PageHeader";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const [s, images] = await Promise.all([
    getSettings(),
    prisma.galleryImage.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
  ]);

  return (
    <>
      <PageHeader eyebrow="Portfolio" title={s.galleryTitle} subtitle={s.gallerySubtitle} />
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-28">
        {images.length ? <GalleryGrid items={images} /> : <p className="text-muted">New photos are on the way.</p>}
      </div>
      <div className="border-t border-line py-16 text-center">
        <p className="font-display text-3xl">Love a look?</p>
        <Link href="/book" className="btn-primary mt-6">
          Book an appointment
        </Link>
      </div>
    </>
  );
}
