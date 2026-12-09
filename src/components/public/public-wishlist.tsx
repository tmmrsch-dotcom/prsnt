"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import type { ItemWithProduct } from "@/lib/data/types";
import { ProductImage } from "@/components/product-image";
import { ChipProgress } from "@/components/ui/chip-progress";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { formatMoney, fundedPercent, remainingCents } from "@/lib/money";
import { cn } from "@/lib/cn";
import { ContributeModal } from "./contribute-modal";

export type PublicItem = ItemWithProduct & {
  segments: number[];
  supporters: { id: string; name: string | null }[];
  /** After gift day: where this wish's money went, if it moved. */
  movedNote?: string | null;
};

export function PublicWishlist({
  items,
  ownerFirstName,
  isOwner,
  wishlistSlug,
  paymentIsDemo,
  viewerName,
  shareUrl,
  wishlistTitle,
  returnedPaymentId,
  closed = false,
  hideProgress = false,
  giftDateLabel,
  shortfallNote,
}: {
  items: PublicItem[];
  ownerFirstName: string;
  isOwner: boolean;
  wishlistSlug: string;
  paymentIsDemo: boolean;
  viewerName: string | null;
  shareUrl: string;
  wishlistTitle: string;
  returnedPaymentId?: string;
  /** Gift day has passed: no more chipping in. */
  closed?: boolean;
  /** The recipient is looking at a surprise list: show no progress at all. */
  hideProgress?: boolean;
  giftDateLabel: string | null;
  shortfallNote: string;
}) {
  const [active, setActive] = useState<PublicItem | null>(null);
  const [opening, setOpening] = useState(0);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!returnedPaymentId) return;
    toast(`Thank you! ${ownerFirstName} is going to love this.`, "success");
    router.replace(`/w/${wishlistSlug}`, { scroll: false });
  }, [returnedPaymentId, ownerFirstName, wishlistSlug, toast, router]);

  if (items.length === 0) {
    return <EmptyState className="mt-10" icon="🎁" title={`${ownerFirstName} hasn’t added wishes yet`} body="Check back soon. Good things are coming." />;
  }

  return (
    <>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.id}>
            <ProductCard
              item={item}
              sticker={hideProgress || closed ? null : sticker(item, i, items)}
              onChipIn={() => { setActive(item); setOpening((n) => n + 1); }}
              canChipIn={!isOwner && !closed}
              hideProgress={hideProgress}
            />
          </li>
        ))}
      </ul>
      <ContributeModal
        key={opening}
        item={active}
        onClose={() => setActive(null)}
        ownerFirstName={ownerFirstName}
        wishlistSlug={wishlistSlug}
        paymentIsDemo={paymentIsDemo}
        viewerName={viewerName}
        shareUrl={shareUrl}
        wishlistTitle={wishlistTitle}
        giftDateLabel={giftDateLabel}
        shortfallNote={shortfallNote}
      />
    </>
  );
}

type Sticker = { label: string; tone: "tomato" | "butter" | "ink" };

function sticker(item: PublicItem, index: number, all: PublicItem[]): Sticker | null {
  if (item.fundedCents >= item.targetCents) return null;
  const pct = fundedPercent(item);
  if (pct >= 75) return { label: "Almost there", tone: "ink" };
  const maxSupport = Math.max(...all.filter((x) => x.fundedCents < x.targetCents).map((x) => x.contributorCount));
  if (item.contributorCount > 0 && item.contributorCount === maxSupport && index < 3) return { label: "Most wanted", tone: "tomato" };
  if (Date.now() - new Date(item.createdAt).getTime() < 3 * 86_400_000) return { label: "New", tone: "butter" };
  return null;
}

