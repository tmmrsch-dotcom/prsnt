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
  /** The shop's own product id (bol: the 16-digit id in the link). */
  externalProductId?: string;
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

/** Turn a URL slug like "sony-wh-1000xm5-draadloze-koptelefoon" into "Sony WH-1000XM5 draadloze koptelefoon". */
export function titleFromSlug(slug: string): string | undefined {
  const words = decodeURIComponent(slug)
    .replace(/\.(html?|aspx?|php)$/i, "")
    .split(/[-_+]+/)
    .filter(Boolean);
  if (words.length < 2 || words.join("").replace(/\d/g, "").length < 4) return undefined;
  const pretty = words
    .slice(0, 9)
    .map((w, i) => (/\d/.test(w) && /[a-z]/i.test(w) ? w.toUpperCase() : i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
  return pretty.length > 140 ? pretty.slice(0, 140) : pretty;
}

/**
 * bol.com links: /nl/nl/p/<slug>/<product id>/. We read the product name from
 * the link itself and keep bol's product id. No page fetching: prices and
 * photos come later from the bol partner (affiliate) catalogue API.
 */
const BolUrlRecognizer: ProductRecognizer = {
  name: "bol-url",
  canHandle: (url) => /(^|\.)bol\.com$/.test(url.hostname),
  async recognize(url) {
    const m = url.pathname.match(/\/(?:p|f)\/([^/]+)\/(\d{10,})/);
    const title = m ? titleFromSlug(m[1]) : undefined;
    return {
      url: `https://www.bol.com${url.pathname}`,
      merchantName: "bol",
      merchantDomain: "bol.com",
      title,
      externalProductId: m?.[2],
      recognized: title ? ["title"] : [],
      source: "manual",
    };
  },
};

/** Any other shop: name the shop and, when the link has a readable slug, suggest a title. */
const SlugRecognizer: ProductRecognizer = {
  name: "slug",
  canHandle: () => true,
  async recognize(url) {
    const merchant = merchantFromUrl(url.toString());
    const segments = url.pathname.split("/").filter(Boolean);
    const slug = [...segments].reverse().find((s) => /[a-z].*-.*[a-z]/i.test(s));
    const title = slug ? titleFromSlug(slug) : undefined;
    return {
      url: url.toString(),
      merchantName: merchant?.name ?? null,
      merchantDomain: merchant?.domain ?? null,
      title,
      recognized: title ? ["title"] : [],
      source: "manual",
    };
  },
};

const RECOGNIZERS: ProductRecognizer[] = [
  // Future: BolPartnerApiRecognizer (price, photo, stock) goes first.
  BolUrlRecognizer,
  SlugRecognizer,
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
