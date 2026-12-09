"use client";

import { useActionState, useEffect, useState } from "react";
import { updateProfileAction } from "@/app/actions/profile";
import { AvatarUpload } from "@/components/avatar-upload";
import { UsernameField } from "@/components/username-field";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import type { Profile } from "@/lib/data/types";
import type { FormState } from "@/lib/validation";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, {});
  const [name, setName] = useState(profile.displayName);
  const toast = useToast();
  useEffect(() => {
    if (state.ok) toast("Profile saved", "success");
  }, [state, toast]);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-6" noValidate>
      <FormError>{state.error}</FormError>
      <AvatarUpload name={name} current={profile.avatarUrl} error={e.avatar} />
      <Field label="Name" htmlFor="displayName" error={e.displayName}>
        <Input id="displayName" name="displayName" value={name} onChange={(ev) => setName(ev.target.value)} invalid={!!e.displayName} />
      </Field>
      <UsernameField defaultValue={profile.username ?? ""} error={e.username} />
      <Field label="Bio" htmlFor="bio" optional error={e.bio}>
        <Textarea id="bio" name="bio" defaultValue={profile.bio ?? ""} maxLength={280} placeholder="Coffee, film cameras and long dinners." />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Save profile</Button>
    </form>
  );
}
