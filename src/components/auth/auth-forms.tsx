"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { logInAction, signUpAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import type { FormState } from "@/lib/validation";

function PasswordInput({ invalid, autoComplete }: { invalid?: boolean; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id="password" name="password" type={show ? "text" : "password"} autoComplete={autoComplete} required invalid={invalid} className="pr-12" />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-mute hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signUpAction, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <FormError>{state.error}</FormError>
      <Field label="Your name" htmlFor="displayName" error={e.displayName}>
        <Input id="displayName" name="displayName" autoComplete="name" placeholder="Tom Jansen" defaultValue={state.values?.displayName} invalid={!!e.displayName} required />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" defaultValue={state.values?.email} invalid={!!e.email} required />
      </Field>
      <Field label="Password" htmlFor="password" error={e.password} hint="At least 8 characters.">
        <PasswordInput invalid={!!e.password} autoComplete="new-password" />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Create account
      </Button>
      <p className="text-center text-sm text-mute">
        Already on PRSNT? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink underline">Log in</Link>
      </p>
    </form>
  );
}

export function LogInForm({ next, demo }: { next?: string; demo?: { email: string; password: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(logInAction, {});
  const e = state.fieldErrors ?? {};
  const [email, setEmail] = useState(state.values?.email ?? "");
  return (
    <form action={action} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <FormError>{state.error}</FormError>
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(ev) => setEmail(ev.target.value)} invalid={!!e.email} required />
      </Field>
      <Field label="Password" htmlFor="password" error={e.password}>
        <PasswordInput invalid={!!e.password} autoComplete="current-password" />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Log in
      </Button>
      {demo && (
        <div className="rounded-2xl bg-butter/60 p-4 text-sm">
          <p className="font-bold">Demo account</p>
          <p className="mt-1 text-ink/75">
            Log in as Emma to see a lived-in PRSNT: <b>{demo.email}</b> / <b>{demo.password}</b>
          </p>
          <button
            type="button"
            className="mt-2 font-semibold underline"
            onClick={() => {
              setEmail(demo.email);
              const pw = document.getElementById("password") as HTMLInputElement | null;
              if (pw) pw.value = demo.password;
            }}
          >
            Fill in demo login
          </button>
        </div>
      )}
      <p className="text-center text-sm text-mute">
        New here? <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink underline">Create an account</Link>
      </p>
    </form>
  );
}
