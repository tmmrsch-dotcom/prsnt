import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { paymentMode } from "@/lib/config";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { ProductImage } from "@/components/product-image";
import { SiteFooter } from "@/components/layout/site-footer";
import { PublicWishlist, type PublicItem } from "@/components/public/public-wishlist";
import { formatMoney } from "@/lib/money";
import { countdown, formatDate } from "@/lib/dates";
import { OCCASION_STYLE, occasionLabel } from "@/lib/occasions";
import { cn } from "@/lib/cn";
import { requestOrigin } from "@/lib/url";
import type { WishlistWithItems } from "@/lib/data/types";
import { maskWishlistForOwner, ownerView } from "@/lib/surprise";
import { movedNotes, shortfallNoteForGivers } from "@/lib/settlement";
import { getTheme } from "@/lib/themes";

async function load(slug: string): Promise<WishlistWithItems | null> {
  const w = await (await getStore()).getWishlistWithItems({ slug });
  if (!w) return null;
  if (w.visibility === "private") {
    const viewer = await getCurrentProfile();
    if (viewer?.id !== w.ownerId) return null;
  }
  return w;
}

export async function generateMetadata({ params }: PageProps<"/w/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const w = await load(slug);
  if (!w) return { title: "Wishlist not found" };
  const description = w.description ?? `${w.owner.displayName}’s wishlist on PRSNT. Chip in for something they’d love.`;
  return {
    title: w.title,
    description,
    robots: w.visibility === "public" ? undefined : { index: false },
    openGraph: { title: `${w.title} 🎁`, description, images: w.coverImageUrl ?? w.items[0]?.product.imageUrl ?? undefined },
  };
}

/** Stripe fallback: confirm a returning payment if the webhook hasn't landed yet. */
async function confirmReturningPayment(sessionId: string | undefined) {
  if (!sessionId || paymentMode() !== "stripe") return;
  try {
    const { stripe } = await import("@/lib/payments/stripe");
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    const id = session.metadata?.contribution_id;
    if (id && session.payment_status === "paid") await (await getStore()).confirmContribution(id, String(session.payment_intent ?? session.id));
  } catch (err) {
    console.error("[payments] could not verify returning session", err);
  }
}

