"use server";

import { redirect } from "next/navigation";
import { signIn, signOut, signUp } from "@/lib/auth";
import { fieldErrors, logInSchema, signUpSchema, type FormState } from "@/lib/validation";

function safeNext(next: FormDataEntryValue | null) {
  const v = typeof next === "string" ? next : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : null;
}

export async function signUpAction(_: FormState, formData: FormData): Promise<FormState> {
  const values = { displayName: String(formData.get("displayName") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = signUpSchema.safeParse({ ...values, password: formData.get("password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const res = await signUp(parsed.data.email, parsed.data.password, parsed.data.displayName);
  if (!res.ok) return { error: res.error, values };
  redirect(`/onboarding${safeNext(formData.get("next")) ? `?next=${encodeURIComponent(safeNext(formData.get("next"))!)}` : ""}`);
}

export async function logInAction(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = logInSchema.safeParse({ ...values, password: formData.get("password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const res = await signIn(parsed.data.email, parsed.data.password);
  if (!res.ok) return { error: res.error, values };
  redirect(safeNext(formData.get("next")) ?? "/dashboard");
}

export async function logOutAction() {
  await signOut();
  redirect("/");
}
