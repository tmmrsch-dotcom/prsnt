import "server-only";
import { randomUUID } from "node:crypto";
import type { DemoDb } from "./demo-store";
import type { Contribution, Merchant, Product, Profile, Wishlist, WishlistItem } from "./types";
import { IMG } from "../images";
import { hashPassword } from "../auth/password";

/** Demo login, shown on the login page in demo mode. */
export const DEMO_LOGIN = { email: "emma@prsnt.demo", password: "prsnt-demo" };

const daysFromNow = (d: number) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  return t.toISOString().slice(0, 10);
};
const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

type SeedItem = {
  title: string;
  description: string;
  url: string;
  merchant: string;
  image: string;
  price: number; // euros
  raised: number[]; // contribution amounts in euros
  note?: string;
};

const SUPPORTERS: [string | null, string | null][] = [
  ["Anna", "Happy birthday! Can't wait to see you use it."],
  ["Mila & Joep", "Love you, enjoy every second."],
  [null, "From a secret admirer 🤍"],
  ["Daan", null],
  ["Oma Riet", "Voor jou, lieverd!"],
  ["Sophie", "You deserve this."],
  ["Thijs", "Proost!"],
  [null, null],
  ["Lotte", "So happy for you."],
  ["Jasper", "Finally!"],
  ["Fleur", "Een beetje van iedereen ✨"],
  ["Bram", null],
];

