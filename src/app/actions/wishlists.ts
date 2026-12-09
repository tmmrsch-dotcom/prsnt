"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { randomSuffix, slugify } from "@/lib/slug";
import { fileFrom, uploadImage } from "@/lib/storage";
import { fieldErrors, wishlistSchema, type FormState } from "@/lib/validation";

async function requireUser() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  return userId;
}

async function ownedWishlist(id: string, userId: string) {
  const w = await (await getStore()).getWishlist(id);
  if (!w || w.ownerId !== userId) throw new Error("Wishlist not found");
  return w;
}

async function parseWishlistForm(formData: FormData, userId: string) {
  const values = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    occasionId: String(formData.get("occasionId") ?? "other"),
    eventDate: String(formData.get("eventDate") ?? ""),
    coverImageUrl: String(formData.get("coverImageUrl") ?? ""),
    visibility: String(formData.get("visibility") ?? "link"),
    surpriseMode: String(formData.get("surpriseMode") ?? "surprise"),
    shortfallRule: String(formData.get("shortfallRule") ?? "cheaper_wish"),
    leftoverRule: String(formData.get("leftoverRule") ?? "next_wish"),
    theme: String(formData.get("theme") ?? "classic"),
    delivery: String(formData.get("delivery") ?? "self"),
  };
  const parsed = wishlistSchema.safeParse({ ...values, giftWrap: formData.get("giftWrap") === "on" });
  if (!parsed.success) return { error: { fieldErrors: fieldErrors(parsed.error), values } as FormState };
  const data = parsed.data;
  if (data.occasionId === "always") data.eventDate = null;
  // Delivering on the day needs a day.
  if (!data.eventDate) data.delivery = "self";
  const cover = fileFrom(formData, "coverFile");
  if (cover) {
    const up = await uploadImage(cover, userId);
    if (!up.ok) return { error: { fieldErrors: { coverImageUrl: up.error }, values } as FormState };
    data.coverImageUrl = up.url;
  }
  return { data };
}

async function uniqueSlug(title: string) {
  const store = await getStore();
  const base = slugify(title) || "wishlist";
  for (let i = 0; i < 5; i++) {
    const slug = `${base}-${randomSuffix()}`;
    if (await store.isSlugAvailable(slug)) return slug;
  }
  return `${base}-${randomSuffix(10)}`;
}

export async function createWishlistAction(_: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();
  const res = await parseWishlistForm(formData, userId);
  if (res.error) return res.error;
  const wishlist = await (await getStore()).createWishlist(userId, await uniqueSlug(res.data.title), res.data);
  revalidatePath("/dashboard");
  redirect(`/dashboard/wishlists/${wishlist.id}?created=1`);
}

export async function updateWishlistAction(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();
  await ownedWishlist(id, userId);
  const res = await parseWishlistForm(formData, userId);
  if (res.error) return res.error;
  const w = await (await getStore()).updateWishlist(id, res.data);
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/w/${w.slug}`);
  return { ok: true };
}

export async function deleteWishlistAction(id: string) {
  const userId = await requireUser();
  await ownedWishlist(id, userId);
  await (await getStore()).deleteWishlist(id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard?deleted=1");
}
