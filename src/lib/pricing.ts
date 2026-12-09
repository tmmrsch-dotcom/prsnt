/**
 * DYNAMIC PRICING policy (foundation).
 *
 * When a product's price changes while a wish is still open:
 *  - Cheaper: the funding target drops with it. If what's already raised now
 *    covers the new price, the wish becomes fully funded.
 *  - More expensive: the target rises transparently; contributors and the
 *    owner are told, nobody is charged more.
 * Funded wishes keep their target (the money is already committed).
 *
 * Today prices change when the owner edits an item. A future price watcher
 * (Smart Wishlist / partner feeds) will call applyPriceChange for each item.
 */
export type PriceChange = {
  oldCents: number;
  newCents: number;
  direction: "down" | "up" | "same";
  newTargetCents: number;
  becomesFunded: boolean;
};

export function applyPriceChange(item: { targetCents: number; fundedCents: number; status: string }, newPriceCents: number): PriceChange {
  const direction = newPriceCents < item.targetCents ? "down" : newPriceCents > item.targetCents ? "up" : "same";
  const open = item.status === "open";
  const newTargetCents = open ? newPriceCents : item.targetCents;
  return {
    oldCents: item.targetCents,
    newCents: newPriceCents,
    direction,
    newTargetCents,
    becomesFunded: open && item.fundedCents >= newTargetCents,
  };
}
