"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { uploadImage } from "./upload";

/** Upload / replace / remove one image. Submits its URL as a hidden input. */
export function ImageField({ name, defaultValue, aspect = "aspect-[4/3]", label = "Image" }: { name: string; defaultValue?: string | null; aspect?: string; label?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setUrl((await uploadImage(file)).url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className={`relative w-full max-w-xs overflow-hidden rounded-md border border-dashed border-line bg-bg ${aspect}`}>
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-muted hover:text-ink">
            <ImagePlus size={22} strokeWidth={1.5} />
            {busy ? "Uploading…" : "Add a photo"}
          </button>
        )}
        {busy && url && <div className="absolute inset-0 grid place-items-center bg-white/70 text-sm">Uploading…</div>}
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn rounded-md border border-line px-3 py-1.5 text-xs hover:border-ink">
          <ImagePlus size={14} /> {url ? "Replace" : "Upload"}
        </button>
        {url && (
          <button type="button" disabled={busy} onClick={() => setUrl("")} className="btn rounded-md border border-line px-3 py-1.5 text-xs text-red-700 hover:border-red-300">
            <Trash2 size={14} /> Remove
          </button>
        )}
      </div>
      <p className="mt-1.5 text-xs text-muted">Remember to press save after changing the photo.</p>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}
