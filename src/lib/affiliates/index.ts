import "server-only";

/**
 * AFFILIATE foundation. Providers are registered, never hardcoded into the
 * product flow. Data lives in affiliate_networks / affiliate_links /
 * affiliate_conversions (see the SQL migration).
 *
 * When a wish is fully funded and purchased, the purchase flow asks the
 * registry for a tracking URL for the product. With no providers registered
 * (the MVP), the original product URL is used.
 */
export interface AffiliateProvider {
  /** Matches affiliate_networks.slug, e.g. "bol-partner", "awin", "amazon-associates". */
  slug: string;
  supportsDomain(domain: string): boolean;
  buildTrackingUrl(productUrl: string, ctx: { wishlistItemId: string }): Promise<string | null>;
  /** Parse a network postback into a conversion record. */
  parseConversion?(payload: unknown): Promise<{ orderRef: string; amountCents: number; commissionCents: number } | null>;
}

const registry: AffiliateProvider[] = [];

export function registerAffiliateProvider(p: AffiliateProvider) {
  if (!registry.some((x) => x.slug === p.slug)) registry.push(p);
}

export async function trackingUrlFor(productUrl: string, wishlistItemId: string): Promise<string> {
  let domain = "";
  try {
    domain = new URL(productUrl).hostname.replace(/^www\./, "");
  } catch {
    return productUrl;
  }
  for (const p of registry) {
    if (!p.supportsDomain(domain)) continue;
    const url = await p.buildTrackingUrl(productUrl, { wishlistItemId });
    if (url) return url;
  }
  return productUrl;
}
