import { z } from "zod";
import { MAX_CONTRIBUTION_CENTS, MIN_CONTRIBUTION_CENTS, parseMoneyToCents } from "./money";
import { OCCASIONS } from "./occasions";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

const httpUrl = z
  .string()
  .trim()
  .min(1, "Paste the link to the product.")
  .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
  .refine((v) => {
    try {
      const u = new URL(v);
      return /^https?:$/.test(u.protocol) && u.hostname.includes(".");
    } catch {
      return false;
    }
  }, "That doesn't look like a web address.");

const optionalImageUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .transform((v) => v ?? null)
  .refine((v) => v === null || /^https:\/\//i.test(v) || v.startsWith("/api/files/"), "Use an https image link.");

export const signUpSchema = z.object({
  displayName: z.string().trim().min(1, "What should we call you?").max(60),
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(8, "Use at least 8 characters."),
});

export const logInSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password."),
});

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,24}$/, "3 to 24 characters: letters, numbers, dots or underscores.");

export const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Add your name.").max(60),
  username: usernameSchema,
  bio: optionalText(280),
});

export const wishlistSchema = z.object({
  title: z.string().trim().min(1, "Give your wishlist a name.").max(80),
  description: optionalText(600),
  occasionId: z.enum(OCCASIONS.map((o) => o.id) as [string, ...string[]]),
  eventDate: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null)
    .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Pick a date."),
  coverImageUrl: optionalImageUrl,
  visibility: z.enum(["public", "link", "private"]),
  surpriseMode: z.enum(["surprise", "peek", "open"]).default("surprise"),
  shortfallRule: z.enum(["cheaper_wish", "gift_card", "top_up", "refund"]).default("cheaper_wish"),
  leftoverRule: z.enum(["next_wish", "gift_card", "charity"]).default("next_wish"),
  theme: z.enum(["classic", "birthday", "baby", "wedding"]).default("classic"),
  giftWrap: z.boolean().default(false),
  delivery: z.enum(["self", "on_date"]).default("self"),
});

export const priceSchema = z
  .string()
  .trim()
  .min(1, "What does it cost?")
  .transform((v, ctx) => {
    const cents = parseMoneyToCents(v);
    if (cents === null || cents < 100) {
      ctx.addIssue({ code: "custom", message: "Enter a price of at least €1." });
      return z.NEVER;
    }
    if (cents > 5_000_000) {
      ctx.addIssue({ code: "custom", message: "That's a big wish! The maximum is €50,000." });
      return z.NEVER;
    }
    return cents;
  });

export const itemSchema = z.object({
  url: httpUrl,
  title: z.string().trim().min(1, "Name the product.").max(160),
  description: optionalText(2000),
  imageUrl: optionalImageUrl,
  priceCents: priceSchema,
  merchantName: optionalText(60),
  note: optionalText(280),
});

export const contributionSchema = z.object({
  itemId: z.uuid(),
  amountCents: z.coerce
    .number()
    .int()
    .min(MIN_CONTRIBUTION_CENTS, "The minimum is €1.")
    .max(MAX_CONTRIBUTION_CENTS, "The maximum per contribution is €10,000."),
  name: optionalText(60),
  message: optionalText(500),
  anonymous: z.boolean(),
  tipCents: z.coerce.number().int().min(0).max(500, "The tip is at most €5.").default(0),
});

export const thankYouSchema = z.string().trim().min(1, "Write a few words.").max(600, "Keep it under 600 characters.");

/** Flatten zod errors into { field: message }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export type FormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};
