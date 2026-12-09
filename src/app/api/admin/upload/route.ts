import sharp from "sharp";
import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { storeFile } from "@/lib/storage";

const MAX_BYTES = 15 * 1024 * 1024;

/**
 * Accepts one image, auto-rotates it, strips metadata (including GPS
 * location), resizes to max 2000px and converts to WebP.
 */
export async function POST(req: Request) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That image is too large (max 15MB)." }, { status: 413 });

  try {
    const input = Buffer.from(await file.arrayBuffer());
    const { data, info } = await sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    const url = await storeFile(data, "webp", "image/webp");
    return NextResponse.json({ url, width: info.width, height: info.height });
  } catch (err) {
    console.error("[upload]", err);
    return NextResponse.json({ error: "Couldn't process that image. Please try a JPG or PNG." }, { status: 400 });
  }
}
