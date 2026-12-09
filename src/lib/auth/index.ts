import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { redirect } from "next/navigation";
import { backendMode } from "../config";
import { supabaseUserClient } from "../supabase/server";
import { mutateDb, readDb } from "../data/demo-store";
import { hashPassword, verifyPassword } from "./password";
import { clearDemoSession, readDemoSession, setDemoSession } from "./session";
import { getStore } from "../data";
import type { Profile } from "../data/types";

/**
 * Authentication facade. Supabase Auth in production, signed-cookie
 * sessions over the demo JSON store otherwise. Pages and actions only use this.
 */

export type AuthResult = { ok: true; userId: string } | { ok: false; error: string };

export const getCurrentUserId = cache(async (): Promise<string | null> => {
  if (backendMode() === "supabase") {
    const sb = await supabaseUserClient();
    const { data } = await sb.auth.getUser();
    return data.user?.id ?? null;
  }
  const userId = await readDemoSession();
  if (!userId) return null;
  const db = await readDb();
  return db.profiles.some((p) => p.id === userId) ? userId : null;
});

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const id = await getCurrentUserId();
  if (!id) return null;
  return (await getStore()).getProfile(id);
});

/** For pages that need a signed-in, onboarded user. */
export async function requireProfile(opts: { allowNotOnboarded?: boolean } = {}): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (!opts.allowNotOnboarded && !profile.username) redirect("/onboarding");
  return profile;
}

export async function signUp(email: string, password: string, displayName: string): Promise<AuthResult> {
  if (backendMode() === "supabase") {
    const sb = await supabaseUserClient();
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: displayName } } });
    if (error || !data.user) return { ok: false, error: error?.message ?? "Could not create your account." };
    if (!data.session) return { ok: false, error: "Check your inbox to confirm your email, then log in." };
    return { ok: true, userId: data.user.id };
  }
  const normalized = email.toLowerCase();
  const result = await mutateDb((db): AuthResult => {
    if (db.accounts.some((a) => a.email === normalized)) {
      return { ok: false, error: "There's already an account with this email. Try logging in." };
    }
    const id = randomUUID();
    db.accounts.push({ userId: id, email: normalized, passwordHash: hashPassword(password) });
    db.profiles.push({
      id,
      username: null,
      displayName,
      avatarUrl: null,
      bio: null,
      payoutVerifiedAt: null,
      payoutAccountId: null,
      onboardedAt: null,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, userId: id };
  });
  if (result.ok) await setDemoSession(result.userId);
  return result;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (backendMode() === "supabase") {
    const sb = await supabaseUserClient();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error || !data.user) return { ok: false, error: "That email and password don't match." };
    return { ok: true, userId: data.user.id };
  }
  const db = await readDb();
  const account = db.accounts.find((a) => a.email === email.toLowerCase());
  if (!account || !verifyPassword(password, account.passwordHash)) {
    return { ok: false, error: "That email and password don't match." };
  }
  await setDemoSession(account.userId);
  return { ok: true, userId: account.userId };
}

export async function signOut() {
  if (backendMode() === "supabase") {
    const sb = await supabaseUserClient();
    await sb.auth.signOut();
    return;
  }
  await clearDemoSession();
}
