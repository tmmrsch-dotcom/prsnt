"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, CreditCard, Lock, Share2, ShieldCheck } from "lucide-react";
import { confirmDemoPaymentAction, startContributionAction } from "@/app/actions/contributions";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { ChipProgress } from "@/components/ui/chip-progress";
import { ProductImage } from "@/components/product-image";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { formatMoney, MIN_CONTRIBUTION_CENTS, parseMoneyToCents, QUICK_AMOUNTS_CENTS, remainingCents } from "@/lib/money";
import { cn } from "@/lib/cn";
import type { PublicItem } from "./public-wishlist";

type Step = "amount" | "pay" | "processing" | "done";
type Method = "ideal" | "card" | "applepay";

export function ContributeModal({
  item,
  onClose,
  ownerFirstName,
  wishlistSlug,
  paymentIsDemo,
  viewerName,
  shareUrl,
  wishlistTitle,
  giftDateLabel,
  shortfallNote,
}: {
  item: PublicItem | null;
  onClose: () => void;
  ownerFirstName: string;
  wishlistSlug: string;
  paymentIsDemo: boolean;
  viewerName: string | null;
  shareUrl: string;
  wishlistTitle: string;
  /** e.g. "12 January". Null for always-on lists. */
  giftDateLabel: string | null;
  /** What happens if the wish doesn't fill up, in one sentence. */
  shortfallNote: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("amount");
  // State is fresh per opening: the parent remounts this component with a new key.
  const [preset, setPreset] = useState<number | "rest" | "custom">(() => (item && remainingCents(item) <= 2500 ? "rest" : 2500));
  const [custom, setCustom] = useState("");
  const [name, setName] = useState(viewerName ?? "");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [method, setMethod] = useState<Method>("ideal");
  // Voluntary tip. Off by default: PRSNT never charges a service fee.
  const [tipCents, setTipCents] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ fundedCents: number; targetCents: number; amountCents: number } | null>(null);

  const remaining = item ? remainingCents(item) : 0;

  const amountCents = useMemo(() => {
    if (preset === "rest") return remaining;
    if (preset === "custom") return parseMoneyToCents(custom) ?? 0;
    return preset;
  }, [preset, custom, remaining]);

  const amountProblem =
    amountCents < MIN_CONTRIBUTION_CENTS
      ? preset === "custom" && custom
        ? "The minimum is €1."
        : null
      : amountCents > remaining
        ? `Only ${formatMoney(remaining)} to go. Choose that or less.`
        : null;

  const close = () => {
    if (step === "processing") return;
    if (step === "done") router.refresh();
    onClose();
  };

  const toPay = () => {
    const fe: Record<string, string> = {};
    if (amountCents < MIN_CONTRIBUTION_CENTS) fe.amountCents = "Choose an amount of at least €1.";
    else if (amountProblem) fe.amountCents = amountProblem;
    if (!anonymous && !name.trim()) fe.name = "Add your name so they know who to thank, or give anonymously.";
    setFieldErrors(fe);
    if (Object.keys(fe).length === 0) {
      setError(null);
      setStep("pay");
    }
  };

  const pay = async () => {
    if (!item) return;
    setError(null);
    setStep("processing");
    const started = await startContributionAction({ itemId: item.id, amountCents, name: name.trim(), message: message.trim(), anonymous, tipCents });
    if (!started.ok) {
      setError(started.error);
      setFieldErrors(started.fieldErrors ?? {});
      setStep(started.fieldErrors ? "amount" : "pay");
      return;
    }
    if (started.checkout.kind === "redirect") {
      window.location.href = started.checkout.url;
      return;
    }
    // Demo checkout: a short, honest pause, then confirm.
    await new Promise((r) => setTimeout(r, 1100));
    const confirmed = await confirmDemoPaymentAction(started.contributionId);
    if (!confirmed.ok) {
      setError(confirmed.error);
      setStep("pay");
      router.refresh();
      return;
    }
    if (confirmed.justFulfilled) {
      router.push(`/w/${wishlistSlug}/fulfilled/${item.id}?you=1`);
      return;
    }
    setResult(confirmed);
    setStep("done");
  };

  const share = async () => {
    const text = `I just chipped in for ${ownerFirstName}’s wish on PRSNT. Join in! 🎁`;
    if (navigator.share) {
      try {
        await navigator.share({ title: wishlistTitle, text, url: shareUrl });
        return;
      } catch {
        return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`, "_blank", "noopener");
  };

  return (
    <Modal open={!!item} onClose={close} label={item ? `Contribute to ${item.product.title}` : "Contribute"} className={step === "done" ? "bg-tomato text-cream" : undefined}>
      {item && (
        <AnimatePresence mode="wait" initial={false}>
          {step === "amount" && (
            <motion.div key="amount" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="p-6 sm:p-8">
              <div className="flex gap-4 pr-10">
                <ProductImage src={item.product.imageUrl} alt="" className="size-20 shrink-0 rounded-2xl bg-butter" />
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-widest text-mute uppercase">A gift for {ownerFirstName}</p>
                  <h2 className="mt-1 font-display text-xl leading-tight font-black">{item.product.title}</h2>
                  <p className="mt-1 text-sm text-mute">Total {formatMoney(item.targetCents)} · {item.merchant?.name ?? "Webshop"}</p>
                </div>
              </div>
              {item.product.description && <p className="mt-4 text-sm text-ink/70">{item.product.description}</p>}

              <div className="mt-6">
                <ChipProgress fundedCents={item.fundedCents} targetCents={item.targetCents} contributors={item.contributorCount} segments={item.segments} pendingCents={amountProblem ? 0 : amountCents} size="lg" />
                <div className="mt-2 flex justify-between text-sm tabular">
                  <span><b className="font-display font-black">{formatMoney(item.fundedCents)}</b> <span className="text-mute">raised</span></span>
                  <span className="text-mute">{formatMoney(remaining)} to go</span>
                </div>
              </div>

              <p className="mt-7 text-sm font-semibold">Choose your contribution</p>
              <motion.p key={amountCents} initial={{ scale: 0.96, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }} className="mt-1 font-display text-[44px] leading-none font-black tracking-tight tabular">
                {formatMoney(amountCents > 0 ? amountCents : 0)}
              </motion.p>

              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {QUICK_AMOUNTS_CENTS.map((c) => (
                  <AmountPill key={c} active={preset === c} disabled={c > remaining} onClick={() => setPreset(c)}>
                    {formatMoney(c)}
                  </AmountPill>
                ))}
                <AmountPill active={preset === "rest"} onClick={() => setPreset("rest")}>Rest</AmountPill>
                <AmountPill active={preset === "custom"} onClick={() => setPreset("custom")}>Other</AmountPill>
              </div>
              {preset === "custom" && (
                <div className="relative mt-3">
                  <span className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center font-bold">€</span>
                  <Input autoFocus inputMode="decimal" placeholder="15" value={custom} onChange={(e) => setCustom(e.target.value)} className="pl-9 font-bold tabular" invalid={!!amountProblem} aria-label="Custom amount in euros" />
                </div>
              )}
              {(fieldErrors.amountCents || amountProblem) && <p className="mt-2 text-sm font-medium text-tomato-dark">{fieldErrors.amountCents ?? amountProblem}</p>}

              <div className="mt-7 space-y-4">
                {!anonymous && (
                  <Field label="Your name" htmlFor="c-name" error={fieldErrors.name}>
                    <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="So they know who to thank" maxLength={60} invalid={!!fieldErrors.name} autoComplete="name" />
                  </Field>
                )}
                <Field label={`A message for ${ownerFirstName}`} htmlFor="c-message" optional error={fieldErrors.message}>
                  <Textarea id="c-message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} placeholder="Happy birthday! Enjoy every second." className="min-h-20" />
                </Field>
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-white px-4 py-3">
                  <span>
                    <span className="block text-sm font-semibold">Give anonymously</span>
                    <span className="block text-xs text-mute">Your name won’t be shown to {ownerFirstName} or anyone else.</span>
                  </span>
                  <Toggle checked={anonymous} onChange={setAnonymous} />
                </label>
              </div>

              <FormError>{error}</FormError>
              <Button size="lg" className="mt-6 w-full" onClick={toPay} disabled={amountCents < MIN_CONTRIBUTION_CENTS || !!amountProblem}>
                Continue
              </Button>
            </motion.div>
          )}

          {(step === "pay" || step === "processing") && (
            <motion.div key="pay" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="p-6 sm:p-8">
              <button onClick={() => setStep("amount")} disabled={step === "processing"} className="inline-flex items-center gap-1 text-sm font-semibold text-mute hover:text-ink">
                <ArrowLeft className="size-4" /> Back
              </button>
              <h2 className="mt-3 font-display text-2xl font-black">Payment</h2>

              {paymentIsDemo && (
                <div className="mt-4 rounded-2xl border-2 border-dashed border-cobalt/40 bg-cobalt/5 px-4 py-3 text-sm">
                  <p className="font-bold text-cobalt">Demo payment</p>
                  <p className="text-ink/70">This is a test version of PRSNT. No money is charged and no card details are asked for.</p>
                </div>
              )}

              <div className="mt-5 space-y-2" role="radiogroup" aria-label="Payment method">
                {([
                  { id: "ideal", label: "iDEAL", sub: "Pay with your Dutch bank" },
                  { id: "card", label: "Card", sub: "Visa, Mastercard, Amex" },
                  { id: "applepay", label: "Apple Pay", sub: "Fast and private" },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    role="radio"
                    aria-checked={method === m.id}
                    onClick={() => setMethod(m.id)}
                    className={cn("flex w-full items-center gap-4 rounded-2xl border-2 bg-white px-4 py-3 text-left transition", method === m.id ? "border-ink" : "border-transparent")}
                  >
                    <span className={cn("grid size-5 place-items-center rounded-full border-2", method === m.id ? "border-ink bg-ink" : "border-ink/20")}>
                      {method === m.id && <span className="size-2 rounded-full bg-butter" />}
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">{m.label}</span>
                      <span className="block text-xs text-mute">{m.sub}</span>
                    </span>
                    {m.id === "card" ? <CreditCard className="size-5 text-mute" /> : m.id === "ideal" ? <span className="rounded-md bg-[#CC0066] px-1.5 py-0.5 text-[10px] font-black text-white">iDEAL</span> : <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-black text-white">Pay</span>}
                  </button>
                ))}
              </div>
              {!paymentIsDemo && <p className="mt-2 text-xs text-mute">You’ll finish paying on our payment partner’s secure page.</p>}

              <div className="mt-6 rounded-2xl bg-butter/60 p-4">
                <p className="text-sm font-bold">Support PRSNT? <span className="font-normal text-mute">· optional</span></p>
                <p className="mt-0.5 text-xs text-ink/70">No fees, ever. A small tip keeps PRSNT free for everyone. It never counts toward the gift.</p>
                <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tip for PRSNT">
                  {[0, 100, 200].map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={tipCents === t}
                      onClick={() => setTipCents(t)}
                      className={cn("h-10 rounded-chip border-2 text-sm font-bold transition", tipCents === t ? "border-ink bg-ink text-butter" : "border-ink/20 bg-white")}
                    >
                      {t === 0 ? "No thanks" : `+${formatMoney(t)}`}
                    </button>
                  ))}
                </div>
              </div>

              <dl className="mt-6 space-y-2 rounded-2xl bg-white p-4 text-sm">
                <div className="flex justify-between"><dt className="text-mute">Your chip for {item.product.title}</dt><dd className="font-semibold tabular">{formatMoney(amountCents, "EUR", { decimals: "always" })}</dd></div>
                <div className="flex justify-between"><dt className="text-mute">Service fee</dt><dd className="font-semibold tabular">{formatMoney(0, "EUR", { decimals: "always" })}</dd></div>
                {tipCents > 0 && <div className="flex justify-between"><dt className="text-mute">Tip for PRSNT</dt><dd className="font-semibold tabular">{formatMoney(tipCents, "EUR", { decimals: "always" })}</dd></div>}
                <div className="flex justify-between border-t border-ink/10 pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-display font-black tabular">{formatMoney(amountCents + tipCents, "EUR", { decimals: "always" })}</dd></div>
                <p className="pt-1 text-xs text-mute">From {anonymous ? "Anonymous" : name || "you"}{message ? " · with a message" : ""}</p>
                <p className="flex items-start gap-1.5 text-xs text-mute"><ShieldCheck className="mt-px size-3.5 shrink-0" /> {giftDateLabel ? `Your money is held safely for ${ownerFirstName} until ${giftDateLabel}.` : `Your money goes safely to ${ownerFirstName} through our payment partner.`} {shortfallNote}</p>
              </dl>

              <FormError>{error}</FormError>
              <Button size="lg" className="mt-6 w-full" onClick={pay} loading={step === "processing"}>
                {step === "processing" ? "Processing…" : paymentIsDemo ? `Pay ${formatMoney(amountCents + tipCents)} (demo)` : `Continue to pay ${formatMoney(amountCents + tipCents)}`}
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-mute">
                {paymentIsDemo ? <ShieldCheck className="size-3.5" /> : <Lock className="size-3.5" />} PRSNT never stores card details.
              </p>
            </motion.div>
          )}

          {step === "done" && result && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center px-6 pt-12 pb-[max(2rem,env(safe-area-inset-bottom))] text-center sm:px-10">
              <ProgressRing pct={Math.min(100, Math.round((result.fundedCents / result.targetCents) * 100))} />
              <h2 className="mt-8 font-display text-3xl leading-tight font-black">You’re in.</h2>
              <p className="mt-2 text-lg text-cream/90">{ownerFirstName}’s going to love this.</p>
              <p className="mt-6 rounded-chip bg-white/15 px-4 py-2 text-sm tabular">
                You chipped in <b>{formatMoney(result.amountCents)}</b> · {formatMoney(Math.max(0, result.targetCents - result.fundedCents))} to go
              </p>
              <div className="mt-8 flex w-full flex-col gap-2">
                <button onClick={share} className="inline-flex h-[52px] items-center justify-center gap-2 rounded-chip bg-cream font-display text-[15px] font-bold text-tomato transition active:scale-[0.97]">
                  <Share2 className="size-4" /> Share with friends
                </button>
                <button onClick={close} className="h-12 rounded-chip font-semibold text-cream/90 hover:text-cream">Back to the wishlist</button>
              </div>
              {paymentIsDemo && <p className="mt-4 text-xs text-cream/70">Demo payment: no money was charged.</p>}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </Modal>
  );
}

function AmountPill({ active, disabled, onClick, children }: { active: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "h-12 rounded-chip border-2 text-[15px] font-bold transition active:scale-95 disabled:opacity-30",
        active ? "border-ink bg-ink text-butter" : "border-ink bg-white text-ink hover:bg-butter/50",
      )}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <span className="relative inline-flex shrink-0">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="h-7 w-12 rounded-chip bg-ink/15 transition peer-checked:bg-cobalt peer-focus-visible:outline-2 peer-focus-visible:outline-cobalt" />
      <span className={cn("absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform", checked && "translate-x-5")} />
    </span>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 244 226 / 0.25)" strokeWidth="12" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#FFD75E"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div>
          <p className="font-display text-3xl font-black tabular">{pct}%</p>
          <p className="flex items-center justify-center gap-1 text-xs font-semibold"><Check className="size-3" /> there</p>
        </div>
      </div>
    </div>
  );
}
