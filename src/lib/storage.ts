import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Image storage. In production, images go to a public Supabase Storage bucket.
// Without Supabase credentials (local development), they're written to
// ./uploads and served by the /media route.

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "media";

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "uploads");

export function usingSupabaseStorage() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function headers(extra: Record<string, string> = {}) {
  return { Authorization: `Bearer ${SUPABASE_KEY}`, apikey: SUPABASE_KEY!, ...extra };
}

async function ensureBucket() {
  await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }),
  });
}

async function uploadToSupabase(name: string, body: Buffer, contentType: string) {
  const put = () =>
    fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${name}`, {
      method: "POST",
      headers: headers({ "Content-Type": contentType, "x-upsert": "true", "cache-control": "31536000" }),
      body: new Uint8Array(body),
    });
  let res = await put();
  if (!res.ok && (res.status === 404 || res.status === 400)) {
    // First upload ever: create the public bucket, then retry once.
    await ensureBucket();
    res = await put();
  }
  if (!res.ok) throw new Error(`Image upload failed (${res.status}): ${await res.text()}`);
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${name}`;
}

export async function storeFile(body: Buffer, ext: string, contentType: string) {
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  if (usingSupabaseStorage()) return uploadToSupabase(name, body, contentType);
  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_UPLOAD_DIR, name), body);
  return `/media/${name}`;
}

/** Best effort — a missing file is not an error. */
export async function deleteStoredFile(url: string | null | undefined) {
  if (!url) return;
  try {
    if (url.startsWith("/media/")) {
      const name = path.basename(url);
      await unlink(path.join(LOCAL_UPLOAD_DIR, name));
    } else if (SUPABASE_URL && url.startsWith(`${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`)) {
      const name = url.slice(`${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`.length);
      await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}`, {
        method: "DELETE",
        headers: headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({ prefixes: [name] }),
      });
    }
  } catch (err) {
    console.warn("[storage] delete failed", url, err);
  }
}
