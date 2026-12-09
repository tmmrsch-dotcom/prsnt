import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = { title: "Welcome" };

async function suggestUsername(displayName: string) {
  const store = await getStore();
  const base = displayName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "").slice(0, 18) || "wisher";
  const candidates = [base.length >= 3 ? base : `${base}prsnt`, ...Array.from({ length: 4 }, (_, i) => `${base}${i + 2}`)];
  for (const c of candidates) if (await store.isUsernameAvailable(c)) return c;
  return `${base}${Math.floor(Math.random() * 9000 + 1000)}`;
}

export default async function OnboardingPage() {
  const profile = await requireProfile({ allowNotOnboarded: true });
  const store = await getStore();
  if (profile.username && (await store.listWishlistSummaries(profile.id)).length > 0) redirect("/dashboard");
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-xl items-center px-5">
        <Link href="/" aria-label="PRSNT home"><Logo className="h-6" /></Link>
      </header>
      <main className="mx-auto max-w-xl px-5 pt-6 pb-20">
        <OnboardingFlow profile={profile} suggestedUsername={await suggestUsername(profile.displayName)} startAt={profile.username ? 2 : 1} />
      </main>
    </div>
  );
}
