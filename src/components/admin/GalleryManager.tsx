"use client";

import { useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ImagePlus, Star, Trash2 } from "lucide-react";
import { addGalleryImage, deleteGalleryImage, moveGalleryImage, updateGalleryImage } from "@/app/admin/(panel)/gallery/actions";
import { uploadImage } from "./upload";

type Img = { id: string; url: string; caption: string; isVisible: boolean; isFeatured: boolean };

export function GalleryManager({ images }: { images: Img[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [, startTransition] = useTransition();

  async function upload(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || f.name.match(/\.(heic|heif)$/i));
    if (!list.length) return;
    setErrors([]);
    setProgress({ done: 0, total: list.length });
    const failed: string[] = [];
    for (let i = 0; i < list.length; i++) {
      try {
        const img = await uploadImage(list[i]);
        await addGalleryImage(img);
      } catch (e) {
        failed.push(`${list[i].name}: ${e instanceof Error ? e.message : "failed"}`);
      }
      setProgress({ done: i + 1, total: list.length });
    }
    setErrors(failed);
    setProgress(null);
    if (input.current) input.current.value = "";
  }

  const act = (fn: () => Promise<void>) => startTransition(fn);

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging ? "border-accent bg-accent/5" : "border-line bg-surface"
        }`}
      >
        <ImagePlus size={28} strokeWidth={1.5} className="text-accent" />
        {progress ? (
          <>
            <p className="text-sm font-medium">
              Uploading {Math.min(progress.done + 1, progress.total)} of {progress.total}…
            </p>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-accent transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted">Drag photos here, or</p>
            <button type="button" onClick={() => input.current?.click()} className="btn-primary rounded-md px-5 py-2.5">
              Choose photos
            </button>
            <p className="text-xs text-muted">Pick as many as you like. Location data is removed automatically.</p>
          </>
        )}
        <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>
      {errors.length > 0 && (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}

      {images.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.id} className={`overflow-hidden rounded-md border bg-surface ${img.isVisible ? "border-line" : "border-dashed border-line opacity-60"}`}>
              <div className="relative aspect-[4/5] bg-bg">
                <img src={img.url} alt={img.caption} className="h-full w-full object-cover" loading="lazy" />
                {img.isFeatured && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[0.65rem] text-white">
                    <Star size={10} fill="currentColor" /> Home page
                  </span>
                )}
              </div>
              <div className="space-y-2 p-2.5">
                <input
                  key={img.caption}
                  defaultValue={img.caption}
                  placeholder="Add a caption…"
                  aria-label="Caption"
                  maxLength={120}
                  onBlur={(e) => e.target.value.trim() !== img.caption && act(() => updateGalleryImage(img.id, { caption: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                  className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-sm hover:border-line focus:border-accent focus:outline-none"
                />
                <div className="flex items-center justify-between">
                  <div className="flex">
                    <IconBtn label="Move earlier" disabled={i === 0} onClick={() => act(() => moveGalleryImage(img.id, "up"))}>
                      <ArrowLeft size={15} />
                    </IconBtn>
                    <IconBtn label="Move later" disabled={i === images.length - 1} onClick={() => act(() => moveGalleryImage(img.id, "down"))}>
                      <ArrowRight size={15} />
                    </IconBtn>
                  </div>
                  <div className="flex">
                    <IconBtn label={img.isFeatured ? "Remove from home page" : "Show on home page"} active={img.isFeatured} onClick={() => act(() => updateGalleryImage(img.id, { isFeatured: !img.isFeatured }))}>
                      <Star size={15} fill={img.isFeatured ? "currentColor" : "none"} />
                    </IconBtn>
                    <IconBtn label={img.isVisible ? "Hide from website" : "Show on website"} onClick={() => act(() => updateGalleryImage(img.id, { isVisible: !img.isVisible }))}>
                      {img.isVisible ? <Eye size={15} /> : <EyeOff size={15} />}
                    </IconBtn>
                    <IconBtn
                      label="Delete"
                      danger
                      onClick={() => {
                        if (confirm("Delete this photo?")) act(() => deleteGalleryImage(img.id));
                      }}
                    >
                      <Trash2 size={15} />
                    </IconBtn>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function IconBtn({ children, label, onClick, disabled, active, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; active?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded transition-colors disabled:opacity-20 ${active ? "text-accent" : "text-muted"} ${
        danger ? "hover:bg-red-50 hover:text-red-700" : "hover:bg-line/60 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
