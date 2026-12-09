import type { ThemeId } from "./data/types";

/**
 * THEMES — one engine, many occasions. A theme is only a skin plus default copy:
 * the list, chipping in, money and gift day work the same for every theme.
 * Premium themes (wedding) are free during launch; `premium` marks where a
 * one-off upgrade can go later.
 */
export interface Theme {
  id: ThemeId;
  label: string;
  emoji: string;
  premium?: boolean;
  /** Page background behind the hero. */
  heroClass: string;
  /** Small decorative chip next to the title. */
  chipClass: string;
  /** Headline under the recipient's name for givers. */
  tagline: (firstName: string) => string;
  /** Suggested note when the recipient leaves the description empty. */
  placeholder: string;
}

export const THEMES: Theme[] = [
  {
    id: "classic",
    label: "Classic",
    emoji: "🎁",
    heroClass: "bg-cream",
    chipClass: "bg-oat text-ink",
    tagline: (n) => `A little from everyone. A lot for ${n}.`,
    placeholder: "Your presence is the real present. But if you’d like to give something…",
  },
  {
    id: "birthday",
    label: "Birthday",
    emoji: "🎉",
    heroClass: "bg-butter",
    chipClass: "bg-tomato text-white",
    tagline: (n) => `Let’s make ${n}’s birthday one to remember.`,
    placeholder: "Another year, another excuse to celebrate. Thank you for being part of it!",
  },
  {
    id: "baby",
    label: "New baby",
    emoji: "🍼",
    heroClass: "bg-lavender",
    chipClass: "bg-white text-burgundy",
    tagline: (n) => `Little one on the way. Help ${n} get ready.`,
    placeholder: "We can’t wait for you to meet our little one. Here’s what would help us most.",
  },
  {
    id: "wedding",
    label: "Wedding",
    emoji: "💍",
    premium: true,
    heroClass: "bg-burgundy text-cream",
    chipClass: "bg-butter text-burgundy",
    tagline: (n) => `Celebrate ${n}. Give together.`,
    placeholder: "Your presence is the real present. If you’d like to give something, here’s what would make our new life together even better.",
  },
];

export function getTheme(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** A sensible theme for an occasion, used until the recipient picks one. */
export function themeForOccasion(occasionId: string): ThemeId {
  if (occasionId === "birthday") return "birthday";
  if (occasionId === "baby") return "baby";
  if (occasionId === "wedding" || occasionId === "anniversary") return "wedding";
  return "classic";
}
