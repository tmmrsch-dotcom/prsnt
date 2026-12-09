import type {
  AppNotification,
  Contribution,
  ItemInput,
  ItemWithProduct,
  Merchant,
  NewContribution,
  Occasion,
  Profile,
  ProfileInput,
  Settlement,
  Supporter,
  Wishlist,
  WishlistInput,
  WishlistSummary,
  WishlistWithItems,
} from "./types";

/**
 * The single contract between PRSNT's app layer and its database.
 *
 * Two implementations exist:
 *  - DemoStore     (lib/data/demo-store.ts)      local JSON file, used when Supabase isn't configured
 *  - SupabaseStore (lib/data/supabase-store.ts)  Postgres + RLS, production
 *
 * Authorization is enforced twice: by the service layer (lib/services) for every
 * call, and by Row Level Security when running on Supabase.
 */
export interface DataStore {
  // Profiles
  getProfile(id: string): Promise<Profile | null>;
  getProfileByUsername(username: string): Promise<Profile | null>;
  isUsernameAvailable(username: string, exceptUserId?: string): Promise<boolean>;
  updateProfile(id: string, input: ProfileInput): Promise<Profile>;

  // Reference data
  listOccasions(): Promise<Occasion[]>;
  listMerchants(): Promise<Merchant[]>;

  // Wishlists
  listWishlistSummaries(ownerId: string): Promise<WishlistSummary[]>;
  listPublicWishlistSummaries(ownerId: string): Promise<WishlistSummary[]>;
  getWishlist(id: string): Promise<Wishlist | null>;
  getWishlistWithItems(by: { id: string } | { slug: string }): Promise<WishlistWithItems | null>;
  createWishlist(ownerId: string, slug: string, input: WishlistInput): Promise<Wishlist>;
  updateWishlist(id: string, input: WishlistInput): Promise<Wishlist>;
  deleteWishlist(id: string): Promise<void>;
  isSlugAvailable(slug: string): Promise<boolean>;
  /** Full wishlist for gift day, readable without a signed-in user (cron). Server-only. */
  getWishlistForGiftDay(id: string): Promise<WishlistWithItems | null>;
  /** Gift day: apply a plan from lib/settlement.ts. Idempotent: a settled list is left alone. */
  settleWishlist(id: string, settlement: Settlement): Promise<Wishlist>;
  /** Start a new round on a settled list (keeps leftover credit). */
  reopenWishlist(id: string): Promise<Wishlist>;
  /** Lists whose gift day has come and that aren't settled yet. Server-only (cron). */
  listWishlistsDueForGiftDay(today: string): Promise<Wishlist[]>;
  setThankYou(id: string, message: string): Promise<Wishlist>;

  // Items & products
  getItem(id: string): Promise<ItemWithProduct | null>;
  addItem(wishlistId: string, createdBy: string, input: ItemInput): Promise<ItemWithProduct>;
  updateItem(id: string, input: ItemInput): Promise<ItemWithProduct>;
  deleteItem(id: string): Promise<void>;

  // Contributions
  createPendingContribution(input: NewContribution): Promise<Contribution>;
  getContribution(id: string): Promise<Contribution | null>;
  /** Mark paid. Idempotent. Recomputes funding, fires notifications. */
  confirmContribution(id: string, paymentReference: string): Promise<Contribution>;
  failContribution(id: string): Promise<void>;
  listContributionsForOwner(ownerId: string, limit?: number): Promise<(Contribution & { itemTitle: string; wishlistSlug: string })[]>;
  listSupporters(itemIds: string[]): Promise<Supporter[]>;

  // Notifications
  listNotifications(userId: string, limit?: number): Promise<AppNotification[]>;
  markNotificationsRead(userId: string): Promise<void>;
}
