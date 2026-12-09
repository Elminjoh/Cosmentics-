"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type GalleryItem = { id: string; url: string; width: number; height: number; caption: string; alt: string };

// Asymmetric, editorial rhythm: pairs of images with alternating widths, the
// second image dropped lower — like pages of a lookbook.
const SPANS: [string, string][] = [
  ["md:col-span-5", "md:col-span-7"],
  ["md:col-span-4", "md:col-span-8"],
  ["md:col-span-7", "md:col-span-5"],
  ["md:col-span-6", "md:col-span-6"],
];

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const pairs: GalleryItem[][] = [];
  for (let i = 0; i < items.length; i += 2) pairs.push(items.slice(i, i + 2));

  return (
    <>
      <div className="space-y-16 md:space-y-24">
        {pairs.map((pair, row) => {
          const spans = SPANS[row % SPANS.length];
          return (
            <div key={row} className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-12">
              {pair.map((item, j) => {
                const index = row * 2 + j;
                return (
                  <figure key={item.id} className={`${pair.length === 1 ? "md:col-span-7" : spans[j]} ${j === 1 ? "md:mt-28" : ""}`}>
                    <button
                      type="button"
                      onClick={() => setOpen(index)}
                      className="group block w-full cursor-zoom-in overflow-hidden bg-line/40"
                      aria-label={`View ${item.alt || item.caption || "photo"} larger`}
                    >
                      <img
                        src={item.url}
                        alt={item.alt || item.caption}
                        width={item.width}
                        height={item.height}
                        loading={index < 2 ? "eager" : "lazy"}
                        decoding="async"
                        className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                      />
                    </button>
                    {item.caption && <figcaption className="caption-rule mt-6">{item.caption}</figcaption>}
                  </figure>
                );
              })}
            </div>
          );
        })}
      </div>
      {open !== null && <Lightbox items={items} index={open} onChange={setOpen} />}
    </>
  );
}

function Lightbox({ items, index, onChange }: { items: GalleryItem[]; index: number; onChange: (i: number | null) => void }) {
  const item = items[index];
  const go = useCallback((delta: number) => onChange((index + delta + items.length) % items.length), [index, items.length, onChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChange(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [go, onChange]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 flex flex-col bg-[#0d0c0b]/95 text-white" onClick={() => onChange(null)}>
      <div className="flex items-center justify-between px-5 py-4 text-sm text-white/60">
        <span>
          {index + 1} / {items.length}
        </span>
        <button type="button" onClick={() => onChange(null)} className="grid h-10 w-10 place-items-center text-white/80 hover:text-white" aria-label="Close">
          <X size={24} strokeWidth={1.5} />
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-4 pb-6 sm:px-16" onClick={(e) => e.stopPropagation()}>
        <img src={item.url} alt={item.alt || item.caption} className="max-h-[78vh] w-auto max-w-full object-contain" />
        {items.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center text-white/70 hover:text-white sm:left-4" aria-label="Previous photo">
              <ChevronLeft size={30} strokeWidth={1.25} />
            </button>
            <button type="button" onClick={() => go(1)} className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center text-white/70 hover:text-white sm:right-4" aria-label="Next photo">
              <ChevronRight size={30} strokeWidth={1.25} />
            </button>
          </>
        )}
      </div>
      {item.caption && <p className="pb-8 text-center text-sm text-white/70">{item.caption}</p>}
    </div>
  );
}
