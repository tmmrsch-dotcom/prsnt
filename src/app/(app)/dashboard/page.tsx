import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Plus } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { WishlistCard } from "@/components/wishlist-card";
import { ProductImage } from "@/components/product-image";
import { ChipProgress } from "@/components/ui/chip-progress";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { daysUntil, formatDate, timeAgo } from "@/lib/dates";
import { OCCASION_STYLE } from "@/lib/occasions";
import { cn } from "@/lib/cn";
import { Flash } from "@/components/app/flash";
import { maskSummaryForOwner, maskWishlistForOwner, visibleContributions } from "@/lib/surprise";

export const metadata: Metadata = { title: "Home" };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const profile = await requireProfile();
  const store = await getStore();
  const [rawLists, rawContributions] = await Promise.all([store.listWishlistSummaries(profile.id), store.listContributionsForOwner(profile.id, 30)]);
  // Surprise mode: hide what the recipient chose not to see yet.
  const wishlists = rawLists.map(maskSummaryForOwner);
  const contributions = visibleContributions(rawContributions, rawLists).slice(0, 8);
  const surprising = wishlists.filter((w) => w.masked !== "full").length;
  const full = (await Promise.all(wishlists.map((w) => store.getWishlistWithItems({ id: w.id })))).map((w) => (w ? maskWishlistForOwner(w) : null));
  const allItems = full.flatMap((w) => (w ? w.items.map((i) => ({ ...i, wishlistId: w.id, wishlistTitle: w.title })) : []));
  const fulfilled = allItems.filter((i) => i.fundedCents >= i.targetCents);
  const upcoming = wishlists
    .filter((w) => w.eventDate && daysUntil(w.eventDate) >= 0)
    .sort((a, b) => a.eventDate!.localeCompare(b.eventDate!))
    .slice(0, 3);

  const raised = wishlists.reduce((s, w) => s + w.raisedCents, 0);
  const people = wishlists.reduce((s, w) => s + w.contributorCount, 0);
  const sp = await searchParams;

  return (
    <div className="space-y-14">
      {sp.deleted && <Flash message="Wishlist deleted." />}

      {/* Greeting + stats */}
      <section>
        <p className="text-mute">{greeting()},</p>
        <h1 className="font-display text-4xl font-black tracking-tight sm:text-5xl">{profile.displayName.split(" ")[0]}.</h1>
        {surprising > 0 && (
          <p className="mt-4 inline-flex rounded-chip bg-lavender px-4 py-2 text-sm font-semibold text-burgundy">
            🤫 {surprising === 1 ? "1 list is" : `${surprising} lists are`} in surprise mode. Those numbers stay hidden until the big day.
          </p>
        )}
        <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: "raised for you", value: formatMoney(raised), bg: "bg-butter" },
            { label: people === 1 ? "contribution" : "contributions", value: String(people), bg: "bg-lavender" },
            { label: fulfilled.length === 1 ? "wish come true" : "wishes come true", value: String(fulfilled.length), bg: "bg-white" },
          ].map((s) => (
            <div key={s.label} className={cn("rounded-card p-4 sm:p-6", s.bg)}>
              <p className="font-display text-2xl font-black tracking-tight tabular sm:text-4xl">{s.value}</p>
              <p className="mt-1 text-xs font-semibold text-ink/70 sm:text-sm">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Upcoming occasions */}
      {upcoming.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-bold">Coming up</h2>
          <div className="no-scrollbar -mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            {upcoming.map((w) => {
              const d = daysUntil(w.eventDate!);
              const s = OCCASION_STYLE[w.occasionId] ?? OCCASION_STYLE.other;
              return (
                <Link key={w.id} href={`/dashboard/wishlists/${w.id}`} className="flex min-w-[260px] snap-start items-center gap-4 rounded-card bg-white p-4 shadow-soft transition hover:shadow-lift">
                  <div className={cn("grid size-14 shrink-0 place-items-center rounded-2xl text-center leading-none", s.bg, s.fg)}>
                    <div>
                      <p className="font-display text-xl font-black">{d}</p>
                      <p className="text-[10px] font-bold uppercase">{d === 1 ? "day" : "days"}</p>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{w.title}</p>
                    <p className="flex items-center gap-1 text-sm text-mute"><CalendarDays className="size-3.5" /> {formatDate(w.eventDate!, { day: "numeric", month: "short" })}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Wishlists */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="font-display text-xl font-bold">Your wishlists</h2>
          {wishlists.length > 0 && (
            <Link href="/dashboard/wishlists/new" className="text-sm font-semibold underline">New wishlist</Link>
          )}
        </div>
        {wishlists.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon="🎁"
            title="Your first wishlist is waiting"
            body="Birthday, wedding, new home or just because. Start a list and add the things you’d love."
            action={<ButtonLink href="/dashboard/wishlists/new" size="lg"><Plus className="size-5" /> Create a wishlist</ButtonLink>}
          />
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {wishlists.map((w) => (
              <WishlistCard key={w.id} wishlist={w} href={`/dashboard/wishlists/${w.id}`} showVisibility />
            ))}
            <Link href="/dashboard/wishlists/new" className="grid min-h-64 place-items-center rounded-card border-2 border-dashed border-ink/15 text-center transition hover:border-tomato hover:bg-white">
              <div>
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-tomato text-white"><Plus className="size-6" strokeWidth={3} /></span>
                <p className="mt-3 font-display font-bold">New wishlist</p>
              </div>
            </Link>
          </div>
        )}
      </section>

      {/* Your wishes (products added) */}
      {allItems.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-bold">All your wishes</h2>
          <div className="no-scrollbar -mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
            {allItems.map((i) => {
              const done = i.fundedCents >= i.targetCents;
              return (
                <Link key={i.id} href={`/dashboard/wishlists/${i.wishlistId}#item-${i.id}`} className={cn("w-48 shrink-0 snap-start overflow-hidden rounded-card p-2.5 shadow-soft transition hover:shadow-lift", done ? "bg-cobalt text-cream" : "bg-white")}>
                  <ProductImage src={i.product.imageUrl} alt={i.product.title} className="aspect-[4/3] rounded-2xl" />
                  <div className="p-1.5 pt-3">
                    <p className="truncate text-sm font-bold">{i.product.title}</p>
                    <p className={cn("truncate text-xs", done ? "text-cream/70" : "text-mute")}>{i.wishlistTitle}</p>
                    {done ? (
                      <Badge tone="butter" className="mt-2">Wish come true!</Badge>
                    ) : (
                      <>
                        <ChipProgress fundedCents={i.fundedCents} targetCents={i.targetCents} contributors={i.contributorCount} size="sm" className="mt-2" />
                        <p className="mt-1.5 text-xs font-semibold tabular">{formatMoney(i.fundedCents)} <span className="text-mute">of {formatMoney(i.targetCents)}</span></p>
                      </>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 [&>*]:min-w-0">
        {/* Contributions received */}
        <section>
          <div className="flex items-end justify-between">
            <h2 className="font-display text-xl font-bold">Contributions received</h2>
            {contributions.length > 0 && <Link href="/notifications" className="text-sm font-semibold underline">All activity</Link>}
          </div>
          {contributions.length === 0 ? (
            <EmptyState className="mt-4 py-10" title="No contributions yet" body="Share a wishlist and this is where the love shows up." />
          ) : (
            <ul className="mt-4 divide-y divide-ink/5 overflow-hidden rounded-card bg-white shadow-soft">
              {contributions.map((c) => (
                <li key={c.id} className="flex gap-3 p-4">
                  <Avatar name={c.contributorName ?? "Anonymous"} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px]">
                      <b>{c.contributorName ?? "Someone anonymous"}</b> chipped in <b className="text-tomato">{formatMoney(c.amountCents)}</b>
                    </p>
                    <p className="truncate text-sm text-mute">for {c.itemTitle} · {timeAgo(c.confirmedAt ?? c.createdAt)}</p>
                    {c.message && <p className="mt-2 rounded-2xl rounded-tl-sm bg-cream px-3 py-2 text-sm">“{c.message}”</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Fully funded gifts */}
        <section>
          <h2 className="font-display text-xl font-bold">Fully funded gifts</h2>
          {fulfilled.length === 0 ? (
            <EmptyState className="mt-4 py-10" title="Nothing fully funded yet" body="When friends complete a wish, it lands here with a little celebration." />
          ) : (
            <ul className="mt-4 space-y-3">
              {fulfilled.map((i) => (
                <li key={i.id}>
                  <Link href={`/w/${full.find((w) => w?.id === i.wishlistId)?.slug}/fulfilled/${i.id}`} className="group flex items-center gap-4 rounded-card bg-cobalt p-3 pr-5 text-cream transition hover:brightness-110">
                    <ProductImage src={i.product.imageUrl} alt="" className="size-16 shrink-0 rounded-2xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{i.product.title}</p>
                      <p className="text-sm text-cream/70">{i.contributorCount} people · {formatMoney(i.targetCents)}</p>
                    </div>
                    <Badge tone="butter">Wish come true!</Badge>
                    <ArrowUpRight className="size-5 opacity-60 transition group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