function ProductCard({ item, sticker, onChipIn, canChipIn, hideProgress }: { item: PublicItem; sticker: Sticker | null; onChipIn: () => void; canChipIn: boolean; hideProgress: boolean }) {
  const done = item.fundedCents >= item.targetCents && !hideProgress;
  const stickerTone = sticker?.tone === "tomato" ? "bg-tomato text-white" : sticker?.tone === "butter" ? "bg-butter text-ink" : "bg-ink text-butter";
  return (
    <article className={cn("group relative flex h-full flex-col rounded-card border-2 p-3 transition duration-300 ease-[var(--ease-spring)] hover:-translate-y-1 hover:shadow-lift", done ? "border-cobalt bg-cobalt text-cream" : "border-oat bg-white")}>
      <button onClick={onChipIn} disabled={done || !canChipIn} className="relative block overflow-hidden rounded-2xl text-left" aria-label={`View ${item.product.title}`}>
        <ProductImage src={item.product.imageUrl} alt={item.product.title} className="aspect-[4/3] bg-butter" imgClassName="transition duration-700 group-hover:scale-[1.04]" />
      </button>
      {sticker && <span className={cn("absolute top-5 left-5 -rotate-4 rounded-chip px-3 py-1 text-xs font-bold shadow-soft", stickerTone)}>{sticker.label}</span>}
      {done && <Badge tone="butter" className="absolute top-5 left-5 -rotate-4 px-3 py-1.5 text-sm shadow-soft">✨ Wish come true!</Badge>}

      <div className="flex flex-1 flex-col px-1.5 pt-4 pb-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[17px] leading-snug font-bold">{item.product.title}</h3>
          <p className="font-display text-lg font-black tabular">{formatMoney(item.targetCents)}</p>
        </div>
        <a href={item.product.url} target="_blank" rel="noopener noreferrer nofollow" className={cn("mt-0.5 inline-flex w-fit items-center gap-1 text-sm hover:underline", done ? "text-cream/70" : "text-mute")}>
          {item.merchant?.name ?? "Webshop"} <ExternalLink className="size-3" />
        </a>
        {item.note && <p className={cn("mt-3 rounded-2xl rounded-tl-sm px-3 py-2 text-sm", done ? "bg-white/10" : "bg-cream")}>“{item.note}”</p>}

        {item.movedNote && <p className="mt-3 rounded-2xl bg-lavender px-3 py-2 text-sm font-medium text-burgundy">{item.movedNote}</p>}

        {hideProgress ? (
          <p className="mt-auto rounded-2xl bg-cream px-4 py-3 pt-3 text-sm font-semibold">🤫 It’s a surprise. You’ll see everything on the big day.</p>
        ) : (
        <div className="mt-auto pt-5">
          <ChipProgress fundedCents={item.fundedCents} targetCents={item.targetCents} contributors={item.contributorCount} segments={item.segments} tone={done ? "dark" : "light"} />
          <div className="mt-2.5 flex items-baseline justify-between text-sm tabular">
            <span>
              <b className="font-display text-base font-black">{formatMoney(item.fundedCents)}</b> <span className={done ? "text-cream/70" : "text-mute"}>of {formatMoney(item.targetCents)}</span>
            </span>
            <span className={cn("font-semibold", done ? "text-butter" : "text-mute")}>{done ? "Fully funded" : `${formatMoney(remainingCents(item))} to go`}</span>
          </div>

          <div className="mt-4 flex min-h-9 items-center justify-between gap-3">
            <div className="flex -space-x-2">
              {item.supporters.slice(0, 4).map((s) => (
                <Avatar key={s.id} name={s.name ?? "Anonymous"} className="size-9 text-[11px] ring-2 ring-white" />
              ))}
              {item.contributorCount > 4 && (
                <span className="grid size-9 place-items-center rounded-full bg-oat text-[11px] font-bold text-ink ring-2 ring-white">+{item.contributorCount - 4}</span>
              )}
            </div>
            <span className={cn("text-sm font-semibold", done ? "text-cream/80" : "text-mute")}>
              {done
                ? `${item.contributorCount} people 💛`
                : item.contributorCount === 0
                  ? "Be the first to chip in"
                  : `${item.contributorCount} chipped in · ${fundedPercent(item)}%`}
            </span>
          </div>
          {!done && canChipIn && (
            <button onClick={onChipIn} className="mt-4 h-12 w-full rounded-chip bg-tomato px-5 font-display text-[15px] font-bold text-white transition hover:bg-[#D6301C] active:scale-[0.98]">
              Chip in
            </button>
          )}
        </div>
        )}
      </div>
    </article>
  );
}

