import "server-only";
import { merchantFromUrl } from "./merchants";

/**
 * SMART WISHLIST foundation: turning a product URL into product data.
 *
 * MVP: only the ManualRecognizer is active. It recognises the webshop from
 * the domain and leaves title, price and image to the user. We do not pretend
 * every webshop can be scraped.
 *
 * Future recognizers plug in here, tried in order:
 *  - PartnerFeedRecognizer: retail partner catalogue / live pricing APIs
 *  - AffiliateFeedRecognizer: affiliate network product feeds
 *  - StructuredDataRecognizer: schema.org Product / OpenGraph tags
 */
export interface RecognizedProduct {
  url: string;
  merchantName: string | null;
  merchantDomain: string | null;
  title?: string;
  description?: string;
  imageUrl?: string;
  priceCents?: number;
  currency?: string;
  availability?: "in_stock" | "out_of_stock" | "unknown";
  /** Which fields we could fill automatically. Empty for manual. */
  recognized: ("title" | "price" | "image" | "description")[];
  source: "manual" | "scraper" | "feed";
}

export interface ProductRecognizer {
  name: string;
  canHandle(url: URL): boolean;
  recognize(url: URL): Promise<RecognizedProduct | null>;
}

const ManualRecognizer: ProductRecognizer = {
  name: "manual",
  canHandle: () => true,
  async recognize(url) {
    const merchant = merchantFromUrl(url.toString());
    return {
      url: url.toString(),
      merchantName: merchant?.name ?? null,
      merchantDomain: merchant?.domain ?? null,
      recognized: [],
      source: "manual",
    };
  },
};

const RECOGNIZERS: ProductRecognizer[] = [
  // Register future recognizers before the manual fallback.
  ManualRecognizer,
];

export async function recognizeProduct(rawUrl: string): Promise<RecognizedProduct | null> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  for (const r of RECOGNIZERS) {
    if (!r.canHandle(url)) continue;
    const result = await r.recognize(url);
    if (result) return result;
  }
  return null;
}
