"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { checkUsernameAction } from "@/app/actions/profile";
import { Field, Input } from "@/components/ui/field";

export function UsernameField({ defaultValue, error }: { defaultValue: string; error?: string }) {
  const [value, setValue] = useState(defaultValue);
  const [checked, setStatus] = useState<{ ok: boolean; message: string; for: string } | null>(null);
  const status = value && checked?.for === value ? checked : null;
  useEffect(() => {
    if (!value) return;
    const t = setTimeout(() => checkUsernameAction(value).then((r) => setStatus({ ...r, for: value })), 350);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <Field
      label="Username"
      htmlFor="username"
      error={error ?? (status && !status.ok ? status.message : undefined)}
      hint={status?.ok ? <span className="inline-flex items-center gap-1 text-cobalt"><Check className="size-3.5" /> {status.message}</span> : "Your profile link: prsnt.app/u/…"}
    >
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center text-mute">@</span>
        <Input
          id="username"
          name="username"
          value={value}
          onChange={(e) => setValue(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ""))}
          autoComplete="username"
          autoCapitalize="none"
          maxLength={24}
          className="pl-9"
          invalid={!!error || (status ? !status.ok : false)}
          required
        />
        {status && (
          <span className="absolute inset-y-0 right-4 grid place-items-center">
            {status.ok ? <Check className="size-5 text-cobalt" /> : <X className="size-5 text-tomato" />}
          </span>
        )}
      </div>
    </Field>
  );
}
