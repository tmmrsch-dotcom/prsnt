"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, Link2, Sparkles, Store, X } from "lucide-react";
import { recognizeUrlAction } from "@/app/actions/items";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { ProductImage } from "@/components/product-image";
import type { ItemWithProduct } from "@/lib/data/types";
import type { FormState } from "@/lib/validation";
import { SUGGESTED_MERCHANTS } from "@/lib/products/merchants";

function centsToInput(cents: number) {
  return (cents / 100).toFixed(cents % 100 ? 2 : 0).replace(".", ",");
}

/**
 * Add / edit a wish. Flow: paste a URL, PRSNT recognises the shop
 * (lib/products/recognizer.ts), the user fills in name, price and photo.
 * When Smart Wishlist recognizers land, recognised fields prefill here.
 */
export function ItemForm({
  action,
  initial,
  onSaved,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: ItemWithProduct;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = state.values;
  const [url, setUrl] = useState(v?.url ?? initial?.product.url ?? "");
  const [expandedState, setExpanded] = useState(!!initial);
  const expanded = expandedState || !!state.fieldErrors;
  const [merchant, setMerchant] = useState(v?.merchantName ?? initial?.merchant?.name ?? "");
  const [imageUrl, setImageUrl] = useState(v?.imageUrl ?? initial?.product.imageUrl ?? "");
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [title, setTitle] = useState(v?.title ?? initial?.product.title ?? "");
  const [price, setPrice] = useState(v?.price ?? (initial ? centsToInput(initial.targetCents) : ""));
  const [recognizing, startRecognize] = useTransition();
  const [autoTitle, setAutoTitle] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const e = state.fieldErrors ?? {};
  const funded = (initial?.fundedCents ?? 0) > 0;

  useEffect(() => {
    if (state.ok) onSaved();
  }, [state, onSaved]);

  const recognize = () => {
    if (!url.trim()) return;
    startRecognize(async () => {
      const r = await recognizeUrlAction(url);
      if (r) {
        setUrl(r.url);
        if (r.merchantName && !merchant) setMerchant(r.merchantName);
        if (r.title && !title) {
          setTitle(r.title);
          setAutoTitle(true);
        }
        if (r.priceCents && !price) setPrice(centsToInput(r.priceCents));
        if (r.imageUrl && !imageUrl) setImageUrl(r.imageUrl);
      }
      setExpanded(true);
    });
  };

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormError>{state.error}</FormError>

      <Field label="Product link" htmlFor="url" error={e.url}>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mute" />
            <Input
              id="url"
              name="url"
              type="url"
              inputMode="url"
              value={url}
              onChange={(ev) => setUrl(ev.target.value)}
              onBlur={() => !expanded && url && recognize()}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" && !expanded) {
                  ev.preventDefault();
                  recognize();
                }
              }}
              placeholder="https://www.coolblue.nl/…"
              className="pl-10"
              invalid={!!e.url}
              autoFocus={!initial}
            />
          </div>
          {!expanded && (
            <Button type="button" variant="dark" onClick={recognize} loading={recognizing} className="h-12">
              Next
            </Button>
          )}
        </div>
      </Field>

      {!expanded ? (
        <div className="rounded-2xl bg-butter/50 p-4 text-sm">
          <p className="flex items-center gap-2 font-bold"><Sparkles className="size-4" /> Works with any webshop</p>
          <p className="mt-1 text-ink/70">Paste a link and we’ll recognise the shop and suggest a name. You add the price and a photo. Automatic prices and photos are coming soon.</p>
          <button type="button" className="mt-2 font-semibold underline" onClick={() => setExpanded(true)}>No link? Add it manually</button>
        </div>
      ) : (
        <>
          {merchant && !initial && (
            <p className="-mt-2 flex items-center gap-2 text-sm text-mute">
              <Store className="size-4" /> Recognised shop: <b className="text-ink">{merchant}</b>
            </p>
          )}

          {/* Photo */}
          <div className="space-y-2">
            <p className="text-sm font-semibold">Photo</p>
            <div className="flex items-start gap-4">
              <button type="button" onClick={() => fileInput.current?.click()} className="relative size-24 shrink-0 overflow-hidden rounded-2xl border-2 border-dashed border-ink/20" aria-label="Upload a photo">
                {filePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={filePreview} alt="" className="absolute inset-0 size-full object-cover" />
                ) : imageUrl ? (
                  <ProductImage src={imageUrl} alt="" className="absolute inset-0" />
                ) : (
                  <span className="grid size-full place-items-center text-mute"><ImagePlus className="size-6" /></span>
                )}
              </button>
              <div className="min-w-0 flex-1 space-y-2">
                <Input
                  name="imageUrl"
                  value={filePreview ? "" : imageUrl}
                  onChange={(ev) => setImageUrl(ev.target.value)}
                  placeholder="Paste an image link (https://…)"
                  disabled={!!filePreview}
                  invalid={!!e.imageUrl}
                  className="h-11 text-sm"
                />
                <div className="flex gap-3 text-sm">
                  <button type="button" onClick={() => fileInput.current?.click()} className="font-semibold underline">Upload a photo</button>
                  {(filePreview || imageUrl) && (
                    <button type="button" className="inline-flex items-center gap-1 text-mute" onClick={() => { setFilePreview(null); setImageUrl(""); if (fileInput.current) fileInput.current.value = ""; }}>
                      <X className="size-3" /> Remove
                    </button>
                  )}
                </div>
                {e.imageUrl && <p className="text-sm font-medium text-tomato-dark">{e.imageUrl}</p>}
              </div>
            </div>
            <input
              ref={fileInput}
              type="file"
              name="imageFile"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                if (f) setFilePreview(URL.createObjectURL(f));
              }}
            />
          </div>

          <Field label="Product name" htmlFor="title" error={e.title} hint={autoTitle ? "Taken from the link. Make it as short and clear as you like." : undefined}>
            <Input id="title" name="title" value={title} onChange={(ev) => { setTitle(ev.target.value); setAutoTitle(false); }} placeholder="Sony WH-1000XM5 headphones" invalid={!!e.title} maxLength={160} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Price" htmlFor="price" error={e.price} hint={funded ? "Already has contributions. A lower price can complete the wish." : undefined}>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center font-bold">€</span>
                <Input id="price" name="price" inputMode="decimal" value={price} onChange={(ev) => setPrice(ev.target.value)} placeholder="349" className="pl-9 font-bold tabular" invalid={!!e.price} />
              </div>
            </Field>
            <Field label="Shop" htmlFor="merchantName" optional error={e.merchantName}>
              <Input id="merchantName" name="merchantName" list="merchants" value={merchant} onChange={(ev) => setMerchant(ev.target.value)} placeholder="Coolblue" />
              <datalist id="merchants">{SUGGESTED_MERCHANTS.map((m) => <option key={m} value={m} />)}</datalist>
            </Field>
          </div>

          <Field label="Description" htmlFor="description" optional error={e.description}>
            <Textarea id="description" name="description" defaultValue={v?.description ?? initial?.product.description ?? ""} placeholder="Colour, size, the details that matter." maxLength={2000} className="min-h-20" />
          </Field>

          <Field label="Why you’d love it" htmlFor="note" optional error={e.note} hint="Shown to friends as a little note from you.">
            <Input id="note" name="note" defaultValue={v?.note ?? initial?.note ?? ""} placeholder="The big one. Every euro counts!" maxLength={280} />
          </Field>

          <Button type="submit" size="lg" className="w-full" loading={pending}>
            {initial ? "Save changes" : "Add to wishlist"}
          </Button>
        </>
      )}
    </form>
  );
}
