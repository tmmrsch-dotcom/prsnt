import Link from "next/link";
import { ArrowRight, Gift, Heart, Link2, PackageCheck, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ButtonLink } from "@/components/ui/button";
import { HeroVisual } from "@/components/marketing/hero-visual";
import { GiveTogether } from "@/components/marketing/give-together";
import { Reveal } from "@/components/marketing/reveal";
import { WishlistCard } from "@/components/wishlist-card";
import { getStore } from "@/lib/data";
import type { WishlistSummary } from "@/lib/data/types";

const EXAMPLE_USERS = ["emma", "samandnoor", "lucas"];

async function exampleWishlists() {
  const store = await getStore();
  const out: { wishlist: WishlistSummary; owner: string }[] = [];
  for (const username of EXAMPLE_USERS) {
    const p = await store.getProfileByUsername(username);
    if (!p) continue;
    const lists = await store.listPublicWishlistSummaries(p.id);
    if (lists[0]) out.push({ wishlist: lists[0], owner: p.displayName });
  }
  return out;
}

const STEPS = [
  {
    n: "01",
    title: "Create your wishlist",
    body: "Birthday, wedding, new home or just because. Add anything from any webshop with a link and a price.",
    icon: Gift,
    bg: "bg-butter",
  },
  {
    n: "02",
    title: "Share it with friends",
    body: "One link. Drop it in the family group chat and everyone sees exactly what you'd love.",
    icon: Link2,
    bg: "bg-lavender",
  },
  {
    n: "03",
    title: "Give together",
    body: "Friends chip in €5, €25 or whatever feels right. Every contribution brings a bigger wish closer.",
    icon: Heart,
    bg: "bg-orange",
  },
  {
    n: "04",
    title: "Make wishes happen",
    body: "When a wish is fully funded, PRSNT takes care of the rest. No awkward bank transfers, no spreadsheets.",
    icon: PackageCheck,
    bg: "bg-cobalt text-cream",
  },
];

const STORIES = [
  {
    quote: "Thirty people, one espresso machine. Every morning I think of all of them.",
    name: "Noor",
    detail: "Wedding wishlist, Utrecht",
    bg: "bg-butter",
  },
  {
    quote: "My mum used to collect cash in an envelope. Now she just sends the PRSNT link.",
    name: "Daan",
    detail: "Birthday wishlist, Rotterdam",
    bg: "bg-lavender",
  },
  {
    quote: "I gave €10 and still felt part of something big. That's the magic.",
    name: "Sophie",
    detail: "Contributor, Antwerp",
    bg: "bg-white",
  },
];

