"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ChevronDown, Eye, EyeOff, Gift, Globe, ImagePlus, Link2, Lock, ScanEye, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { ProductImage } from "@/components/product-image";
import { OccasionPicker } from "./occasion-picker";
import { COVER_CHOICES } from "@/lib/images";
import type { DeliveryOption, LeftoverRule, ShortfallRule, SurpriseMode, ThemeId, Visibility, Wishlist } from "@/lib/data/types";
import { SURPRISE_MODES } from "@/lib/surprise";
import { LEFTOVER_RULES, SHORTFALL_RULES } from "@/lib/settlement";
import { THEMES, getTheme, themeForOccasion } from "@/lib/themes";
import type { FormState } from "@/lib/validation";
import { cn } from "@/lib/cn";

const VISIBILITY: { id: Visibility; label: string; body: string; icon: typeof Globe }[] = [
  { id: "link", label: "Anyone with the link", body: "Perfect for WhatsApp and group chats.", icon: Link2 },
  { id: "public", label: "Public", body: "Also shown on your PRSNT profile.", icon: Globe },
  { id: "private", label: "Private", body: "Only you can see it, for now.", icon: Lock },
];

const SURPRISE_ICONS: Record<SurpriseMode, typeof Eye> = { surprise: EyeOff, peek: ScanEye, open: Eye };

/** A compact radio list: one line per option, body under the label. */
function RadioList<T extends string>({ name, value, onChange, options }: { name: string; value: T; onChange: (v: T) => void; options: { id: T; label: string; body: string }[] }) {
  return (
    <div className="space-y-2" role="radiogroup">
      <input type="hidden" name={name} value={value} />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn("flex w-full items-start gap-3 rounded-2xl border-2 bg-white p-3.5 text-left transition", value === o.id ? "border-ink" : "border-ink/10 hover:border-ink/30")}
        >
          <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", value === o.id ? "border-ink" : "border-ink/25")}>
            {value === o.id && <span className="size-2.5 rounded-full bg-ink" />}
          </span>
          <span>
            <span className="block text-sm font-bold">{o.label}</span>
            <span className="block text-xs text-mute">{o.body}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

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
  const [theme, setTheme] = useState<ThemeId>(initial?.theme ?? themeForOccasion(initial?.occasionId ?? "birthday"));
  const [themeTouched, setThemeTouched] = useState(!!initial);
  const [surprise, setSurprise] = useState<SurpriseMode>(initial?.surpriseMode ?? "surprise");
  const [shortfall, setShortfall] = useState<ShortfallRule>(initial?.shortfallRule ?? "cheaper_wish");
  const [leftover, setLeftover] = useState<LeftoverRule>(initial?.leftoverRule ?? "next_wish");
  const [delivery, setDelivery] = useState<DeliveryOption>(initial?.delivery ?? "self");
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
        <OccasionPicker
          value={occasion}
          onChange={(o) => {
            setOccasion(o);
            if (!themeTouched) setTheme(themeForOccasion(o));
          }}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Look &amp; feel</legend>
        <input type="hidden" name="theme" value={theme} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={theme === t.id}
              onClick={() => { setTheme(t.id); setThemeTouched(true); }}
              className={cn("relative overflow-hidden rounded-2xl border-2 p-3 text-left transition", t.heroClass, theme === t.id ? "border-ink" : "border-transparent hover:border-ink/30")}
            >
              <span className="text-2xl">{t.emoji}</span>
              <p className="mt-1 text-sm font-bold">{t.label}</p>
              {t.premium && <span className="absolute top-2 right-2 rounded-chip bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink">Free at launch</span>}
            </button>
          ))}
        </div>
      </fieldset>

      {occasion !== "always" && (
        <Field label="Date" htmlFor="eventDate" optional error={e.eventDate} hint="We’ll show a countdown to your friends.">
          <Input id="eventDate" name="eventDate" type="date" defaultValue={v?.eventDate ?? initial?.eventDate ?? ""} invalid={!!e.eventDate} />
        </Field>
      )}

      <Field label="A note for your friends" htmlFor="description" optional error={e.description}>
        <Textarea id="description" name="description" defaultValue={v?.description ?? initial?.description ?? ""} maxLength={600} placeholder={getTheme(theme).placeholder} />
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

      {/* Surprise mode */}
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold">What do you get to see?</legend>
        <p className="mb-3 text-xs text-mute">Friends always see the full list. On the big day, everything is revealed to you.</p>
        <input type="hidden" name="surpriseMode" value={surprise} />
        <div className="grid gap-2 sm:grid-cols-3">
          {SURPRISE_MODES.map((opt) => {
            const Icon = SURPRISE_ICONS[opt.id];
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={surprise === opt.id}
                onClick={() => setSurprise(opt.id)}
                className={cn("rounded-2xl border-2 bg-white p-4 text-left transition", surprise === opt.id ? "border-ink" : "border-ink/10 hover:border-ink/30")}
              >
                <Icon className="size-5" />
                <p className="mt-2 text-sm font-bold">{opt.label}{opt.id === "surprise" && <span className="ml-1.5 rounded-chip bg-butter px-2 py-0.5 text-[10px]">Default</span>}</p>
                <p className="text-xs text-mute">{opt.body}</p>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Gift day rules + delivery */}
      <details className="group rounded-card bg-white/60 p-4 sm:p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <span>
            <span className="flex items-center gap-2 text-sm font-bold"><Gift className="size-4" /> Gift day &amp; delivery</span>
            <span className="mt-0.5 block text-xs text-mute">
              {SHORTFALL_RULES.find((r) => r.id === shortfall)?.label} · {LEFTOVER_RULES.find((r) => r.id === leftover)?.label}
            </span>
          </span>
          <ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" />
        </summary>
        <div className="mt-5 space-y-6">
          <div>
            <p className="text-sm font-semibold">If a wish isn’t complete on the day</p>
            <p className="mb-3 text-xs text-mute">The money is kept safe until then. You can change this any time before.</p>
            <RadioList name="shortfallRule" value={shortfall} onChange={setShortfall} options={SHORTFALL_RULES} />
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold">If there’s money left over</p>
            <RadioList name="leftoverRule" value={leftover} onChange={setLeftover} options={LEFTOVER_RULES} />
          </div>
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-semibold"><Truck className="size-4" /> Delivery</p>
            <RadioList
              name="delivery"
              value={occasion === "always" ? "self" : delivery}
              onChange={setDelivery}
              options={[
                { id: "self", label: "I’ll order it myself", body: "On gift day you get the money and a one-click link to the shop." },
                { id: "on_date", label: "Deliver it on the day", body: occasion === "always" ? "Needs a date, so not for always-on lists." : "We order it for you so it arrives on your date." },
              ]}
            />
            <label className="mt-2 flex items-start gap-3 rounded-2xl border-2 border-ink/10 bg-white p-3.5">
              <input type="checkbox" name="giftWrap" defaultChecked={initial?.giftWrap ?? false} className="mt-0.5 size-5 accent-[var(--color-tomato)]" />
              <span>
                <span className="block text-sm font-bold">Gift-wrapped 🎀</span>
                <span className="block text-xs text-mute">Wrapped by our partner, with a card from everyone who chipped in.</span>
              </span>
            </label>
          </div>
        </div>
      </details>

      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
