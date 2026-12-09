import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { DataStore } from "./store";
import type {
  AppNotification,
  Contribution,
  ItemInput,
  ItemWithProduct,
  Merchant,
  NewContribution,
  Occasion,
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
import { OCCASIONS } from "../occasions";
import { merchantFromUrl } from "../products/merchants";
import { buildSeed } from "./demo-seed";
import { presentItem, wishlistDefaults } from "./defaults";

/**
 * DEMO BACKEND — a JSON file database in ./.data/db.json.
 * Used automatically when Supabase isn't configured, so the full product
 * works end to end on a laptop. It mirrors the Postgres triggers in
 * supabase/migrations (funding recompute, notifications).
 */

export interface DemoAccount {
  userId: string;
  email: string;
  passwordHash: string; // scrypt, see lib/auth/demo-auth.ts
}

export interface DemoDb {
  version: 1;
  accounts: DemoAccount[];
  profiles: Profile[];
  merchants: Merchant[];
  products: Product[];
  wishlists: Wishlist[];
  items: WishlistItem[];
  contributions: Contribution[];
  notifications: AppNotification[];
}

// Local: ./.data. Serverless hosts (Vercel) only allow writing to /tmp, so the
// demo there is a throwaway preview: data can reset when instances recycle.
export const DATA_DIR =
  process.env.PRSNT_DATA_DIR ?? (process.env.VERCEL ? path.join("/tmp", "prsnt-data") : path.join(process.cwd(), ".data"));
const DB_FILE = path.join(DATA_DIR, "db.json");

// Serialise writes inside this process.
const g = globalThis as unknown as { __prsntLock?: Promise<unknown> };

function upgrade(db: DemoDb): DemoDb {
  db.wishlists = db.wishlists.map((w) => ({ ...w, ...wishlistDefaults(w) }));
  for (const c of db.contributions) c.tipCents ??= 0;
  for (const p of db.profiles) {
    p.payoutVerifiedAt ??= null;
    p.payoutAccountId ??= null;
  }
  return db;
}

async function load(): Promise<DemoDb> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return upgrade(JSON.parse(raw) as DemoDb);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    const seeded = upgrade(buildSeed());
    await save(seeded);
    return seeded;
  }
}

async function save(db: DemoDb) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 1));
  await fs.rename(tmp, DB_FILE);
}

export async function readDb(): Promise<DemoDb> {
  await g.__prsntLock;
  return load();
}

export async function mutateDb<T>(fn: (db: DemoDb) => T | Promise<T>): Promise<T> {
  const run = async () => {
    const db = await load();
    const result = await fn(db);
    await save(db);
    return result;
  };
  const next = (g.__prsntLock ?? Promise.resolve()).then(run, run);
  g.__prsntLock = next.catch(() => undefined);
  return next;
}

const now = () => new Date().toISOString();

function notFound(what: string): never {
  throw new Error(`${what} not found`);
}

function hydrateItem(db: DemoDb, raw: WishlistItem): ItemWithProduct {
  const item = presentItem(raw);
  const product = db.products.find((p) => p.id === item.productId) ?? notFound("Product");
  const merchant = product.merchantId ? db.merchants.find((m) => m.id === product.merchantId) ?? null : null;
  return { ...item, product, merchant };
}

function summarise(db: DemoDb, w: Wishlist): WishlistSummary {
  const items = db.items.filter((i) => i.wishlistId === w.id && i.status !== "archived").map(presentItem);
  return {
    ...w,
    itemCount: items.length,
    fundedCount: items.filter((i) => i.fundedCents >= i.targetCents).length,
    raisedCents: items.reduce((s, i) => s + i.fundedCents, 0),
    contributorCount: items.reduce((s, i) => s + i.contributorCount, 0),
    targetCents: items.reduce((s, i) => s + i.targetCents, 0),
    previewImages: items
      .sort((a, b) => a.position - b.position)
      .map((i) => db.products.find((p) => p.id === i.productId)?.imageUrl)
      .filter((u): u is string => !!u)
      .slice(0, 4),
  };
}

function upsertMerchant(db: DemoDb, url: string, nameHint: string | null): string | null {
  const info = merchantFromUrl(url, nameHint);
  if (!info) return null;
  let m = db.merchants.find((x) => x.domain === info.domain);
  if (!m) {
    m = { id: randomUUID(), name: info.name, domain: info.domain, isPartner: false };
    db.merchants.push(m);
  } else if (nameHint && nameHint.trim() && m.name !== nameHint.trim() && !m.isPartner) {
    m.name = nameHint.trim();
  }
  return m.id;
}

