import Link from "next/link";
import { CalendarDays, Lock, Link2, Globe } from "lucide-react";
import type { WishlistSummary } from "@/lib/data/types";
import { ProductImage } from "@/components/product-image";
import { ChipProgress } from "@/components/ui/chip-progress";
import { formatMoney } from "@/lib/money";
import { OCCASION_STYLE, occasionLabel } from "@/lib/occasions";
import { countdown } from "@/lib/dates";
import { cn } from "@/lib/cn";

const VIS = {
  public: { icon: Globe, label: "Public" },
  link: { icon: Link2, label: "Link only" },
  private: { icon: Lock, label: "Private" },
};

export function WishlistCard({ wishlist, href, ownerName, showVisibility }: { wishlist: WishlistSummary; href: string; ownerName?: string; showVisibility?: boolean }) {
  const style = OCCASION_STYLE[wishlist.occasionId] ?? OCCASION_STYLE.other;
  const Vis = VIS[wishlist.visibility];
  const images = wishlist.previewImages;
  return (
    <Link href={href} className="group block overflow-hidden rounded-card bg-white shadow-soft transition duration-300 ease-[var(--ease-spring)] hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[16/10] overflow-hidden">
        {wishlist.coverImageUrl ? (
          <ProductImage src={wishlist.coverImageUrl} alt="" className="absolute inset-0" imgClassName="transition duration-700 group-hover:scale-105" />
        ) : images.length > 0 ? (
          <div className="absolute inset-0 grid grid-cols-2 gap-0.5">
            {images.slice(0, 4).map((src, i) => (
              <ProductImage key={i} src={src} alt="" className={cn("h-full", images.length < 3 && "row-span-2", images.length === 3 && i === 0 && "row-span-2")} />
            ))}
          </div>
        ) : (
          <div className={cn("absolute inset-0 grid place-items-center text-6xl", style.bg)}>{style.emoji}</div>
        )}
        <span className={cn("absolute top-3 left-3 rounded-chip px-3 py-1 text-xs font-bold", style.bg, style.fg)}>
          {style.emoji} {occasionLabel(wishlist.occasionId)}
        </span>
        {showVisibility && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-chip bg-white/90 px-2.5 py-1 text-xs font-semibold backdrop-blur">
            <Vis.icon className="size-3" /> {Vis.label}
          </span>
        )}
      </div>
      <div className="p-5">
        {ownerName && <p className="text-xs font-bold tracking-widest text-mute uppercase">{ownerName}</p>}
        <h3 className="font-display text-lg leading-tight font-bold">{wishlist.title}</h3>
        <div className="mt-1 flex items-center gap-3 text-sm text-mute">
          <span>
            {wishlist.itemCount} {wishlist.itemCount === 1 ? "wish" : "wishes"}
          </span>
          {wishlist.eventDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" /> {countdown(wishlist.eventDate)}
            </span>
          )}
        </div>
        {wishlist.targetCents > 0 && (
          <>
            <ChipProgress fundedCents={wishlist.raisedCents} targetCents={wishlist.targetCents} contributors={wishlist.contributorCount} size="sm" className="mt-4" />
            <p className="mt-2 text-xs font-semibold tabular">
              {formatMoney(wishlist.raisedCents)} raised
              <span className="text-mute"> of {formatMoney(wishlist.targetCents)}</span>
              {wishlist.fundedCount > 0 && <span className="text-tomato"> · {wishlist.fundedCount} fulfilled</span>}
            </p>
          </>
        )}
      </div>
    </Link>
  );
}
