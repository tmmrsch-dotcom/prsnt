import { promises as fs } from "node:fs";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/storage";

// Serves demo-mode uploads from ./.data/uploads. In Supabase mode images come from Storage.
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif" };

export async function GET(_: Request, ctx: RouteContext<"/api/files/[name]">) {
  const { name } = await ctx.params;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp|gif|avif)$/.test(name)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": TYPES[name.split(".").pop()!], "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