/** Mirror of public.recompute_item_funding() in the SQL migration. */
function recomputeFunding(db: DemoDb, itemId: string, newlyConfirmed?: Contribution) {
  const item = db.items.find((i) => i.id === itemId);
  if (!item) return;
  const paid = db.contributions.filter((c) => c.wishlistItemId === itemId && c.status === "succeeded");
  const wasOpen = item.status === "open";
  item.fundedCents = paid.reduce((s, c) => s + c.amountCents, 0);
  item.contributorCount = paid.length;
  const wishlist = db.wishlists.find((w) => w.id === item.wishlistId)!;
  const product = db.products.find((p) => p.id === item.productId)!;

  if (newlyConfirmed) {
    const who = newlyConfirmed.isAnonymous ? "Someone" : newlyConfirmed.contributorName || "Someone";
    db.notifications.push({
      id: randomUUID(),
      userId: wishlist.ownerId,
      type: "contribution_received",
      title: `${who} chipped in for ${product.title}`,
      body: newlyConfirmed.message,
      data: { itemId, wishlistSlug: wishlist.slug, amountCents: newlyConfirmed.amountCents },
      readAt: null,
      createdAt: now(),
    });
  }

  if (item.fundedCents >= item.targetCents && wasOpen && !wishlist.settledAt) {
    item.status = "funded";
    item.fundedAt = now();
    db.notifications.push({
      id: randomUUID(),
      userId: wishlist.ownerId,
      type: "wish_fulfilled",
      title: `Wish come true: ${product.title}`,
      body: `${item.contributorCount} ${item.contributorCount === 1 ? "person" : "people"} made this happen together.`,
      data: { itemId, wishlistSlug: wishlist.slug },
      readAt: null,
      createdAt: now(),
    });
  }
}

export class DemoStore implements DataStore {
  async getProfile(id: string) {
    return (await readDb()).profiles.find((p) => p.id === id) ?? null;
  }

  async getProfileByUsername(username: string) {
    const u = username.toLowerCase();
    return (await readDb()).profiles.find((p) => p.username?.toLowerCase() === u) ?? null;
  }

  async isUsernameAvailable(username: string, exceptUserId?: string) {
    const u = username.toLowerCase();
    return !(await readDb()).profiles.some((p) => p.username?.toLowerCase() === u && p.id !== exceptUserId);
  }

  async updateProfile(id: string, input: ProfileInput) {
    return mutateDb((db) => {
      const p = db.profiles.find((x) => x.id === id) ?? notFound("Profile");
      if (input.displayName !== undefined) p.displayName = input.displayName;
      if (input.username !== undefined) p.username = input.username.toLowerCase();
      if (input.avatarUrl !== undefined) p.avatarUrl = input.avatarUrl;
      if (input.bio !== undefined) p.bio = input.bio;
      if (input.onboarded && !p.onboardedAt) p.onboardedAt = now();
      if (input.payoutVerified !== undefined) {
        p.payoutVerifiedAt = input.payoutVerified ? now() : null;
        p.payoutAccountId = input.payoutVerified ? `org_demo_${p.id.slice(0, 8)}` : null;
      }
      return { ...p };
    });
  }

  async listOccasions(): Promise<Occasion[]> {
    return OCCASIONS;
  }

  async listMerchants() {
    return (await readDb()).merchants;
  }

