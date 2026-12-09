import "server-only";
import { presentItem } from "./defaults";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DataStore } from "./store";
import type {
  AppNotification,
  Contribution,
  ItemInput,
  ItemWithProduct,
  Merchant,
  NewContribution,
  Product,
  Profile,
  ProfileInput,
  Settlement,
  Supporter,
  Wishlist,
  WishlistInput,
  WishlistItem,
  WishlistSummary,
  WishlistWithItems,
} from "./types";
import { supabaseAdminClient, supabaseUserClient } from "../supabase/server";
import { merchantFromUrl } from "../products/merchants";

/**
 * PRODUCTION BACKEND — Supabase Postgres with Row Level Security.
 * Schema: supabase/migrations/0001_prsnt_schema.sql
 *
 * `db` acts as the signed-in user (RLS applies). `admin` (service role) is
 * used only for payment-driven writes to contributions, which no client may
 * perform directly.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const toProfile = (r: Row): Profile => ({
  id: r.id,
  username: r.username,
  displayName: r.display_name,
  avatarUrl: r.avatar_url,
  bio: r.bio,
  onboardedAt: r.onboarded_at,
  payoutVerifiedAt: r.payout_verified_at ?? null,
  payoutAccountId: r.payout_account_id ?? null,
  createdAt: r.created_at,
});
const toMerchant = (r: Row): Merchant => ({ id: r.id, name: r.name, domain: r.domain, isPartner: r.is_partner });
const toProduct = (r: Row): Product => ({
  id: r.id,
  url: r.url,
  title: r.title,
  description: r.description,
  imageUrl: r.image_url,
  merchantId: r.merchant_id,
  priceCents: r.price_cents,
  currency: r.currency,
  source: r.source,
  createdBy: r.created_by,
});
const toWishlist = (r: Row): Wishlist => ({
  id: r.id,
  ownerId: r.owner_id,
  slug: r.slug,
  title: r.title,
  description: r.description,
  occasionId: r.occasion_id,
  eventDate: r.event_date,
  coverImageUrl: r.cover_image_url,
  visibility: r.visibility,
  surpriseMode: r.surprise_mode,
  shortfallRule: r.shortfall_rule,
  leftoverRule: r.leftover_rule,
  theme: r.theme,
  giftWrap: r.gift_wrap,
  delivery: r.delivery,
  creditCents: r.credit_cents,
  settledAt: r.settled_at,
  settlement: r.settlement,
  thankYouMessage: r.thank_you_message,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
const toItem = (r: Row): WishlistItem => presentItem({
  id: r.id,
  wishlistId: r.wishlist_id,
  productId: r.product_id,
  targetCents: r.target_cents,
  fundedCents: r.funded_cents,
  contributorCount: r.contributor_count,
  currency: r.currency,
  note: r.note,
  position: r.position,
  status: r.status,
  fundedAt: r.funded_at,
  createdAt: r.created_at,
} as WishlistItem);
const toItemWithProduct = (r: Row): ItemWithProduct => ({
  ...toItem(r),
  product: toProduct(r.product),
  merchant: r.product?.merchant ? toMerchant(r.product.merchant) : null,
});
const toContribution = (r: Row): Contribution => ({
  id: r.id,
  wishlistItemId: r.wishlist_item_id,
  contributorUserId: r.contributor_user_id,
  contributorName: r.contributor_name,
  message: r.message,
  isAnonymous: r.is_anonymous,
  amountCents: r.amount_cents,
  tipCents: r.tip_cents ?? 0,
  currency: r.currency,
  status: r.status,
  paymentProvider: r.payment_provider,
  paymentReference: r.payment_reference,
  createdAt: r.created_at,
  confirmedAt: r.confirmed_at,
});
const toNotification = (r: Row): AppNotification => ({
  id: r.id,
  userId: r.user_id,
  type: r.type,
  title: r.title,
  body: r.body,
  data: r.data ?? {},
  readAt: r.read_at,
  createdAt: r.created_at,
});

const ITEM_SELECT = "*, product:products(*, merchant:merchants(*))";

function check(res: { data: unknown; error: { message: string } | null }): any {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

const wishlistColumns = (input: WishlistInput) => ({
  title: input.title,
  description: input.description,
  occasion_id: input.occasionId,
  event_date: input.eventDate,
  cover_image_url: input.coverImageUrl,
  visibility: input.visibility,
  surprise_mode: input.surpriseMode,
  shortfall_rule: input.shortfallRule,
  leftover_rule: input.leftoverRule,
  theme: input.theme,
  gift_wrap: input.giftWrap,
  delivery: input.delivery,
});

export class SupabaseStore implements DataStore {
  constructor(
    private db: SupabaseClient,
    private admin: SupabaseClient,
  ) {}

  static async forRequest() {
    return new SupabaseStore(await supabaseUserClient(), supabaseAdminClient());
  }

  // ---- Profiles ----------------------------------------------------------
  async getProfile(id: string) {
    const r = check(await this.db.from("profiles").select("*").eq("id", id).maybeSingle());
    return r ? toProfile(r) : null;
  }
  async getProfileByUsername(username: string) {
    const r = check(await this.db.from("profiles").select("*").eq("username", username).maybeSingle());
    return r ? toProfile(r) : null;
  }
  async isUsernameAvailable(username: string, exceptUserId?: string) {
    let q = this.db.from("profiles").select("id", { count: "exact", head: true }).eq("username", username);
    if (exceptUserId) q = q.neq("id", exceptUserId);
    const { count, error } = await q;
    if (error) throw new Error(error.message);
    return (count ?? 0) === 0;
  }
  async updateProfile(id: string, input: ProfileInput) {
    const patch: Row = {};
    if (input.displayName !== undefined) patch.display_name = input.displayName;
    if (input.username !== undefined) patch.username = input.username.toLowerCase();
    if (input.avatarUrl !== undefined) patch.avatar_url = input.avatarUrl;
    if (input.bio !== undefined) patch.bio = input.bio;
    if (input.onboarded) patch.onboarded_at = new Date().toISOString();
    if (input.payoutVerified !== undefined) {
      // Server-owned column (see 0002): written with the service role after payout onboarding.
      check(await this.admin.from("profiles").update({ payout_verified_at: input.payoutVerified ? new Date().toISOString() : null }).eq("id", id));
    }
    return toProfile(check(await this.db.from("profiles").update(patch).eq("id", id).select().single()));
  }

  // ---- Reference ---------------------------------------------------------
  async listOccasions() {
    return check(await this.db.from("occasions").select("id,label").order("sort_order")) as { id: string; label: string }[];
  }
  async listMerchants() {
    return (check(await this.db.from("merchants").select("*").order("name")) as Row[]).map(toMerchant);
  }

  // ---- Wishlists ---------------------------------------------------------
  private async summaries(query: Row[]): Promise<WishlistSummary[]> {
    return query.map((w) => {
      const items = ((w.items ?? []) as Row[])
        .filter((i) => i.status !== "archived")
        // A wish bought on gift day with pooled money counts as complete.
        .map((i) => (i.status !== "open" ? { ...i, funded_cents: Math.max(i.funded_cents, i.target_cents) } : i));
      return {
        ...toWishlist(w),
        itemCount: items.length,
        fundedCount: items.filter((i) => i.funded_cents >= i.target_cents).length,
        raisedCents: items.reduce((s, i) => s + i.funded_cents, 0),
        contributorCount: items.reduce((s, i) => s + (i.contributor_count ?? 0), 0),
        targetCents: items.reduce((s, i) => s + i.target_cents, 0),
        previewImages: items
          .sort((a, b) => a.position - b.position)
          .map((i) => i.product?.image_url)
          .filter(Boolean)
          .slice(0, 4),
      };
    });
  }
  async listWishlistSummaries(ownerId: string) {
    const rows = check(
      await this.db
        .from("wishlists")
        .select("*, items:wishlist_items(status,funded_cents,target_cents,contributor_count,position,product:products(image_url))")
        .eq("owner_id", ownerId)
        .order("created_at", { ascending: false }),
    ) as Row[];
    return this.summaries(rows);
  }
  async listPublicWishlistSummaries(ownerId: string) {
    return (await this.listWishlistSummaries(ownerId)).filter((w) => w.visibility === "public");
  }
  async getWishlist(id: string) {
    const r = check(await this.db.from("wishlists").select("*").eq("id", id).maybeSingle());
    return r ? toWishlist(r) : null;
  }
  async getWishlistWithItems(by: { id: string } | { slug: string }): Promise<WishlistWithItems | null> {
    return this.fetchWishlist(this.db, by);
  }
  /** Gift day runs without a signed-in user (cron), so it reads with the service role. */
  async getWishlistForGiftDay(id: string) {
    return this.fetchWishlist(this.admin, { id });
  }
  private async fetchWishlist(client: SupabaseClient, by: { id: string } | { slug: string }): Promise<WishlistWithItems | null> {
    let q = client.from("wishlists").select(`*, owner:profiles(*), occasion:occasions(id,label), items:wishlist_items(${ITEM_SELECT})`);
    q = "id" in by ? q.eq("id", by.id) : q.eq("slug", by.slug);
    const r = check(await q.maybeSingle()) as Row | null;
    if (!r) return null;
    return {
      ...toWishlist(r),
      owner: toProfile(r.owner),
      occasion: r.occasion,
      items: (r.items as Row[])
        .filter((i) => i.status !== "archived")
        .sort((a, b) => a.position - b.position)
        .map(toItemWithProduct),
    };
  }
  async createWishlist(ownerId: string, slug: string, input: WishlistInput) {
    return toWishlist(
      check(await this.db.from("wishlists").insert({ owner_id: ownerId, slug, ...wishlistColumns(input) }).select().single()),
    );
  }
  async updateWishlist(id: string, input: WishlistInput) {
    return toWishlist(check(await this.db.from("wishlists").update(wishlistColumns(input)).eq("id", id).select().single()));
  }
  async deleteWishlist(id: string) {
    // Items with contributions are protected by RLS; remove those via the admin client.
    check(await this.admin.from("wishlists").delete().eq("id", id));
  }
  /**
   * Gift day. Runs with the service role because it moves contribution state;
   * callers (actions/giftday.ts, /api/cron/gift-day) check ownership or the cron secret first.
   */
  async settleWishlist(id: string, settlement: Settlement) {
    const current = toWishlist(check(await this.admin.from("wishlists").select("*").eq("id", id).single()));
    if (current.settledAt) return current;
    const at = new Date().toISOString();
    const boughtIds = [...settlement.bought, ...settlement.topUps].map((b) => b.itemId);
    if (boughtIds.length) check(await this.admin.from("wishlist_items").update({ status: "funded", funded_at: at }).in("id", boughtIds).eq("status", "open"));
    for (const r of settlement.refunds) {
      check(await this.admin.from("contributions").update({ status: "refunded" }).eq("wishlist_item_id", r.itemId).eq("status", "succeeded"));
      check(await this.admin.rpc("recompute_item_funding_for", { p_item_id: r.itemId }));
    }
    const w = toWishlist(
      check(
        await this.admin
          .from("wishlists")
          .update({ settled_at: at, settlement, credit_cents: settlement.creditCents })
          .eq("id", id)
          .is("settled_at", null)
          .select()
          .single(),
      ),
    );
    check(
      await this.admin.from("notifications").insert({
        user_id: w.ownerId,
        type: "gift_day",
        title: `It’s gift day for “${w.title}”!`,
        data: { wishlistSlug: w.slug, wishlistId: w.id },
      }),
    );
    return w;
  }
  async reopenWishlist(id: string) {
    // Service role: settled_at is server-owned (see 0002). Callers check ownership first.
    return toWishlist(check(await this.admin.from("wishlists").update({ settled_at: null, settlement: null, thank_you_message: null }).eq("id", id).select().single()));
  }
  async listWishlistsDueForGiftDay(today: string) {
    return (check(await this.admin.from("wishlists").select("*").is("settled_at", null).lte("event_date", today)) as Row[]).map(toWishlist);
  }
  async setThankYou(id: string, message: string) {
    return toWishlist(check(await this.db.from("wishlists").update({ thank_you_message: message }).eq("id", id).select().single()));
  }

  async isSlugAvailable(slug: string) {
    const { count, error } = await this.admin.from("wishlists").select("id", { count: "exact", head: true }).eq("slug", slug);
    if (error) throw new Error(error.message);
    return (count ?? 0) === 0;
  }

  // ---- Items -------------------------------------------------------------
  private async merchantId(url: string, nameHint: string | null): Promise<string | null> {
    const info = merchantFromUrl(url, nameHint);
    if (!info) return null;
    const existing = check(await this.db.from("merchants").select("id").eq("domain", info.domain).maybeSingle()) as Row | null;
    if (existing) return existing.id;
    const created = await this.db.from("merchants").insert({ name: info.name, domain: info.domain }).select("id").single();
    return created.data?.id ?? null;
  }
  async getItem(id: string) {
    const r = check(await this.db.from("wishlist_items").select(ITEM_SELECT).eq("id", id).maybeSingle());
    return r ? toItemWithProduct(r) : null;
  }
  async addItem(wishlistId: string, createdBy: string, input: ItemInput) {
    const merchant_id = await this.merchantId(input.url, input.merchantName);
    const product = check(
      await this.db
        .from("products")
        .insert({
          url: input.url,
          title: input.title,
          description: input.description,
          image_url: input.imageUrl,
          price_cents: input.priceCents,
          merchant_id,
          created_by: createdBy,
          source: "manual",
        })
        .select()
        .single(),
    ) as Row;
    const last = check(
      await this.db.from("wishlist_items").select("position").eq("wishlist_id", wishlistId).order("position", { ascending: false }).limit(1),
    ) as Row[];
    const item = check(
      await this.db
        .from("wishlist_items")
        .insert({
          wishlist_id: wishlistId,
          product_id: product.id,
          target_cents: input.priceCents,
          note: input.note,
          position: (last[0]?.position ?? -1) + 1,
        })
        .select(ITEM_SELECT)
        .single(),
    );
    return toItemWithProduct(item);
  }
  async updateItem(id: string, input: ItemInput) {
    const current = await this.getItem(id);
    if (!current) throw new Error("Item not found");
    const merchant_id = await this.merchantId(input.url, input.merchantName);
    check(
      await this.db
        .from("products")
        .update({
          url: input.url,
          title: input.title,
          description: input.description,
          image_url: input.imageUrl,
          price_cents: input.priceCents,
          merchant_id,
        })
        .eq("id", current.productId),
    );
    const patch: Row = { note: input.note };
    if (current.status === "open") patch.target_cents = input.priceCents;
    check(await this.db.from("wishlist_items").update(patch).eq("id", id));
    // If a lower price means the wish is now covered, let the funding trigger settle it.
    if (current.status === "open" && current.fundedCents >= input.priceCents) {
      check(await this.admin.rpc("recompute_item_funding_for", { p_item_id: id }));
    }
    return (await this.getItem(id))!;
  }
  async deleteItem(id: string) {
    check(await this.admin.from("wishlist_items").delete().eq("id", id));
  }

  // ---- Contributions (service role) -------------------------------------
  async createPendingContribution(input: NewContribution) {
    return toContribution(
      check(
        await this.admin
          .from("contributions")
          .insert({
            wishlist_item_id: input.wishlistItemId,
            contributor_user_id: input.contributorUserId,
            contributor_name: input.contributorName,
            message: input.message,
            is_anonymous: input.isAnonymous,
            amount_cents: input.amountCents,
            tip_cents: input.tipCents,
            currency: input.currency,
            payment_provider: input.paymentProvider,
          })
          .select()
          .single(),
      ),
    );
  }
  async getContribution(id: string) {
    const r = check(await this.admin.from("contributions").select("*").eq("id", id).maybeSingle());
    return r ? toContribution(r) : null;
  }
  async confirmContribution(id: string, paymentReference: string) {
    const existing = await this.getContribution(id);
    if (!existing) throw new Error("Contribution not found");
    if (existing.status === "succeeded") return existing;
    return toContribution(
      check(
        await this.admin
          .from("contributions")
          .update({ status: "succeeded", payment_reference: paymentReference, confirmed_at: new Date().toISOString() })
          .eq("id", id)
          .eq("status", "pending")
          .select()
          .single(),
      ),
    );
  }
  async failContribution(id: string) {
    check(await this.admin.from("contributions").update({ status: "failed" }).eq("id", id).eq("status", "pending"));
  }
  async listContributionsForOwner(ownerId: string, limit = 50) {
    const rows = check(
      await this.db
        .from("contributions")
        .select("*, item:wishlist_items!inner(product:products(title), wishlist:wishlists!inner(slug, owner_id))")
        .eq("status", "succeeded")
        .eq("item.wishlist.owner_id", ownerId)
        .order("confirmed_at", { ascending: false })
        .limit(limit),
    ) as Row[];
    return rows.map((r) => ({
      ...toContribution(r),
      contributorName: r.is_anonymous ? null : r.contributor_name,
      itemTitle: r.item?.product?.title ?? "",
      wishlistSlug: r.item?.wishlist?.slug ?? "",
    }));
  }
  async listSupporters(itemIds: string[]): Promise<Supporter[]> {
    if (itemIds.length === 0) return [];
    const rows = check(
      await this.db.from("public_supporters").select("*").in("wishlist_item_id", itemIds).order("created_at", { ascending: false }),
    ) as Row[];
    return rows.map((r) => ({ id: r.id, wishlistItemId: r.wishlist_item_id, name: r.contributor_name, message: r.message, amountCents: r.amount_cents, createdAt: r.created_at }));
  }

  // ---- Notifications -----------------------------------------------------
  async listNotifications(userId: string, limit = 30) {
    const rows = check(
      await this.db.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit),
    ) as Row[];
    return rows.map(toNotification);
  }
  async markNotificationsRead(userId: string) {
    check(await this.db.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null));
  }
}
