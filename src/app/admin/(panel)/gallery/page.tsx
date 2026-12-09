import type { Metadata } from "next";
import Link from "next/link";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { PageTitle } from "@/components/admin/server-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryAdmin() {
  await requireAdmin();
  const images = await prisma.galleryImage.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, url: true, caption: true, isVisible: true, isFeatured: true },
  });
  const featured = images.filter((i) => i.isFeatured).length;

  return (
    <>
      <PageTitle
        title="Gallery"
        description={
          <>
            Your portfolio. New photos go to the front. Tap ★ to feature a photo on the home page ({featured} featured — the first 4 show). Change the gallery page heading in{" "}
            <Link href="/admin/site" className="text-accent hover:underline">
              Look &amp; content
            </Link>
            .
          </>
        }
        actions={
          <a href="/gallery" target="_blank" className="btn rounded-md border border-line bg-surface px-4 py-2.5 hover:border-ink">
            View gallery
          </a>
        }
      />
      <GalleryManager images={images} />
    </>
  );
}
