"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { paymentMode } from "@/lib/config";
import { todayISO } from "@/lib/dates";
import { runGiftDay } from "@/lib/giftday";
import { canSettle } from "@/lib/settlement";
import { thankYouSchema } from "@/lib/validation";

async function owned(id: string) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  const w = await (await getStore()).getWishlist(id);
  if (!w || w.ownerId !== userId) throw new Error("Wishlist not found");
  return { w, userId };
}

function refresh(slug: string, id: string) {
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/dashboard/wishlists/${id}`);
  revalidatePath(`/w/${slug}`);
}

/** Run gift day now. In demo mode any time; for real only once the date has come. */
export async function settleNowAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const { w } = await owned(id);
  if (!canSettle(w, todayISO(), paymentMode() === "demo")) {
    return { ok: false, error: w.settledAt ? "Gift day already happened for this list." : "Gift day hasn’t arrived yet. It runs by itself on the day." };
  }
  await runGiftDay(id);
  refresh(w.slug, id);
  return { ok: true };
}

export async function reopenAction(id: string): Promise<{ ok: boolean }> {
  const { w } = await owned(id);
  await (await getStore()).reopenWishlist(id);
  refresh(w.slug, id);
  return { ok: true };
}

export async function thankYouAction(id: string, message: string): Promise<{ ok: boolean; error?: string }> {
  const { w } = await owned(id);
  if (!w.settledAt) return { ok: false, error: "You can say thank you once gift day has happened." };
  const parsed = thankYouSchema.safeParse(message);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  await (await getStore()).setThankYou(id, parsed.data);
  refresh(w.slug, id);
  return { ok: true };
}

/**
 * DEMO ONLY: pretend the recipient finished the payout check.
 * With Mollie this becomes a Client Link to Mollie's own onboarding.
 */
export async function verifyPayoutDemoAction(): Promise<{ ok: boolean; error?: string }> {
  if (paymentMode() !== "demo") return { ok: false, error: "Use the real verification link." };
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  await (await getStore()).updateProfile(userId, { payoutVerified: true });
  revalidatePath("/settings");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
