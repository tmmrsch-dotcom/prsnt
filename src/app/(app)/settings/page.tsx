import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { backendMode, paymentMode } from "@/lib/config";
import { logOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

export default async function SettingsPage() {
  const profile = await requireProfile();
  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-black tracking-tight">Profile</h1>
        <Link href={`/u/${profile.username}`} className="inline-flex items-center gap-1 text-sm font-semibold underline">
          View public profile <ExternalLink className="size-3.5" />
        </Link>
      </div>
      <div className="mt-8 rounded-card bg-white p-6 shadow-soft sm:p-8">
        <ProfileForm profile={profile} />
      </div>

      <div className="mt-8 rounded-card bg-white p-6 text-sm shadow-soft sm:p-8">
        <h2 className="font-display text-lg font-bold">Receiving money</h2>
        {profile.payoutVerifiedAt ? (
          <p className="mt-3 flex items-center gap-2 font-semibold text-cobalt"><BadgeCheck className="size-5" /> Verified. Money is paid out to you on gift day.</p>
        ) : (
          <p className="mt-3 text-mute">Nothing to do yet. Once someone chips in, we’ll ask you once to confirm your name and bank account through our payment partner Mollie. Until gift day the money is held safely there, never by PRSNT.</p>
        )}
      </div>

      <div className="mt-8 rounded-card bg-white p-6 text-sm shadow-soft sm:p-8">
        <h2 className="font-display text-lg font-bold">About this environment</h2>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-mute">Data</dt>
          <dd className="font-semibold">{backendMode() === "supabase" ? "Supabase" : "Demo (local)"}</dd>
          <dt className="text-mute">Payments</dt>
          <dd className="font-semibold">{paymentMode() === "mollie" ? "Mollie Connect" : paymentMode() === "stripe" ? "Stripe" : "Demo, no real money"}</dd>
        </dl>
      </div>

      <form action={logOutAction} className="mt-8">
        <Button variant="outline" className="w-full">Log out</Button>
      </form>
    </div>
  );
}
