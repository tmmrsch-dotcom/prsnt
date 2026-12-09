"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Globe, ImagePlus, Link2, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { ProductImage } from "@/components/product-image";
import { OccasionPicker } from "./occasion-picker";
import { COVER_CHOICES } from "@/lib/images";
import type { Visibility, Wishlist } from "@/lib/data/types";
import type { FormState } from "@/lib/validation";
import { cn } from "@/lib/cn";

const VISIBILITY: { id: Visibility; label: string; body: string; icon: typeof Globe }[] = [
  { id: "link", label: "Anyone with the link", body: "Perfect for WhatsApp and group chats.", icon: Link2 },
  { id: "public", label: "Public", body: "Also shown on your PRSNT profile.", icon: Globe },
  { id: "private", label: "Private", body: "Only you can see it, for now.", icon: Lock },
];

export function WishlistForm({
  action,
  initial,
  submitLabel,
  onSaved,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: Wishlist;
  submitLabel: string;
  onSaved?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [occasion, setOccasion] = useState(initial?.occasionId ?? "birthday");
  const [visibility, setVisibility] = useState<Visibility>(initial?.visibility ?? "link");
  const [cover, setCover] = useState<string>(initial?.coverImageUrl ?? "");
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const e = state.fieldErrors ?? {};
  const v = state.values;

  useEffect(() => {
    if (state.ok) onSaved?.();
  }, [state, onSaved]);

  const clearFile = () => {
    setFilePreview(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  return (
    <form action={formAction} className="space-y-7" noValidate>
      <FormError>{state.error}</FormError>

      <Field label="Name" htmlFor="title" error={e.title}>
        <Input id="title" name="title" defaultValue={v?.title ?? initial?.title} placeholder="Tom’s Birthday Wishlist" required invalid={!!e.title} maxLength={80} />
      </Field>

      <div className="space-y-2">
        <p className="text-sm font-semibold">Occasion</p>
        <OccasionPicker value={occasion} onChange={setOccasion} />
      </div>

      {occasion !== "always" && (
        <Field label="Date" htmlFor="eventDate" optional error={e.eventDate} hint="We’ll show a countdown to your friends.">
          <Input id="eventDate" name="eventDate" type="date" defaultValue={v?.eventDate ?? initial?.eventDate ?? ""} invalid={!!e.eventDate} />
        </Field>
      )}

      <Field label="A note for your friends" htmlFor="description" optional error={e.description}>
        <Textarea id="description" name="description" defaultValue={v?.description ?? initial?.description ?? ""} maxLength={600} placeholder="Your presence is the real present. But if you’d like to give something…" />
      </Field>

      {/* Cover */}
      <div className="space-y-2">
        <p className="text-sm font-semibold">Cover image <span className="font-normal text-mute">· optional</span></p>
        <input type="hidden" name="coverImageUrl" value={filePreview ? "" : cover} />
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <button
            type="button"
            onClick={() => { setCover(""); clearFile(); }}
            className={cn("grid aspect-square place-items-center rounded-2xl border-2 text-xs font-semibold", !cover && !filePreview ? "border-ink bg-white" : "border-ink/10 bg-white/50")}
          >
            None
          </button>
          {COVER_CHOICES.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => { setCover(src); clearFile(); }}
              className={cn("overflow-hidden rounded-2xl border-2 transition", cover === src && !filePreview ? "border-ink" : "border-transparent opacity-80 hover:opacity-100")}
              aria-label="Use this cover"
            >
              <ProductImage src={src} alt="" className="aspect-square" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className={cn("relative grid aspect-square place-items-center overflow-hidden rounded-2xl border-2 border-dashed text-xs font-semibold", filePreview ? "border-ink" : "border-ink/20")}
          >
            {filePreview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={filePreview} alt="" className="absolute inset-0 size-full object-cover" />
                <span onClick={(ev) => { ev.stopPropagation(); clearFile(); }} className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-ink text-cream"><X className="size-3" /></span>
              </>
            ) : (
              <span className="flex flex-col items-center gap-1"><ImagePlus className="size-5" /> Upload</span>
            )}
          </button>
        </div>
        {/* Custom cover from an existing upload/URL */}
        {cover && !COVER_CHOICES.includes(cover) && !filePreview && (
          <ProductImage src={cover} alt="Current cover" className="mt-2 aspect-[3/1] rounded-2xl" />
        )}
        <input
          ref={fileInput}
          type="file"
          name="coverFile"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={(ev) => {
            const f = ev.target.files?.[0];
            if (f) setFilePreview(URL.createObjectURL(f));
          }}
        />
        {e.coverImageUrl && <p className="text-sm font-medium text-tomato-dark">{e.coverImageUrl}</p>}
      </div>

      {/* Visibility */}
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Who can see it?</legend>
        <input type="hidden" name="visibility" value={visibility} />
        <div className="grid gap-2 sm:grid-cols-3">
          {VISIBILITY.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={visibility === opt.id}
              onClick={() => setVisibility(opt.id)}
              className={cn("rounded-2xl border-2 bg-white p-4 text-left transition", visibility === opt.id ? "border-ink" : "border-ink/10 hover:border-ink/30")}
            >
              <opt.icon className="size-5" />
              <p className="mt-2 text-sm font-bold">{opt.label}</p>
              <p className="text-xs text-mute">{opt.body}</p>
            </button>
          ))}
        </div>
      </fieldset>

      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
