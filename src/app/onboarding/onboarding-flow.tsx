"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useActionState, useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { onboardingProfileAction } from "@/app/actions/profile";
import { createWishlistAction } from "@/app/actions/wishlists";
import { AvatarUpload } from "@/components/avatar-upload";
import { UsernameField } from "@/components/username-field";
import { OccasionPicker } from "@/components/wishlists/occasion-picker";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import type { Profile } from "@/lib/data/types";
import { OCCASIONS } from "@/lib/occasions";
import type { FormState } from "@/lib/validation";

function suggestTitle(name: string, occasion: string) {
  const first = name.split(/\s+/)[0] || "My";
  const possessive = first === "My" ? "My" : `${first}’s`;
  const map: Record<string, string> = {
    birthday: `${possessive} Birthday Wishlist`,
    wedding: "Our Wedding",
    housewarming: "New Home",
    baby: "Baby on the Way",
    christmas: `${possessive} Christmas List`,
    anniversary: "Our Anniversary",
    graduation: `${possessive} Graduation`,
    goal: `${possessive} Big Goal`,
    always: "Just Because",
    other: `${possessive} Wishlist`,
  };
  return map[occasion] ?? `${possessive} Wishlist`;
}

export function OnboardingFlow({ profile, suggestedUsername, startAt }: { profile: Profile; suggestedUsername: string; startAt: 1 | 2 }) {
  const [step, setStep] = useState<1 | 2>(startAt);
  const [profileState, profileAction, savingProfile] = useActionState<FormState, FormData>(onboardingProfileAction, {});
  const [listState, listAction, creating] = useActionState<FormState, FormData>(createWishlistAction, {});
  const [name, setName] = useState(profile.displayName);
  const [occasion, setOccasion] = useState("birthday");
  const [title, setTitle] = useState(suggestTitle(profile.displayName, "birthday"));
  const [titleTouched, setTitleTouched] = useState(false);

  useEffect(() => {
    if (profileState.ok) setStep(2);
  }, [profileState]);

  useEffect(() => {
    if (!titleTouched) setTitle(suggestTitle(name, occasion));
  }, [name, occasion, titleTouched]);

  const pe = profileState.fieldErrors ?? {};
  const le = listState.fieldErrors ?? {};

  return (
    <div>
      <div className="mb-8 flex items-center gap-2" aria-label={`Step ${step} of 2`}>
        {[1, 2].map((s) => (
          <span key={s} className={`h-1.5 flex-1 rounded-chip transition-colors duration-500 ${s <= step ? "bg-tomato" : "bg-ink/10"}`} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.form key="profile" action={profileAction} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6" noValidate>
            <div>
              <h1 className="font-display text-4xl font-black tracking-tight">Hi {name.split(" ")[0] || "there"}! 👋</h1>
              <p className="mt-3 text-mute">Let’s make your profile. This is what friends see on your wishlists.</p>
            </div>
            <FormError>{profileState.error}</FormError>
            <AvatarUpload name={name} current={profile.avatarUrl} error={pe.avatar} />
            <Field label="Your name" htmlFor="displayName" error={pe.displayName}>
              <Input id="displayName" name="displayName" value={name} onChange={(e) => setName(e.target.value)} required invalid={!!pe.displayName} />
            </Field>
            <UsernameField defaultValue={profile.username ?? suggestedUsername} error={pe.username} />
            <Button type="submit" size="lg" className="w-full" loading={savingProfile}>
              Continue <ArrowRight className="size-5" />
            </Button>
          </motion.form>
        ) : (
          <motion.form key="list" action={listAction} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6" noValidate>
            <div>
              <h1 className="font-display text-4xl font-black tracking-tight">What are we celebrating?</h1>
              <p className="mt-3 text-mute">Pick an occasion for your first wishlist. You can make as many as you like.</p>
            </div>
            <FormError>{listState.error}</FormError>
            <OccasionPicker value={occasion} onChange={setOccasion} />
            <Field label="Wishlist name" htmlFor="title" error={le.title}>
              <Input id="title" name="title" value={title} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }} required invalid={!!le.title} />
            </Field>
            {occasion !== "always" && (
              <Field label="When is it?" htmlFor="eventDate" optional error={le.eventDate}>
                <Input id="eventDate" name="eventDate" type="date" />
              </Field>
            )}
            <input type="hidden" name="visibility" value="link" />
            <Button type="submit" size="lg" className="w-full" loading={creating}>
              Create wishlist <ArrowRight className="size-5" />
            </Button>
            <p className="text-center text-sm text-mute">
              <Link href="/dashboard" className="underline">Skip for now</Link>
            </p>
            <p className="sr-only">Occasions: {OCCASIONS.map((o) => o.label).join(", ")}</p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
