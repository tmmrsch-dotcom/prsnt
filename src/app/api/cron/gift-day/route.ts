import { env } from "@/lib/config";
import { getStore } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { runGiftDay } from "@/lib/giftday";

/**
 * Daily job: settle every wishlist whose gift day has come, so the recipient's
 * rules run without anyone lifting a finger. Scheduled in vercel.json.
 * Protected with CRON_SECRET (Vercel Cron sends it as a Bearer token).
 */
export async function GET(req: Request) {
  if (!env.cronSecret) return new Response("CRON_SECRET is not configured", { status: 501 });
  if (req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) return new Response("Unauthorized", { status: 401 });
  const due = await (await getStore()).listWishlistsDueForGiftDay(todayISO());
  const results: { id: string; ok: boolean; error?: string }[] = [];
  for (const w of due) {
    try {
      await runGiftDay(w.id);
      results.push({ id: w.id, ok: true });
    } catch (err) {
      console.error("[gift-day] failed", w.id, err);
      results.push({ id: w.id, ok: false, error: (err as Error).message });
    }
  }
  return Response.json({ settled: results.filter((r) => r.ok).length, results });
}
