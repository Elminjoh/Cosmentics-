"use client";

export type UploadedImage = { url: string; width: number; height: number };

/** Shrink big phone photos before upload (keeps requests well under hosting limits). */
async function downscale(file: File, max = 2400, quality = 0.88): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 3_500_000) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", quality));
  } catch {
    return file; // e.g. a format this browser can't decode — let the server try
  }
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  const blob = await downscale(file);
  const fd = new FormData();
  fd.append("file", blob, file.name.replace(/\.\w+$/, "") + ".jpg");
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed — please try again.");
  return data as UploadedImage;
}
