import "server-only";
import { wishlistDefaults } from "./defaults";
import { randomUUID } from "node:crypto";
import type { DemoDb } from "./demo-store";
import type { Contribution, Merchant, Product, Profile, Wishlist, WishlistItem } from "./types";
import { BOL, IMG } from "../images";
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

/** A real bol.com product from lib/images.ts. */
const bol = (key: keyof typeof BOL, title: string, description: string, raised: number[], note?: string): SeedItem => ({
  title,
  description,
  url: BOL[key].url,
  merchant: "bol",
  image: BOL[key].image,
  price: BOL[key].price,
  raised,
  note,
});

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

  const person = (p: Omit<Profile, "id" | "createdAt" | "onboardedAt" | "payoutVerifiedAt" | "payoutAccountId">, email?: string): Profile => {
    const profile: Profile = { id: randomUUID(), createdAt: ago(24 * 60), onboardedAt: ago(24 * 60), payoutVerifiedAt: null, payoutAccountId: null, ...p };
    db.profiles.push(profile);
    if (email) db.accounts.push({ userId: profile.id, email, passwordHash: hashPassword(DEMO_LOGIN.password) });
    return profile;
  };

  let supporterIdx = 0;
  const list = (owner: Profile, w: Omit<Wishlist, "id" | "ownerId" | "createdAt" | "updatedAt" | keyof ReturnType<typeof wishlistDefaults>> & Partial<Wishlist>, items: SeedItem[]) => {
    const wishlist: Wishlist = { id: randomUUID(), ownerId: owner.id, createdAt: ago(24 * 20), updatedAt: ago(24), ...wishlistDefaults(w), ...w };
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
        priceCents: Math.round(s.price * 100),
        currency: "EUR",
        source: "manual",
        createdBy: owner.id,
      };
      db.products.push(product);
      const item: WishlistItem = {
        id: randomUUID(),
        wishlistId: wishlist.id,
        productId: product.id,
        targetCents: Math.round(s.price * 100),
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
          amountCents: Math.round(amount * 100),
          tipCents: i % 3 === 0 ? 100 : 0,
          currency: "EUR",
          status: "succeeded",
          paymentProvider: "demo",
          paymentReference: `demo_seed_${randomUUID().slice(0, 8)}`,
          createdAt: at,
          confirmedAt: at,
        };
        db.contributions.push(c);
      });
      const paid = s.raised.reduce((a, b) => a + Math.round(b * 100), 0);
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
      surpriseMode: "surprise",
      theme: "birthday",
      giftWrap: true,
      delivery: "on_date",
    },
    [
      bol("chair", "Fauteuil met hocker, lounge chair", "Zwart leer, walnoot hout. The one I've been dreaming about since forever.", [100, 50, 25, 150, 50, 50], "The big one. Every euro counts!"),
      bol("headphones", "Sony WH-1000XM5 koptelefoon", "Noise cancelling for the train and the open office. Black.", [50, 25, 100, 35]),
      bol("camera", "Fujifilm instax mini 13", "Dreamy Purple. For all the summer memories.", [50, 33]),
      bol("perfume", "DKNY Women eau de parfum, 100 ml", "My signature scent, running dangerously low.", [10, 20]),
      bol("sneakers", "Converse Chuck Taylor All Star Lift, rood", "Suede, size 39. Red, obviously.", []),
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
      surpriseMode: "open",
    },
    [
      bol("watch", "Daniel Wellington Petite Mini horloge", "19 mm, small and simple.", [20]),
      bol("books", "Atomic Habits, James Clear", "Everyone keeps telling me to read it.", []),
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
      surpriseMode: "open",
      theme: "wedding",
      shortfallRule: "gift_card",
    },
    [
      bol("luggage", "TRVLMORE kofferset, 3-delig", "For the honeymoon and every trip after.", [50, 30]),
      bol("sofa", "BEAUNIV fluwelen bank, groen", "241 cm with chaise longue. For lazy Sundays.", [100, 50, 100, 60]),
      bol("espresso", "De'Longhi Dedica Style EC685", "We'll make you a flat white.", [50, 48, 25, 25]),
      bol("turntable", "Audio-Technica AT-LP60X draaitafel", "First dance, on repeat.", [50, 70]),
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
      surpriseMode: "peek",
    },
    [
      bol("bike", "Popal Daily Dutch N3 stadsfiets", "Amsterdam essential. Göteborg Blue.", [100, 50, 50]),
      bol("lamp", "Rosnek booglamp met rotan kap", "Warm light for the reading corner.", [25, 25, 20]),
      bol("plant", "Monstera Deliciosa in jute mand", "Something green to keep alive.", [20, 13.99]),
    ],
  );

  // A couple of unread notifications so Emma's dashboard feels alive.
  const firstItem = db.items[0];
  db.notifications.push(
    {
      id: randomUUID(),
      userId: emma.id,
      type: "contribution_received",
      title: "Mila & Joep chipped in for Fauteuil met hocker, lounge chair",
      body: "Love you, enjoy every second.",
      data: { itemId: firstItem.id, wishlistSlug: "emma-turns-30" },
      readAt: null,
      createdAt: ago(5),
    },
    {
      id: randomUUID(),
      userId: emma.id,
      type: "wish_fulfilled",
      title: "Wish come true: Fujifilm instax mini 13",
      body: "2 people made this happen together.",
      data: { itemId: db.items[2].id, wishlistSlug: "emma-turns-30" },
      readAt: null,
      createdAt: ago(30),
    },
  );

  return db;
}