export function buildSeed(): DemoDb {
  const db: DemoDb = {
    version: 1,
    accounts: [],
    profiles: [],
    merchants: [],
    products: [],
    wishlists: [],
    items: [],
    contributions: [],
    notifications: [],
  };

  const merchant = (name: string, domain: string): Merchant => {
    let m = db.merchants.find((x) => x.domain === domain);
    if (!m) {
      m = { id: randomUUID(), name, domain, isPartner: false };
      db.merchants.push(m);
    }
    return m;
  };

  const person = (p: Omit<Profile, "id" | "createdAt" | "onboardedAt">, email?: string): Profile => {
    const profile: Profile = { id: randomUUID(), createdAt: ago(24 * 60), onboardedAt: ago(24 * 60), ...p };
    db.profiles.push(profile);
    if (email) db.accounts.push({ userId: profile.id, email, passwordHash: hashPassword(DEMO_LOGIN.password) });
    return profile;
  };

  let supporterIdx = 0;
  const list = (owner: Profile, w: Omit<Wishlist, "id" | "ownerId" | "createdAt" | "updatedAt">, items: SeedItem[]) => {
    const wishlist: Wishlist = { id: randomUUID(), ownerId: owner.id, createdAt: ago(24 * 20), updatedAt: ago(24), ...w };
    db.wishlists.push(wishlist);
    items.forEach((s, position) => {
      const domain = new URL(s.url).hostname.replace(/^www\./, "");
      const product: Product = {
        id: randomUUID(),
        url: s.url,
        title: s.title,
        description: s.description,
        imageUrl: s.image,
        merchantId: merchant(s.merchant, domain).id,
        priceCents: s.price * 100,
        currency: "EUR",
        source: "manual",
        createdBy: owner.id,
      };
      db.products.push(product);
      const item: WishlistItem = {
        id: randomUUID(),
        wishlistId: wishlist.id,
        productId: product.id,
        targetCents: s.price * 100,
        fundedCents: 0,
        contributorCount: 0,
        currency: "EUR",
        note: s.note ?? null,
        position,
        status: "open",
        fundedAt: null,
        createdAt: ago(24 * 19),
      };
      db.items.push(item);
      s.raised.forEach((amount, i) => {
        const [name, message] = SUPPORTERS[supporterIdx++ % SUPPORTERS.length];
        const at = ago(6 + i * 17 + position * 5);
        const c: Contribution = {
          id: randomUUID(),
          wishlistItemId: item.id,
          contributorUserId: null,
          contributorName: name,
          message,
          isAnonymous: name === null,
          amountCents: amount * 100,
          currency: "EUR",
          status: "succeeded",
          paymentProvider: "demo",
          paymentReference: `demo_seed_${randomUUID().slice(0, 8)}`,
          createdAt: at,
          confirmedAt: at,
        };
        db.contributions.push(c);
      });
      const paid = s.raised.reduce((a, b) => a + b, 0) * 100;
      item.fundedCents = paid;
      item.contributorCount = s.raised.length;
      if (paid >= item.targetCents) {
        item.status = "funded";
        item.fundedAt = ago(30);
      }
    });
    return wishlist;
  };

  // --- People ------------------------------------------------------------
  const emma = person(
    { username: "emma", displayName: "Emma de Vries", avatarUrl: IMG.avatarEmma, bio: "Coffee, film cameras and long dinners." },
    "emma@prsnt.demo",
  );
  const samNoor = person({ username: "samandnoor", displayName: "Sam & Noor", avatarUrl: IMG.avatarSam, bio: "Getting married in June!" });
  const lucas = person({ username: "lucas", displayName: "Lucas Bakker", avatarUrl: IMG.avatarLucas, bio: "Just got the keys 🔑" });

  // --- Wishlists ---------------------------------------------------------
  list(
    emma,
    {
      slug: "emma-turns-30",
      title: "Emma turns 30",
      description: "Thirty, flirty and finally ready for a proper chair. Thank you for being part of it.",
      occasionId: "birthday",
      eventDate: daysFromNow(24),
      coverImageUrl: IMG.coverBirthday,
      visibility: "public",
    },
    [
      { title: "Lounge Chair & Ottoman", description: "The one I've been dreaming about since forever. Walnut and black leather.", url: "https://www.fonq.nl/product/lounge-chair", merchant: "fonQ", image: IMG.chair, price: 800, raised: [100, 50, 25, 150, 50, 50], note: "The big one. Every euro counts!" },
      { title: "Sony WH-1000XM5 Headphones", description: "Noise cancelling for the train and the open office.", url: "https://www.coolblue.nl/product/sony-wh-1000xm5", merchant: "Coolblue", image: IMG.headphones, price: 349, raised: [50, 25, 100, 35] },
      { title: "Instant Film Camera", description: "For all the summer memories.", url: "https://www.bol.com/nl/p/instant-camera", merchant: "bol", image: IMG.camera, price: 149, raised: [50, 49, 25, 25] },
      { title: "Eau de Parfum, 100 ml", description: "My signature scent, running dangerously low.", url: "https://www.bijenkorf.nl/parfum", merchant: "de Bijenkorf", image: IMG.perfume, price: 95, raised: [10, 20] },
      { title: "Classic Red Sneakers", description: "Size 39. Red, obviously.", url: "https://www.zalando.nl/sneakers", merchant: "Zalando", image: IMG.sneakers, price: 139, raised: [] },
    ],
  );

  list(
    emma,
    {
      slug: "emma-always",
      title: "Things I'd love",
      description: "My always-on list. For any time you feel like it.",
      occasionId: "always",
      eventDate: null,
      coverImageUrl: IMG.coverGifts,
      visibility: "link",
    },
    [
      { title: "Minimalist Watch", description: "Leather strap, white dial.", url: "https://www.wehkamp.nl/horloge", merchant: "Wehkamp", image: IMG.watch, price: 189, raised: [20] },
      { title: "A Stack of Good Books", description: "Surprise me.", url: "https://www.bol.com/nl/boeken", merchant: "bol", image: IMG.books, price: 60, raised: [] },
    ],
  );

  list(
    samNoor,
    {
      slug: "sam-and-noor",
      title: "Sam & Noor are getting married",
      description: "Your presence is the real present. But if you'd like to give something, here is what would make our new life together even better.",
      occasionId: "wedding",
      eventDate: daysFromNow(180),
      coverImageUrl: IMG.coverWedding,
      visibility: "public",
    },
    [
      { title: "Honeymoon flights to Lisbon", description: "Two tickets to sun, pastéis de nata and each other.", url: "https://www.klm.nl/", merchant: "KLM", image: IMG.travel, price: 1200, raised: [100, 150, 50, 100, 80] },
      { title: "Green Velvet Sofa", description: "For lazy Sundays.", url: "https://www.fonq.nl/product/velvet-sofa", merchant: "fonQ", image: IMG.sofa, price: 1890, raised: [250, 100, 300, 150, 200, 120] },
      { title: "Espresso Machine", description: "We'll make you a flat white.", url: "https://www.coolblue.nl/product/espresso", merchant: "Coolblue", image: IMG.espresso, price: 649, raised: [200, 150, 99, 200] },
      { title: "Turntable", description: "First dance, on repeat.", url: "https://www.bol.com/nl/p/turntable", merchant: "bol", image: IMG.turntable, price: 299, raised: [50, 70] },
    ],
  );

  list(
    lucas,
    {
      slug: "lucas-new-home",
      title: "New Home",
      description: "Empty walls, big plans. Help me make it feel like home.",
      occasionId: "housewarming",
      eventDate: daysFromNow(40),
      coverImageUrl: IMG.coverHome,
      visibility: "public",
    },
    [
      { title: "City Bike", description: "Amsterdam essential.", url: "https://www.decathlon.nl/fiets", merchant: "Decathlon", image: IMG.bike, price: 1050, raised: [100, 50, 150] },
      { title: "Arc Floor Lamp", description: "Warm light for the reading corner.", url: "https://www.ikea.com/nl/lamp", merchant: "IKEA", image: IMG.lamp, price: 229, raised: [25, 25, 50] },
      { title: "Big Leafy Plant", description: "Something green to keep alive.", url: "https://www.hema.nl/plant", merchant: "HEMA", image: IMG.plant, price: 65, raised: [25, 40] },
    ],
  );

  // A couple of unread notifications so Emma's dashboard feels alive.
  const firstItem = db.items[0];
  db.notifications.push(
    {
      id: randomUUID(),
      userId: emma.id,
      type: "contribution_received",
      title: "Mila & Joep chipped in for Lounge Chair & Ottoman",
      body: "Love you, enjoy every second.",
      data: { itemId: firstItem.id, wishlistSlug: "emma-turns-30" },
      readAt: null,
      createdAt: ago(5),
    },
    {
      id: randomUUID(),
      userId: emma.id,
      type: "wish_fulfilled",
      title: "Wish fulfilled: Instant Film Camera",
      body: "4 people made this happen together.",
      data: { itemId: db.items[2].id, wishlistSlug: "emma-turns-30" },
      readAt: null,
      createdAt: ago(30),
    },
  );

  return db;
}