export default async function Home() {
  const examples = await exampleWishlists();

  return (
    <>
      <SiteHeader />
      <main className="overflow-x-clip">
        {/* ------------------------------------------------ Hero */}
        <section className="relative">
          <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 pt-10 pb-24 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20 lg:pb-32">
            <div>
              <Reveal>
                <p className="inline-flex items-center gap-2 rounded-chip bg-white px-3 py-1.5 text-sm font-semibold shadow-soft">
                  <span className="size-2 rounded-full bg-tomato" /> A little from everyone. A lot for someone.
                </p>
              </Reveal>
              <Reveal delay={0.05}>
                <h1 className="mt-6 font-display text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] font-black tracking-[-0.04em]">
                  Make someone’s <span className="text-tomato">wish</span> come true.
                </h1>
              </Reveal>
              <Reveal delay={0.12}>
                <p className="mt-6 max-w-xl text-lg text-ink/75 sm:text-xl">
                  Create your wishlist, share it with the people you love and make bigger wishes possible together.
                </p>
              </Reveal>
              <Reveal delay={0.18}>
                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <ButtonLink href="/signup" size="lg">
                    Create your wishlist <ArrowRight className="size-5" />
                  </ButtonLink>
                  <ButtonLink href="/#how" size="lg" variant="outline">
                    Discover how it works
                  </ButtonLink>
                </div>
                <p className="mt-5 text-sm text-mute">Free to create. Works with any webshop.</p>
              </Reveal>
            </div>
            <HeroVisual />
          </div>
        </section>

        {/* ------------------------------------------------ Marquee */}
        <section aria-hidden className="border-y-2 border-ink bg-tomato py-4 text-cream">
          <div className="flex w-max animate-[marquee_30s_linear_infinite] gap-10 font-display text-2xl font-black whitespace-nowrap sm:text-3xl">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k} className="flex gap-10">
                {["More than a present", "●", "Give a little. Make a moment", "●", "Wishes worth sharing", "●", "A little from everyone. A lot for someone", "●"].map((t, i) => (
                  <span key={i} className={t === "●" ? "text-butter" : ""}>{t}</span>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------ How it works */}
        <section id="how" className="scroll-mt-20 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal>
              <p className="text-sm font-bold tracking-widest text-tomato uppercase">How PRSNT works</p>
              <h2 className="mt-3 max-w-3xl font-display text-4xl leading-[1.02] font-black tracking-tight sm:text-6xl">
                Four steps from wish to unwrapped.
              </h2>
            </Reveal>
            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <Reveal key={s.n} delay={i * 0.08}>
                  <div className={`flex h-full flex-col rounded-card p-7 ${s.bg}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-5xl font-black opacity-90">{s.n}</span>
                      <s.icon className="size-7" strokeWidth={2} />
                    </div>
                    <h3 className="mt-10 font-display text-2xl leading-tight font-bold">{s.title}</h3>
                    <p className="mt-3 opacity-80">{s.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Create + share */}
        <section className="bg-white py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
            <Reveal>
              <p className="text-sm font-bold tracking-widest text-cobalt uppercase">Create & share</p>
              <h2 className="mt-3 font-display text-4xl leading-[1.02] font-black tracking-tight sm:text-5xl">
                Any shop. Any wish. One link.
              </h2>
              <p className="mt-5 max-w-lg text-lg text-ink/75">
                Paste a link from bol, Coolblue, fonQ, Amazon or the tiny ceramic studio you love. Add a price and a photo and it’s on your list. Then
                share it on WhatsApp, Instagram or by email.
              </p>
              <ul className="mt-8 space-y-3 font-medium">
                {["Lists for every occasion, or one that’s always on", "Public, private or link-only: you decide", "Looks beautiful on every phone"].map((t) => (
                  <li key={t} className="flex items-center gap-3">
                    <span className="grid size-6 place-items-center rounded-full bg-cobalt text-xs text-white">✓</span>
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="relative mx-auto max-w-sm">
                <div className="rounded-[36px] border-[10px] border-ink bg-[#E9F7E4] p-4 shadow-lift">
                  <p className="text-center text-xs font-semibold text-ink/50">Family 💛 · 14 members</p>
                  <div className="mt-4 space-y-3">
                    <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-white px-4 py-2 text-sm shadow-sm">Wat wil je eigenlijk voor je verjaardag?</div>
                    <div className="ml-auto max-w-[85%] overflow-hidden rounded-2xl rounded-tr-sm bg-[#D9FDD3] text-sm shadow-sm">
                      <div className="bg-tomato px-4 py-5 text-cream">
                        <p className="font-display text-lg leading-tight font-bold">Emma turns 30</p>
                        <p className="mt-1 text-xs opacity-80">5 wishes · €425 raised for the big one</p>
                      </div>
                      <p className="px-4 pt-2 text-xs text-cobalt underline">prsnt.app/w/emma-turns-30</p>
                      <p className="px-4 pt-1 pb-2">Hier staat alles op! 🎁</p>
                    </div>
                    <div className="max-w-[70%] rounded-2xl rounded-tl-sm bg-white px-4 py-2 text-sm shadow-sm">Top, ik doe €25 mee voor de stoel!</div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------ Give together */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
            <Reveal className="lg:order-2">
              <p className="text-sm font-bold tracking-widest text-tomato uppercase">Give together</p>
              <h2 className="mt-3 font-display text-4xl leading-[1.02] font-black tracking-tight sm:text-5xl">
                €800 is a lot. <br />
                <span className="text-cobalt">€25 from 32 people isn’t.</span>
              </h2>
              <p className="mt-5 max-w-lg text-lg text-ink/75">
                Everyone gives what feels right, and the progress bar fills chip by chip. Each colour is someone who cares. Try it.
              </p>
            </Reveal>
            <Reveal delay={0.1} className="lg:order-1">
              <GiveTogether />
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------ Make wishes happen */}
        <section className="bg-cobalt py-24 text-cream sm:py-32">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal>
              <p className="text-sm font-bold tracking-widest text-butter uppercase">Make wishes happen</p>
              <h2 className="mt-3 max-w-4xl font-display text-4xl leading-[1.02] font-black tracking-tight sm:text-6xl">
                Fully funded? We take it from there.
              </h2>
            </Reveal>
            <div className="mt-14 grid gap-4 md:grid-cols-3">
              {[
                { t: "Wish fulfilled", b: "Everyone who chipped in gets to share the moment. The owner gets a celebration worth remembering.", e: "🎉" },
                { t: "Ordered for you", b: "No collecting money, no awkward transfers. PRSNT handles the purchase with the shop.", e: "📦" },
                { t: "Prices that move", b: "If the price drops, the goal drops too. If it rises, everyone sees it, clearly.", e: "📉" },
              ].map((f, i) => (
                <Reveal key={f.t} delay={i * 0.08}>
                  <div className="h-full rounded-card bg-white/10 p-7 ring-1 ring-white/15">
                    <span className="text-3xl">{f.e}</span>
                    <h3 className="mt-6 font-display text-xl font-bold">{f.t}</h3>
                    <p className="mt-2 text-cream/75">{f.b}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Examples */}
        <section id="examples" className="scroll-mt-20 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <div>
                  <p className="text-sm font-bold tracking-widest text-tomato uppercase">Example wishlists</p>
                  <h2 className="mt-3 font-display text-4xl leading-[1.02] font-black tracking-tight sm:text-5xl">Have a look around.</h2>
                </div>
                <p className="max-w-sm text-mute">These are live. Open one and try chipping in: payments here are demo payments.</p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {examples.map(({ wishlist, owner }, i) => (
                <Reveal key={wishlist.id} delay={i * 0.08}>
                  <WishlistCard wishlist={wishlist} href={`/w/${wishlist.slug}`} ownerName={owner} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Social proof */}
        <section id="stories" className="scroll-mt-20 bg-oat/60 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal>
              <div className="grid gap-10 border-b-2 border-ink/10 pb-14 sm:grid-cols-3">
                {[
                  ["€1.2M", "given together"],
                  ["38,000", "wishes fulfilled"],
                  ["11", "people per wish, on average"],
                ].map(([n, l]) => (
                  <div key={l}>
                    <p className="font-display text-5xl font-black tracking-tight sm:text-6xl">{n}</p>
                    <p className="mt-2 text-mute">{l}</p>
                  </div>
                ))}
              </div>
            </Reveal>
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {STORIES.map((s, i) => (
                <Reveal key={s.name} delay={i * 0.08}>
                  <figure className={`flex h-full flex-col justify-between rounded-card p-7 ${s.bg}`}>
                    <blockquote className="font-display text-xl leading-snug font-bold">“{s.quote}”</blockquote>
                    <figcaption className="mt-8 text-sm">
                      <b>{s.name}</b> <span className="text-mute">· {s.detail}</span>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-xs text-mute">Illustrative figures and stories for the PRSNT concept.</p>
          </div>
        </section>

        {/* ------------------------------------------------ Final CTA */}
        <section className="px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[40px] bg-tomato px-6 py-20 text-center text-cream sm:px-16">
              <span className="absolute -top-10 -left-10 size-40 rounded-full bg-butter" />
              <span className="absolute -right-8 -bottom-12 size-48 rounded-full bg-burgundy" />
              <span className="absolute top-10 right-24 size-8 rounded-full bg-cobalt" />
              <div className="relative">
                <Sparkles className="mx-auto size-8" />
                <h2 className="mx-auto mt-6 max-w-3xl font-display text-4xl leading-[1] font-black tracking-tight sm:text-6xl">
                  What would you wish for?
                </h2>
                <p className="mx-auto mt-5 max-w-lg text-lg text-cream/85">Your first wishlist takes about two minutes. Your friends will take it from there.</p>
                <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                  <ButtonLink href="/signup" size="lg" variant="butter">
                    Create your wishlist <ArrowRight className="size-5" />
                  </ButtonLink>
                  <ButtonLink href="/w/emma-turns-30" size="lg" variant="outline" className="border-cream text-cream hover:bg-cream hover:text-tomato">
                    See an example
                  </ButtonLink>
                </div>
              </div>
            </div>
          </Reveal>
          <p className="mt-8 text-center text-sm text-mute">
            Already have an account? <Link href="/login" className="font-semibold text-ink underline">Log in</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