  async listWishlistSummaries(ownerId: string) {
    const db = await readDb();
    return db.wishlists
      .filter((w) => w.ownerId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((w) => summarise(db, w));
  }

  async listPublicWishlistSummaries(ownerId: string) {
    return (await this.listWishlistSummaries(ownerId)).filter((w) => w.visibility === "public");
  }

  async getWishlist(id: string) {
    return (await readDb()).wishlists.find((w) => w.id === id) ?? null;
  }

  async getWishlistWithItems(by: { id: string } | { slug: string }): Promise<WishlistWithItems | null> {
    const db = await readDb();
    const w = db.wishlists.find((x) => ("id" in by ? x.id === by.id : x.slug === by.slug));
    if (!w) return null;
    const owner = db.profiles.find((p) => p.id === w.ownerId);
    if (!owner) return null;
    return {
      ...w,
      owner,
      occasion: OCCASIONS.find((o) => o.id === w.occasionId) ?? null,
      items: db.items
        .filter((i) => i.wishlistId === w.id && i.status !== "archived")
        .sort((a, b) => a.position - b.position)
        .map((i) => hydrateItem(db, i)),
    };
  }

  async getWishlistForGiftDay(id: string) {
    return this.getWishlistWithItems({ id });
  }

  async createWishlist(ownerId: string, slug: string, input: WishlistInput) {
    return mutateDb((db) => {
      const w: Wishlist = { id: randomUUID(), ownerId, slug, ...wishlistDefaults({}), ...input, createdAt: now(), updatedAt: now() };
      db.wishlists.push(w);
      return w;
    });
  }

  async updateWishlist(id: string, input: WishlistInput) {
    return mutateDb((db) => {
      const w = db.wishlists.find((x) => x.id === id) ?? notFound("Wishlist");
      Object.assign(w, input, { updatedAt: now() });
      return { ...w };
    });
  }

  async deleteWishlist(id: string) {
    await mutateDb((db) => {
      const itemIds = new Set(db.items.filter((i) => i.wishlistId === id).map((i) => i.id));
      db.contributions = db.contributions.filter((c) => !itemIds.has(c.wishlistItemId));
      db.items = db.items.filter((i) => i.wishlistId !== id);
      db.wishlists = db.wishlists.filter((w) => w.id !== id);
    });
  }

  async isSlugAvailable(slug: string) {
    return !(await readDb()).wishlists.some((w) => w.slug === slug);
  }

  async settleWishlist(id: string, settlement: Settlement) {
    return mutateDb((db) => {
      const w = db.wishlists.find((x) => x.id === id) ?? notFound("Wishlist");
      if (w.settledAt) return { ...w };
      const at = now();
      // Bought wishes, and wishes the recipient tops up themselves, are complete.
      for (const b of [...settlement.bought, ...settlement.topUps]) {
        const item = db.items.find((i) => i.id === b.itemId);
        if (item && item.status === "open") Object.assign(item, { status: "funded", fundedAt: at });
      }
      for (const r of settlement.refunds) {
        for (const c of db.contributions) if (c.wishlistItemId === r.itemId && c.status === "succeeded") c.status = "refunded";
        recomputeFunding(db, r.itemId);
      }
      Object.assign(w, { settledAt: at, settlement, creditCents: settlement.creditCents, updatedAt: at });
      db.notifications.push({
        id: randomUUID(),
        userId: w.ownerId,
        type: "gift_day",
        title: `It’s gift day for “${w.title}”!`,
        body: null,
        data: { wishlistSlug: w.slug, wishlistId: w.id },
        readAt: null,
        createdAt: at,
      });
      return { ...w };
    });
  }

  async reopenWishlist(id: string) {
    return mutateDb((db) => {
      const w = db.wishlists.find((x) => x.id === id) ?? notFound("Wishlist");
      Object.assign(w, { settledAt: null, settlement: null, thankYouMessage: null, updatedAt: now() });
      return { ...w };
    });
  }

  async listWishlistsDueForGiftDay(today: string) {
    return (await readDb()).wishlists.filter((w) => !w.settledAt && w.eventDate && w.eventDate <= today);
  }

  async setThankYou(id: string, message: string) {
    return mutateDb((db) => {
      const w = db.wishlists.find((x) => x.id === id) ?? notFound("Wishlist");
      w.thankYouMessage = message;
      w.updatedAt = now();
      return { ...w };
    });
  }

  async getItem(id: string) {
    const db = await readDb();
    const item = db.items.find((i) => i.id === id);
    return item ? hydrateItem(db, item) : null;
  }

  async addItem(wishlistId: string, createdBy: string, input: ItemInput) {
    return mutateDb((db) => {
      const merchantId = upsertMerchant(db, input.url, input.merchantName);
      const product: Product = {
        id: randomUUID(),
        url: input.url,
        title: input.title,
        description: input.description,
        imageUrl: input.imageUrl,
        merchantId,
        priceCents: input.priceCents,
        currency: "EUR",
        source: "manual",
        createdBy,
      };
      db.products.push(product);
      const position = Math.max(-1, ...db.items.filter((i) => i.wishlistId === wishlistId).map((i) => i.position)) + 1;
      const item: WishlistItem = {
        id: randomUUID(),
        wishlistId,
        productId: product.id,
        targetCents: input.priceCents,
        fundedCents: 0,
        contributorCount: 0,
        currency: "EUR",
        note: input.note,
        position,
        status: "open",
        fundedAt: null,
        createdAt: now(),
      };
      db.items.push(item);
      return hydrateItem(db, item);
    });
  }

  async updateItem(id: string, input: ItemInput) {
    return mutateDb((db) => {
      const item = db.items.find((i) => i.id === id) ?? notFound("Item");
      const product = db.products.find((p) => p.id === item.productId) ?? notFound("Product");
      product.url = input.url;
      product.title = input.title;
      product.description = input.description;
      product.imageUrl = input.imageUrl;
      product.priceCents = input.priceCents;
      product.merchantId = upsertMerchant(db, input.url, input.merchantName);
      item.note = input.note;
      // The target follows the price while the wish is still open (see lib/pricing.ts).
      if (item.status === "open") {
        item.targetCents = Math.max(input.priceCents, 100);
      }
      recomputeFunding(db, item.id);
      return hydrateItem(db, item);
    });
  }

  async deleteItem(id: string) {
    await mutateDb((db) => {
      db.items = db.items.filter((i) => i.id !== id);
      db.contributions = db.contributions.filter((c) => c.wishlistItemId !== id);
    });
  }

  async createPendingContribution(input: NewContribution) {
    return mutateDb((db) => {
      const c: Contribution = {
        id: randomUUID(),
        ...input,
        status: "pending",
        paymentReference: null,
        createdAt: now(),
        confirmedAt: null,
      };
      db.contributions.push(c);
      return c;
    });
  }

  async getContribution(id: string) {
    return (await readDb()).contributions.find((c) => c.id === id) ?? null;
  }

  async confirmContribution(id: string, paymentReference: string) {
    return mutateDb((db) => {
      const c = db.contributions.find((x) => x.id === id) ?? notFound("Contribution");
      if (c.status === "succeeded") return { ...c };
      c.status = "succeeded";
      c.paymentReference = paymentReference;
      c.confirmedAt = now();
      recomputeFunding(db, c.wishlistItemId, c);
      return { ...c };
    });
  }

  async failContribution(id: string) {
    await mutateDb((db) => {
      const c = db.contributions.find((x) => x.id === id);
      if (c && c.status === "pending") c.status = "failed";
    });
  }

  async listContributionsForOwner(ownerId: string, limit = 50) {
    const db = await readDb();
    const wishlists = new Map(db.wishlists.filter((w) => w.ownerId === ownerId).map((w) => [w.id, w]));
    const items = new Map(db.items.filter((i) => wishlists.has(i.wishlistId)).map((i) => [i.id, i]));
    return db.contributions
      .filter((c) => c.status === "succeeded" && items.has(c.wishlistItemId))
      .sort((a, b) => (b.confirmedAt ?? b.createdAt).localeCompare(a.confirmedAt ?? a.createdAt))
      .slice(0, limit)
      .map((c) => {
        const item = items.get(c.wishlistItemId)!;
        return {
          ...c,
          contributorName: c.isAnonymous ? null : c.contributorName,
          itemTitle: db.products.find((p) => p.id === item.productId)?.title ?? "",
          wishlistSlug: wishlists.get(item.wishlistId)!.slug,
        };
      });
  }

  async listSupporters(itemIds: string[]): Promise<Supporter[]> {
    const ids = new Set(itemIds);
    return (await readDb()).contributions
      .filter((c) => c.status === "succeeded" && ids.has(c.wishlistItemId))
      .sort((a, b) => (b.confirmedAt ?? b.createdAt).localeCompare(a.confirmedAt ?? a.createdAt))
      .map((c) => ({
        id: c.id,
        wishlistItemId: c.wishlistItemId,
        name: c.isAnonymous ? null : c.contributorName,
        message: c.message,
        amountCents: c.amountCents,
        createdAt: c.confirmedAt ?? c.createdAt,
      }));
  }

  async listNotifications(userId: string, limit = 30) {
    return (await readDb()).notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async markNotificationsRead(userId: string) {
    await mutateDb((db) => {
      for (const n of db.notifications) if (n.userId === userId && !n.readAt) n.readAt = now();
    });
  }
}
