import type { LeftoverRule, Settlement, ShortfallRule, Wishlist } from "./data/types";

/**
 * GIFT DAY — what happens with the money once the big day arrives.
 *
 * Pure function: given the wishes and the recipient's two rules, decide
 * what gets bought, what moves where, and what's left over. The same plan is
 * shown as a preview in the editor and executed by store.settleWishlist()
 * (manually by the recipient, or automatically by /api/cron/gift-day).
 *
 * Shortfall rules (wishes that didn't fill up):
 *   cheaper_wish (default)  all money on unfinished wishes goes into one pot and
 *                           buys the most expensive wish(es) that pot can cover
 *   gift_card               the pot becomes a gift card
 *   top_up                  the recipient pays the difference themselves
 *   refund                  givers get their money back (last resort)
 *
 * Leftover rules (pot money nothing could use, overflow after a price drop,
 * credit from a previous round):
 *   next_wish (default)     kept as credit for the next wish
 *   gift_card / charity
 *
 * Nobody is ever charged a fee on money that isn't used.
 */

export interface SettleItem {
  id: string;
  title: string;
  targetCents: number;
  fundedCents: number;
  contributorCount: number;
  status: string;
}

export const SHORTFALL_RULES: { id: ShortfallRule; label: string; body: string }[] = [
  { id: "cheaper_wish", label: "Move it to a cheaper wish", body: "Money on unfinished wishes is pooled and buys the next best wish it can cover." },
  { id: "gift_card", label: "Turn it into a gift card", body: "You get a gift card for the shop, worth every euro." },
  { id: "top_up", label: "I’ll add the rest myself", body: "You pay the difference and still get the exact wish." },
  { id: "refund", label: "Give it back", body: "Everyone gets their money back. Nobody pays a fee." },
];

export const LEFTOVER_RULES: { id: LeftoverRule; label: string; body: string }[] = [
  { id: "next_wish", label: "Save it for my next wish", body: "It stays on your list as credit." },
  { id: "gift_card", label: "Gift card", body: "Turned into a gift card for you." },
  { id: "charity", label: "Give it to charity", body: "Donated in your name, with a note to your friends." },
];

const isDone = (i: SettleItem) => i.fundedCents >= i.targetCents && i.targetCents > 0;

export function planSettlement(
  items: SettleItem[],
  rules: Pick<Wishlist, "shortfallRule" | "leftoverRule" | "creditCents">,
): Settlement {
  const live = items.filter((i) => i.status !== "archived");
  const out: Settlement = {
    bought: [],
    topUps: [],
    moved: [],
    refunds: [],
    giftCardCents: 0,
    charityCents: 0,
    creditCents: 0,
    shortfallRule: rules.shortfallRule,
    leftoverRule: rules.leftoverRule,
  };

  // 1. Finished wishes are bought. A price drop can leave a little extra.
  let leftover = Math.max(0, rules.creditCents);
  for (const i of live.filter(isDone)) {
    out.bought.push({ itemId: i.id, title: i.title, targetCents: i.targetCents, fromPoolCents: 0 });
    leftover += i.fundedCents - i.targetCents;
  }

  // 2. Unfinished wishes that did receive money.
  const partial = live.filter((i) => !isDone(i) && i.fundedCents > 0 && i.status === "open");
  const partialTotal = partial.reduce((s, i) => s + i.fundedCents, 0);

  switch (rules.shortfallRule) {
    case "cheaper_wish": {
      let pot = partialTotal + leftover;
      leftover = 0;
      for (const i of partial) out.moved.push({ itemId: i.id, title: i.title, amountCents: i.fundedCents });
      // Most expensive wish that fits first: it's the one they'd miss most.
      const candidates = live.filter((i) => !isDone(i) && i.status === "open").sort((a, b) => b.targetCents - a.targetCents);
      for (const c of candidates) {
        if (c.targetCents <= pot) {
          pot -= c.targetCents;
          out.bought.push({ itemId: c.id, title: c.title, targetCents: c.targetCents, fromPoolCents: c.targetCents - c.fundedCents });
          out.moved = out.moved.filter((m) => m.itemId !== c.id);
        }
      }
      leftover = pot;
      break;
    }
    case "gift_card":
      out.giftCardCents += partialTotal;
      for (const i of partial) out.moved.push({ itemId: i.id, title: i.title, amountCents: i.fundedCents });
      break;
    case "top_up":
      for (const i of partial) out.topUps.push({ itemId: i.id, title: i.title, missingCents: i.targetCents - i.fundedCents });
      break;
    case "refund":
      for (const i of partial) out.refunds.push({ itemId: i.id, title: i.title, amountCents: i.fundedCents, contributionCount: i.contributorCount });
      break;
  }

  // 3. Whatever is left follows the leftover rule.
  if (leftover > 0) {
    if (rules.leftoverRule === "gift_card") out.giftCardCents += leftover;
    else if (rules.leftoverRule === "charity") out.charityCents += leftover;
    else out.creditCents += leftover;
  }
  return out;
}

/** Can this list be settled right now? */
export function canSettle(w: Pick<Wishlist, "settledAt" | "eventDate">, today: string, demo: boolean) {
  if (w.settledAt) return false;
  if (demo) return true;
  return !w.eventDate || w.eventDate <= today;
}

/** One honest sentence for givers, shown before they pay. */
export function shortfallNoteForGivers(rule: ShortfallRule, firstName: string): string {
  switch (rule) {
    case "cheaper_wish":
      return "If this wish doesn’t fill up, your chip goes to another wish on the list.";
    case "gift_card":
      return `If this wish doesn’t fill up, your chip becomes a gift card for ${firstName}.`;
    case "top_up":
      return `If this wish doesn’t fill up, ${firstName} adds the rest.`;
    case "refund":
      return "If this wish doesn’t fill up, you get your money back. No fees.";
  }
}

/** Short labels for the moved-money note on a card after gift day. */
export function movedNotes(s: Settlement): Record<string, string> {
  const notes: Record<string, string> = {};
  const target = s.bought.filter((b) => b.fromPoolCents > 0).map((b) => b.title);
  for (const m of s.moved) {
    notes[m.itemId] =
      s.shortfallRule === "gift_card" ? "This one became a gift card 🎟️" : target.length ? `The money for this went to: ${target.join(", ")} 💛` : "The money for this is saved for the next wish 💛";
  }
  for (const r of s.refunds) notes[r.itemId] = "Didn’t fill up: everyone got their money back.";
  for (const t of s.topUps) notes[t.itemId] = "Completed with a little top-up 💪";
  return notes;
}
