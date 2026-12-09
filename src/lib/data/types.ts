// Domain types shared by every data backend (demo JSON store and Supabase).
// Money is always integer cents.

export type Visibility = "public" | "link" | "private";
export type ItemStatus = "open" | "funded" | "purchasing" | "purchased" | "delivered" | "archived";
export type ContributionStatus = "pending" | "succeeded" | "failed" | "refunded";
export type PaymentProviderId = "demo" | "stripe" | "mollie";

/** What the recipient sees before gift day. See lib/surprise.ts. */
export type SurpriseMode = "surprise" | "peek" | "open";
/** What happens on gift day with money on wishes that didn't fill up. */
export type ShortfallRule = "cheaper_wish" | "gift_card" | "top_up" | "refund";
/** What happens with money that's left over after gift day. */
export type LeftoverRule = "next_wish" | "gift_card" | "charity";
export type ThemeId = "classic" | "birthday" | "baby" | "wedding";
export type DeliveryOption = "self" | "on_date";
export type ProductSource = "manual" | "scraper" | "feed";
export type NotificationType =
  | "contribution_received"
  | "wish_fulfilled"
  | "price_dropped"
  | "price_increased"
  | "order_update"
  | "gift_day"
  | "thank_you";

export interface Profile {
  id: string;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  /** Payout identity check (Mollie onboarding). Only asked once money comes in. */
  payoutVerifiedAt: string | null;
  /** The recipient's account at the payment provider (Mollie organization id). */
  payoutAccountId: string | null;
  onboardedAt: string | null;
  createdAt: string;
}

export interface Occasion {
  id: string;
  label: string;
}

export interface Merchant {
  id: string;
  name: string;
  domain: string;
  isPartner: boolean;
}

export interface Product {
  id: string;
  url: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  merchantId: string | null;
  priceCents: number;
  currency: string;
  source: ProductSource;
  createdBy: string | null;
}

export interface Wishlist {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  description: string | null;
  occasionId: string;
  eventDate: string | null; // YYYY-MM-DD
  coverImageUrl: string | null;
  visibility: Visibility;
  surpriseMode: SurpriseMode;
  shortfallRule: ShortfallRule;
  leftoverRule: LeftoverRule;
  theme: ThemeId;
  giftWrap: boolean;
  delivery: DeliveryOption;
  /** Money kept on the list for the next wish (leftover rule "next_wish"). */
  creditCents: number;
  settledAt: string | null;
  settlement: Settlement | null;
  thankYouMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The result of gift day, stored on the wishlist. Built by lib/settlement.ts. */
export interface Settlement {
  bought: { itemId: string; title: string; targetCents: number; fromPoolCents: number }[];
  topUps: { itemId: string; title: string; missingCents: number }[];
  /** Partial wishes whose money went into the shared pot. */
  moved: { itemId: string; title: string; amountCents: number }[];
  refunds: { itemId: string; title: string; amountCents: number; contributionCount: number }[];
  giftCardCents: number;
  charityCents: number;
  creditCents: number;
  shortfallRule: ShortfallRule;
  leftoverRule: LeftoverRule;
}

export interface WishlistItem {
  id: string;
  wishlistId: string;
  productId: string;
  targetCents: number;
  fundedCents: number;
  contributorCount: number;
  currency: string;
  note: string | null;
  position: number;
  status: ItemStatus;
  fundedAt: string | null;
  createdAt: string;
}

export interface Contribution {
  id: string;
  wishlistItemId: string;
  contributorUserId: string | null;
  contributorName: string | null;
  message: string | null;
  isAnonymous: boolean;
  amountCents: number;
  /** Voluntary tip for PRSNT. Charged on top, never counts toward the wish. */
  tipCents: number;
  currency: string;
  status: ContributionStatus;
  paymentProvider: PaymentProviderId;
  paymentReference: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string | null;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

/** Public view of a confirmed contribution (anonymous names hidden). Amounts size the chip bar. */
export interface Supporter {
  id: string;
  wishlistItemId: string;
  name: string | null;
  message: string | null;
  amountCents: number;
  createdAt: string;
}

// ---- Composite read models used by pages -------------------------------

export interface ItemWithProduct extends WishlistItem {
  product: Product;
  merchant: Merchant | null;
}

export interface WishlistWithItems extends Wishlist {
  owner: Profile;
  occasion: Occasion | null;
  items: ItemWithProduct[];
}

export interface WishlistSummary extends Wishlist {
  itemCount: number;
  fundedCount: number;
  raisedCents: number;
  contributorCount: number;
  targetCents: number;
  previewImages: string[];
}

// ---- Inputs --------------------------------------------------------------

export interface WishlistInput {
  title: string;
  description: string | null;
  occasionId: string;
  eventDate: string | null;
  coverImageUrl: string | null;
  visibility: Visibility;
  surpriseMode: SurpriseMode;
  shortfallRule: ShortfallRule;
  leftoverRule: LeftoverRule;
  theme: ThemeId;
  giftWrap: boolean;
  delivery: DeliveryOption;
}

export interface ItemInput {
  url: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  priceCents: number;
  merchantName: string | null;
  note: string | null;
}

export interface ProfileInput {
  displayName?: string;
  username?: string;
  avatarUrl?: string | null;
  bio?: string | null;
  onboarded?: boolean;
  payoutVerified?: boolean;
}

export interface NewContribution {
  wishlistItemId: string;
  contributorUserId: string | null;
  contributorName: string | null;
  message: string | null;
  isAnonymous: boolean;
  amountCents: number;
  tipCents: number;
  currency: string;
  paymentProvider: PaymentProviderId;
}