export default async function PublicWishlistPage({ params, searchParams }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  await confirmReturningPayment(typeof sp.session_id === "string" ? sp.session_id : undefined);

  const loaded = await load(slug);
  if (!loaded) notFound();
  const viewer = await getCurrentProfile();
  const isOwner = viewer?.id === loaded.ownerId;
  // The recipient never gets the surprise spoiled, not even on the public page.
  const view = isOwner ? ownerView(loaded) : "full";
  const wishlist = isOwner ? maskWishlistForOwner(loaded) : loaded;
  const store = await getStore();
  const supporters = view === "full" ? await store.listSupporters(wishlist.items.map((i) => i.id)) : [];
  const notes = wishlist.settlement ? movedNotes(wishlist.settlement) : {};
  const theme = getTheme(wishlist.theme);

  const items: PublicItem[] = wishlist.items.map((i) => {
    const own = supporters.filter((s) => s.wishlistItemId === i.id);
    return {
      ...i,
      segments: own.map((s) => s.amountCents).reverse(),
      supporters: own.slice(0, 5).map((s) => ({ id: s.id, name: s.name })),
      movedNote: notes[i.id] ?? null,
    };
  });

  const raised = wishlist.items.reduce((s, i) => s + i.fundedCents, 0);
  const friends = new Set(supporters.map((s) => s.name ?? s.id)).size;
  const style = OCCASION_STYLE[wishlist.occasionId] ?? OCCASION_STYLE.other;
  const firstName = wishlist.owner.displayName.split(/\s|&/)[0] || wishlist.owner.displayName;
  const paidId = typeof sp.paid === "string" ? sp.paid : undefined;

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="PRSNT home"><Logo className="h-[22px]" /></Link>
        <div className="flex items-center gap-1">
          <Link href="/#how" className="hidden px-4 text-sm font-semibold hover:text-tomato sm:block">How it works</Link>
          {isOwner ? (
            <ButtonLink href={`/dashboard/wishlists/${wishlist.id}`} variant="outline" size="sm"><Pencil className="size-4" /> Edit list</ButtonLink>
          ) : (
            <ButtonLink href="/signup" variant="outline" size="sm">Make your own list</ButtonLink>
          )}
        </div>
      </header>

      {isOwner && (
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="rounded-2xl bg-lavender px-4 py-3 text-sm font-medium text-burgundy">
            {view === "full"
              ? `This is how friends see your wishlist${wishlist.visibility === "private" ? " (it’s private now, so only you can open it)" : ""}.`
              : view === "hidden"
                ? "Surprise mode is on 🤫 Friends see the progress, you’ll see it all on the big day."
                : "Half-open mode: you see which wishes are complete, not who chipped in or how much."}
          </p>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        {/* Hero */}
        <section className={cn("pt-8 pb-10 sm:pt-12", theme.id !== "classic" && cn("-mx-5 mt-4 px-5 sm:mx-0 sm:rounded-[32px] sm:px-10", theme.heroClass))}>
          {wishlist.coverImageUrl && (
            <div className="relative -mx-5 mb-8 h-40 overflow-hidden sm:mx-0 sm:h-64 sm:rounded-[32px]">
              <ProductImage src={wishlist.coverImageUrl} alt="" className="absolute inset-0 bg-butter" />
            </div>
          )}
          <div className={cn("flex items-center gap-4", wishlist.coverImageUrl && "-mt-20 sm:-mt-24")}>
            <Avatar name={wishlist.owner.displayName} src={wishlist.owner.avatarUrl} className={cn("relative size-[72px] text-xl ring-[3px] ring-offset-4", theme.id === "wedding" ? "ring-butter ring-offset-burgundy" : "ring-ink ring-offset-cream")} />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className={cn("rounded-chip px-3 py-1 text-xs font-bold", style.bg, style.fg)}>{style.emoji} {occasionLabel(wishlist.occasionId)}</span>
            {wishlist.eventDate && (
              <span className="rounded-chip bg-butter px-3 py-1 text-xs font-bold">
                {formatDate(wishlist.eventDate, { day: "numeric", month: "long" })} · {countdown(wishlist.eventDate)}
              </span>
            )}
          </div>
          <p className={cn("mt-4 text-sm font-bold tracking-widest uppercase", theme.id === "wedding" ? "text-cream/70" : "text-mute")}>{wishlist.owner.displayName}</p>
          <h1 className="mt-1 max-w-4xl font-display text-[clamp(2.25rem,6vw,4.5rem)] leading-[0.98] font-black tracking-[-0.04em]">{wishlist.title}</h1>
          <p className={cn("mt-3 font-display text-lg font-bold", theme.id === "wedding" ? "text-butter" : "text-tomato")}>{theme.tagline(firstName)}</p>
          {wishlist.description && <p className={cn("mt-4 max-w-2xl text-lg", theme.id === "wedding" ? "text-cream/85" : "text-ink/75")}>{wishlist.description}</p>}

          <dl className="mt-8 flex gap-8 sm:gap-12">
            {(view === "full"
              ? [
                  [String(wishlist.items.length), wishlist.items.length === 1 ? "wish" : "wishes"],
                  [String(friends), friends === 1 ? "friend chipped in" : "friends chipped in"],
                  [formatMoney(raised), "raised together"],
                ]
              : [[String(wishlist.items.length), wishlist.items.length === 1 ? "wish" : "wishes"]]
            ).map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-2xl font-black tracking-tight tabular sm:text-3xl">{v}</dd>
                <dd className={cn("text-xs font-semibold sm:text-sm", theme.id === "wedding" ? "text-cream/70" : "text-mute")}>{l}</dd>
              </div>
            ))}
          </dl>
        </section>

        {wishlist.thankYouMessage && (
          <section className="mb-10 rounded-[32px] bg-tomato p-7 text-cream sm:p-10">
            <p className="text-xs font-bold tracking-widest uppercase opacity-80">A thank-you from {firstName}</p>
            <blockquote className="mt-3 font-display text-2xl leading-snug font-bold sm:text-3xl">“{wishlist.thankYouMessage}”</blockquote>
          </section>
        )}

        {wishlist.settledAt && (
          <p className="mb-6 rounded-2xl bg-butter px-4 py-3 text-sm font-semibold">
            🎉 Gift day has happened{wishlist.settlement?.bought.length ? `: ${wishlist.settlement.bought.length} ${wishlist.settlement.bought.length === 1 ? "wish" : "wishes"} came true` : ""}. Chipping in is closed. Thank you, everyone!
          </p>
        )}

        <hr className="border-t-2 border-ink" />

        <PublicWishlist
          items={items}
          ownerFirstName={firstName}
          isOwner={isOwner}
          wishlistSlug={wishlist.slug}
          paymentIsDemo={paymentMode() === "demo"}
          viewerName={viewer?.displayName ?? null}
          shareUrl={`${await requestOrigin()}/w/${wishlist.slug}`}
          wishlistTitle={wishlist.title}
          returnedPaymentId={paidId}
          closed={!!wishlist.settledAt}
          hideProgress={view === "hidden"}
          giftDateLabel={wishlist.eventDate ? formatDate(wishlist.eventDate, { day: "numeric", month: "long" }) : null}
          shortfallNote={shortfallNoteForGivers(wishlist.shortfallRule, firstName)}
        />

        {/* Messages */}
        {supporters.some((s) => s.message) && (
          <section className="mt-20">
            <h2 className="font-display text-2xl font-bold">Love notes for {firstName}</h2>
            <div className="mt-6 columns-1 gap-4 sm:columns-2 lg:columns-3">
              {supporters
                .filter((s, i, all) => s.message && all.findIndex((o) => o.message === s.message) === i)
                .slice(0, 9)
                .map((s, i) => (
                  <figure key={s.id} className={cn("mb-4 break-inside-avoid rounded-card p-5", ["bg-white", "bg-butter", "bg-lavender", "bg-white"][i % 4])}>
                    <blockquote className="text-[15px]">“{s.message}”</blockquote>
                    <figcaption className="mt-3 text-sm font-bold">{s.name ?? "Anonymous"}</figcaption>
                  </figure>
                ))}
            </div>
          </section>
        )}

        {!isOwner && (
          <section className="mt-20 rounded-[32px] bg-ink p-8 text-cream sm:p-12">
            <p className="font-display text-3xl leading-tight font-black sm:text-4xl">Got a wish of your own?</p>
            <p className="mt-3 max-w-md text-cream/70">Make a wishlist in two minutes and let the people who love you make it happen.</p>
            <ButtonLink href="/signup" size="lg" className="mt-6">Make your own list</ButtonLink>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
