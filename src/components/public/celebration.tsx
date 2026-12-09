"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Check, Gift, Share2 } from "lucide-react";
import type { ItemWithProduct } from "@/lib/data/types";
import type { PurchaseStep } from "@/lib/purchasing";
import { ProductImage } from "@/components/product-image";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/cn";

const BRAND = ["#FFD75E", "#2B3FD9", "#FFF4E2", "#CDBEF7", "#FF8A2A", "#6C1230"];
const ease = [0.22, 1, 0.36, 1] as const;

export function Celebration({
  item,
  ownerFirstName,
  ownerName,
  ownerAvatar,
  isOwner,
  completedByViewer,
  supporters,
  steps,
  simulated,
  wishlistSlug,
}: {
  item: ItemWithProduct;
  ownerFirstName: string;
  ownerName: string;
  ownerAvatar: string | null;
  isOwner: boolean;
  completedByViewer: boolean;
  supporters: { id: string; name: string | null; message: string | null }[];
  steps: PurchaseStep[];
  simulated: boolean;
  wishlistSlug: string;
}) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const burst = (x: number, delay: number) =>
      setTimeout(() => confetti({ particleCount: 90, spread: 75, startVelocity: 48, origin: { x, y: 0.65 }, colors: BRAND, shapes: ["circle"], scalar: 1.1 }), delay);
    const t = [burst(0.2, 300), burst(0.8, 500), burst(0.5, 900)];
    return () => t.forEach(clearTimeout);
  }, []);

  const headline = isOwner
    ? "Your wish came true."
    : completedByViewer
      ? `You made ${ownerFirstName}’s wish come true.`
      : `${ownerFirstName}’s wish came true.`;

  const share = async () => {
    const url = `${window.location.origin}/w/${wishlistSlug}`;
    const text = `${item.contributorCount} of us made ${ownerFirstName}’s wish come true on PRSNT 🎉`;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {}
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
  };

  const named = supporters.filter((s) => s.name).map((s) => s.name!);
  const anon = supporters.length - named.length;

  return (
    <main className="mx-auto max-w-5xl px-5 pt-6 pb-24 sm:px-8">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, scale: 0.9, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: -2 }} transition={{ duration: 0.9, ease }} className="relative mx-auto w-full max-w-md">
          <div className="rounded-[32px] bg-cream p-3 text-ink shadow-lift">
            <ProductImage src={item.product.imageUrl} alt={item.product.title} className="aspect-square rounded-[24px] bg-butter" />
            <div className="flex items-center justify-between gap-3 px-3 pt-4 pb-2">
              <p className="font-bold">{item.product.title}</p>
              <p className="font-display font-black tabular">{formatMoney(item.targetCents)}</p>
            </div>
          </div>
          <motion.span
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: -8 }}
            transition={{ delay: 0.6, type: "spring", stiffness: 260, damping: 14 }}
            className="absolute -top-5 -left-3 rounded-chip bg-butter px-5 py-2.5 font-display text-lg font-black text-ink shadow-lift"
          >
            ✨ Wish fulfilled
          </motion.span>
        </motion.div>

        <div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7, ease }}>
            <Avatar name={ownerName} src={ownerAvatar} className="size-16 ring-[3px] ring-cream" />
            <h1 className="mt-5 font-display text-[clamp(2.25rem,5.5vw,4rem)] leading-[0.98] font-black tracking-[-0.04em]">{headline}</h1>
            <p className="mt-5 text-xl text-cream/90">
              {item.contributorCount} {item.contributorCount === 1 ? "person" : "people"} gave a little, together they gave a lot.
            </p>
          </motion.div>

          {supporters.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-8">
              <div className="flex flex-wrap gap-2">
                {named.slice(0, 14).map((n, i) => (
                  <motion.span key={`${n}-${i}`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.8 + i * 0.05, type: "spring", stiffness: 400, damping: 18 }} className="rounded-chip bg-cream/15 px-3 py-1.5 text-sm font-semibold">
                    {n}
                  </motion.span>
                ))}
                {anon > 0 && <span className="rounded-chip bg-cream/15 px-3 py-1.5 text-sm font-semibold">+ {anon} anonymous</span>}
              </div>
            </motion.div>
          )}

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <button onClick={share} className="inline-flex h-[52px] items-center justify-center gap-2 rounded-chip bg-cream px-7 font-display text-[15px] font-bold text-tomato transition active:scale-[0.97]">
              <Share2 className="size-4" /> Share the moment
            </button>
            {isOwner ? (
              <ButtonLink href="/dashboard" variant="outline" size="lg" className="border-cream text-cream hover:bg-cream hover:text-tomato">Go to my dashboard</ButtonLink>
            ) : (
              <ButtonLink href={`/w/${wishlistSlug}`} variant="outline" size="lg" className="border-cream text-cream hover:bg-cream hover:text-tomato">See the other wishes</ButtonLink>
            )}
          </div>
        </div>
      </div>

      {/* What happens next */}
      <section className="mt-20 rounded-[32px] bg-cream p-6 text-ink sm:p-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <h2 className="font-display text-2xl font-black">What happens next</h2>
          {simulated && <p className="text-xs font-semibold text-mute">Simulated: automatic ordering with shops is coming soon.</p>}
        </div>
        <ol className="mt-8 grid gap-6 sm:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.key} className="flex gap-3 sm:flex-col">
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-full font-bold", s.done ? "bg-cobalt text-white" : "bg-oat text-mute")}>
                {s.done ? <Check className="size-5" /> : i === steps.length - 1 ? <Gift className="size-5" /> : i + 1}
              </span>
              <p className={cn("font-semibold", !s.done && "text-mute")}>{s.label}</p>
            </li>
          ))}
        </ol>
        {supporters.some((s) => s.message) && (
          <div className="mt-10 border-t border-ink/10 pt-8">
            <h3 className="font-display text-lg font-bold">Notes that came with it</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {supporters.filter((s) => s.message).slice(0, 6).map((s) => (
                <figure key={s.id} className="rounded-2xl bg-white p-4">
                  <blockquote className="text-sm">“{s.message}”</blockquote>
                  <figcaption className="mt-2 text-xs font-bold">{s.name ?? "Anonymous"}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
