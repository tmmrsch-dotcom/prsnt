import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { backendMode } from "./config";
import { DATA_DIR } from "./data/demo-store";
import { supabaseAdminClient } from "./supabase/server";

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/** Store an image. Supabase Storage in production, ./.data/uploads in demo mode. */
export async function uploadImage(file: File, ownerId: string): Promise<UploadResult> {
  const ext = ALLOWED[file.type];
  if (!ext) return { ok: false, error: "Please use a JPG, PNG, WebP or GIF image." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "Images can be up to 5 MB." };
  const name = `${randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (backendMode() === "supabase") {
    const key = `${ownerId}/${name}`;
    const { error } = await supabaseAdminClient().storage.from("media").upload(key, bytes, { contentType: file.type });
    if (error) return { ok: false, error: "Upload failed. Please try again." };
    return { ok: true, url: supabaseAdminClient().storage.from("media").getPublicUrl(key).data.publicUrl };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), bytes);
  return { ok: true, url: `/api/files/${name}` };
}

/** Optional file field helper: returns undefined when no file was chosen. */
export function fileFrom(formData: FormData, key: string): File | undefined {
  const v = formData.get(key);
  return v instanceof File && v.size > 0 ? v : undefined;
}
