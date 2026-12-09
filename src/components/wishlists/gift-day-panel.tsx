"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarHeart, Gift, HandCoins, Heart, PiggyBank, RotateCcw, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { reopenAction, settleNowAction, thankYouAction, verifyPayoutDemoAction } from "@/app/actions/giftday";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import type { Settlement, Wishlist } from "@/lib/data/types";
import { LEFTOVER_RULES, SHORTFALL_RULES } from "@/lib/settlement";
import { countdown, formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/cn";

type PanelWishlist = Pick<
  Wishlist,
  "id" | "eventDate" | "settledAt" | "settlement" | "creditCents" | "shortfallRule" | "leftoverRule" | "delivery" | "giftWrap" | "thankYouMessage" | "surpriseMode"
>;

/**
 * Gift day, from the recipient's side: what will happen (in words, or with
 * the real numbers when nothing is a surprise), the button to run it, and
 * afterwards the outcome and a thank-you for everyone.
 */
export function GiftDayPanel({
  wishlist: w,
  preview,
  canSettleNow,
  demo,
  payoutNeeded,
}: {
  wishlist: PanelWishlist;
  preview: Settlement | null;
  canSettleNow: boolean;
  demo: boolean;
  payoutNeeded: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [thanks, setThanks] = useState(w.thankYouMessage ?? "");
  const day = w.eventDate ? formatDate(w.eventDate, { day: "numeric", month: "long" }) : null;
  const shortfall = SHORTFALL_RULES.find((r) => r.id === w.shortfallRule)!;
  const leftover = LEFTOVER_RULES.find((r) => r.id === w.leftoverRule)!;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okMessage: string) =>
    start(async () => {
      const res = await fn();
      toast(res.ok ? okMessage : res.error ?? "Something went wrong", res.ok ? "success" : "error");
      if (res.ok) {
        setConfirm(false);
        router.refresh();
      }
    });

  return (
    <section id="gift-day" className="mt-14 scroll-mt-24">
      <h2 className="flex items-center gap-2 font-display text-2xl font-bold"><CalendarHeart className="size-6" /> Gift day</h2>

      {payoutNeeded && (
        <div className="mt-4 flex flex-col gap-3 rounded-card bg-lavender p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold text-burgundy">Someone chipped in. Get ready to receive it 💌</p>
            <p className="mt-0.5 text-sm text-ink/70">
              A one-time check of your name and bank account, done by our payment partner Mollie. We only ask now that there’s money coming your way.
            </p>
          </div>
          {demo ? (
            <Button size="sm" variant="dark" loading={pending} onClick={() => run(verifyPayoutDemoAction, "Verified. You’re all set!")}>
              <ShieldCheck className="size-4" /> Verify (demo)
            </Button>
          ) : (
            <p className="text-sm font-semibold">You’ll get an email from Mollie.</p>
          )}
        </div>
      )}

      {!w.settledAt ? (
        <div className="mt-4 rounded-card bg-white p-5 shadow-soft sm:p-7">
          <p className="font-semibold">
            {day ? <>On <b>{day}</b> ({countdown(w.eventDate!)}) PRSNT takes care of it:</> : "This list has no date. Close the round whenever you like, and PRSNT takes care of it:"}
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            <Rule icon={Sparkles} title="Complete wishes are yours" body={w.delivery === "on_date" ? `Ordered for you and delivered on the day${w.giftWrap ? ", gift-wrapped" : ""}.` : `The money is released to you, with a one-click link to the shop${w.giftWrap ? " (gift wrap included)" : ""}.`} />
            <Rule icon={HandCoins} title={`Not complete? ${shortfall.label}.`} body={shortfall.body} />
            <Rule icon={PiggyBank} title={`Money left over? ${leftover.label}.`} body={leftover.body} />
            {w.creditCents > 0 && <Rule icon={Gift} title={`${formatMoney(w.creditCents)} credit from last time`} body="It’s added to the pot on gift day." />}
          </ul>

          {preview && (preview.bought.length > 0 || preview.moved.length > 0) && (
            <div className="mt-5 rounded-2xl bg-cream p-4 text-sm">
              <p className="font-bold">If gift day were today</p>
              <SettlementList s={preview} />
            </div>
          )}

          <p className="mt-5 text-xs text-mute">You can change these rules under Edit, any time before the day.</p>

          {canSettleNow && (
            <div className="mt-5 border-t border-ink/10 pt-5">
              {!confirm ? (
                <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
                  <CalendarHeart className="size-4" /> {demo && day ? "Run gift day now (demo)" : "Close this round"}
                </Button>
              ) : (
                <div className="rounded-2xl bg-butter/60 p-4">
                  <p className="text-sm font-semibold">Run gift day now? Chipping in closes and the surprise is revealed.</p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" loading={pending} onClick={() => run(() => settleNowAction(w.id), "Happy gift day! 🎉")}>Yes, it’s gift day</Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Not yet</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 rounded-card bg-cobalt p-5 text-cream sm:p-7">
          <p className="font-display text-xl font-black">It happened! 🎉</p>
          {w.settlement && <SettlementList s={w.settlement} dark />}
          {w.delivery === "on_date" && (
            <p className="mt-4 flex items-center gap-2 text-sm text-cream/80"><Truck className="size-4" /> Delivery {day ? `on ${day}` : ""}{w.giftWrap ? ", gift-wrapped" : ""}: our partner handles it (simulated for now).</p>
          )}

          <div className="mt-6 rounded-2xl bg-white p-4 text-ink">
            <p className="flex items-center gap-2 font-bold"><Heart className="size-4 text-tomato" /> Say thank you to everyone</p>
            <p className="mt-0.5 text-sm text-mute">Shown at the top of your wishlist for everyone who chipped in.</p>
            <Textarea value={thanks} onChange={(e) => setThanks(e.target.value)} maxLength={600} placeholder="You lot are the best. I’m already using it every day!" className="mt-3 min-h-20" aria-label="Thank-you message" />
            <Button size="sm" className="mt-3" loading={pending} onClick={() => run(() => thankYouAction(w.id, thanks), "Thank-you posted 💛")}>
              {w.thankYouMessage ? "Update thank-you" : "Post thank-you"}
            </Button>
          </div>

          <button onClick={() => run(() => reopenAction(w.id), "New round started")} disabled={pending} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-cream/80 underline hover:text-cream">
            <RotateCcw className="size-4" /> Start a new round on this list
          </button>
        </div>
      )}
    </section>
  );
}

function Rule({ icon: Icon, title, body }: { icon: typeof Gift; title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-butter"><Icon className="size-4" /></span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-mute">{body}</span>
      </span>
    </li>
  );
}

function SettlementList({ s, dark }: { s: Settlement; dark?: boolean }) {
  const muted = dark ? "text-cream/75" : "text-mute";
  const lines: { key: string; text: React.ReactNode }[] = [
    ...s.bought.map((b) => ({
      key: `b${b.itemId}`,
      text: <>✨ <b>{b.title}</b>{b.fromPoolCents > 0 && <span className={muted}> · completed with {formatMoney(b.fromPoolCents)} from the pot</span>}</>,
    })),
    ...s.topUps.map((t) => ({ key: `t${t.itemId}`, text: <>💪 <b>{t.title}</b><span className={muted}> · you add {formatMoney(t.missingCents)}</span></> })),
    ...s.refunds.map((r) => ({ key: `r${r.itemId}`, text: <>↩️ <b>{r.title}</b><span className={muted}> · {formatMoney(r.amountCents)} back to {r.contributionCount} {r.contributionCount === 1 ? "person" : "people"}</span></> })),
    ...(s.giftCardCents > 0 ? [{ key: "gc", text: <>🎟️ Gift card worth <b>{formatMoney(s.giftCardCents)}</b></> }] : []),
    ...(s.charityCents > 0 ? [{ key: "ch", text: <>🌍 <b>{formatMoney(s.charityCents)}</b> to charity, in your name</> }] : []),
    ...(s.creditCents > 0 ? [{ key: "cr", text: <>🐷 <b>{formatMoney(s.creditCents)}</b> saved for your next wish</> }] : []),
  ];
  if (!lines.length) return <p className={cn("mt-2 text-sm", muted)}>Nothing to settle yet.</p>;
  return (
    <ul className="mt-3 space-y-1.5 text-sm">
      {lines.map((l) => <li key={l.key}>{l.text}</li>)}
    </ul>
  );
}
