"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { fileFrom, uploadImage } from "@/lib/storage";
import { fieldErrors, profileSchema, usernameSchema, type FormState } from "@/lib/validation";

async function saveProfile(formData: FormData): Promise<FormState & { userId?: string }> {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  const values = {
    displayName: String(formData.get("displayName") ?? ""),
    username: String(formData.get("username") ?? ""),
    bio: String(formData.get("bio") ?? ""),
  };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const store = await getStore();
  if (!(await store.isUsernameAvailable(parsed.data.username, userId))) {
    return { fieldErrors: { username: "That username is taken. Try another one." }, values };
  }

  let avatarUrl: string | undefined;
  const avatar = fileFrom(formData, "avatar");
  if (avatar) {
    const up = await uploadImage(avatar, userId);
    if (!up.ok) return { fieldErrors: { avatar: up.error }, values };
    avatarUrl = up.url;
  }
  if (formData.get("removeAvatar") === "1") avatarUrl = undefined;

  await store.updateProfile(userId, {
    displayName: parsed.data.displayName,
    username: parsed.data.username,
    bio: parsed.data.bio,
    ...(avatarUrl !== undefined ? { avatarUrl } : formData.get("removeAvatar") === "1" ? { avatarUrl: null } : {}),
    onboarded: true,
  });
  return { ok: true, userId };
}

export async function onboardingProfileAction(_: FormState, formData: FormData): Promise<FormState> {
  const res = await saveProfile(formData);
  if (!res.ok) return res;
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateProfileAction(_: FormState, formData: FormData): Promise<FormState> {
  const res = await saveProfile(formData);
  if (!res.ok) return res;
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function checkUsernameAction(raw: string): Promise<{ ok: boolean; message: string }> {
  const userId = await getCurrentUserId();
  const parsed = usernameSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const free = await (await getStore()).isUsernameAvailable(parsed.data, userId ?? undefined);
  return free ? { ok: true, message: `prsnt.app/u/${parsed.data} is yours` } : { ok: false, message: "That username is taken." };
}
