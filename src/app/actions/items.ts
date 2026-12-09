"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { recognizeProduct, type RecognizedProduct } from "@/lib/products/recognizer";
import { fileFrom, uploadImage } from "@/lib/storage";
import { fieldErrors, itemSchema, type FormState } from "@/lib/validation";

async function requireUser() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  return userId;
}

async function parseItemForm(formData: FormData, userId: string) {
  const values = {
    url: String(formData.get("url") ?? ""),
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    priceCents: String(formData.get("price") ?? ""),
    merchantName: String(formData.get("merchantName") ?? ""),
    note: String(formData.get("note") ?? ""),
  };
  const parsed = itemSchema.safeParse(values);
  const asForm = { ...values, price: values.priceCents };
  if (!parsed.success) {
    const errs = fieldErrors(parsed.error);
    if (errs.priceCents) errs.price = errs.priceCents;
    return { error: { fieldErrors: errs, values: asForm } as FormState };
  }
  const file = fileFrom(formData, "imageFile");
  if (file) {
    const up = await uploadImage(file, userId);
    if (!up.ok) return { error: { fieldErrors: { imageUrl: up.error }, values: asForm } as FormState };
    parsed.data.imageUrl = up.url;
  }
  return { data: parsed.data };
}

async function ownedItem(itemId: string, userId: string) {
  const store = await getStore();
  const item = await store.getItem(itemId);
  if (!item) throw new Error("Item not found");
  const w = await store.getWishlist(item.wishlistId);
  if (!w || w.ownerId !== userId) throw new Error("Item not found");
  return { item, wishlist: w };
}

export async function addItemAction(wishlistId: string, _: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();
  const store = await getStore();
  const w = await store.getWishlist(wishlistId);
  if (!w || w.ownerId !== userId) return { error: "This wishlist doesn't exist anymore." };
  const res = await parseItemForm(formData, userId);
  if (res.error) return res.error;
  await store.addItem(wishlistId, userId, res.data);
  revalidatePath(`/dashboard/wishlists/${wishlistId}`);
  revalidatePath(`/w/${w.slug}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateItemAction(itemId: string, _: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();
  const { wishlist } = await ownedItem(itemId, userId);
  const res = await parseItemForm(formData, userId);
  if (res.error) return res.error;
  await (await getStore()).updateItem(itemId, res.data);
  revalidatePath(`/dashboard/wishlists/${wishlist.id}`);
  revalidatePath(`/w/${wishlist.slug}`);
  return { ok: true };
}

export async function deleteItemAction(itemId: string): Promise<{ ok: boolean; error?: string }> {
  const userId = await requireUser();
  const { item, wishlist } = await ownedItem(itemId, userId);
  if (item.fundedCents > 0) {
    return { ok: false, error: "This wish can't be removed anymore: friends are already chipping in for it. You can still edit it." };
  }
  await (await getStore()).deleteItem(itemId);
  revalidatePath(`/dashboard/wishlists/${wishlist.id}`);
  revalidatePath(`/w/${wishlist.slug}`);
  return { ok: true };
}

/** Smart Wishlist hook: today recognises the webshop only (see lib/products/recognizer.ts). */
export async function recognizeUrlAction(url: string): Promise<RecognizedProduct | null> {
  await requireUser();
  const normalized = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
  return recognizeProduct(normalized);
}
