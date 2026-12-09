// Domain types shared by every data backend (demo JSON store and Supabase).
// Money is always integer cents.

export type Visibility = "public" | "link" | "private";
export type ItemStatus = "open" | "funded" | "purchasing" | "purchased" | "delivered" | "archived";
export type ContributionStatus = "pending" | "succeeded" | "failed" | "refunded";
export type PaymentProviderId = "demo" | "stripe";
export type ProductSource = "manual" | "scraper" | "feed";
export type NotificationType =
  | "contribution_received"
  | "wish_fulfilled"
  | "price_dropped"
  | "price_increased"
  | "order_update";

export interface Profile {
  id: string;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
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
  createdAt: string;
  updatedAt: string;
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
}

export interface NewContribution {
  wishlistItemId: string;
  contributorUserId: string | null;
  contributorName: string | null;
  message: string | null;
  isAnonymous: boolean;
  amountCents: number;
  currency: string;
  paymentProvider: PaymentProviderId;
}
