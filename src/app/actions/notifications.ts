"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/auth";
import { getStore } from "@/lib/data";

export async function markNotificationsReadAction() {
  const userId = await getCurrentUserId();
  if (!userId) return;
  await (await getStore()).markNotificationsRead(userId);
  revalidatePath("/dashboard", "layout");
}
