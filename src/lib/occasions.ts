import type { Occasion } from "./data/types";

// Mirrors the seed rows in supabase/migrations/0001_prsnt_schema.sql
export const OCCASIONS: Occasion[] = [
  { id: "birthday", label: "Birthday" },
  { id: "wedding", label: "Wedding" },
  { id: "housewarming", label: "Housewarming" },
  { id: "baby", label: "Baby shower" },
  { id: "christmas", label: "Christmas" },
  { id: "anniversary", label: "Anniversary" },
  { id: "graduation", label: "Graduation" },
  { id: "goal", label: "Personal goal" },
  { id: "other", label: "Something else" },
  { id: "always", label: "Always-on wishlist" },
];

export const OCCASION_STYLE: Record<string, { bg: string; fg: string; emoji: string }> = {
  birthday: { bg: "bg-butter", fg: "text-ink", emoji: "🎂" },
  wedding: { bg: "bg-lavender", fg: "text-burgundy", emoji: "💍" },
  housewarming: { bg: "bg-orange", fg: "text-ink", emoji: "🏡" },
  baby: { bg: "bg-lavender", fg: "text-ink", emoji: "🍼" },
  christmas: { bg: "bg-tomato", fg: "text-cream", emoji: "🎄" },
  anniversary: { bg: "bg-burgundy", fg: "text-cream", emoji: "🥂" },
  graduation: { bg: "bg-cobalt", fg: "text-cream", emoji: "🎓" },
  goal: { bg: "bg-cobalt", fg: "text-cream", emoji: "✨" },
  other: { bg: "bg-oat", fg: "text-ink", emoji: "🎁" },
  always: { bg: "bg-ink", fg: "text-cream", emoji: "♾️" },
};

export function occasionLabel(id: string) {
  return OCCASIONS.find((o) => o.id === id)?.label ?? "Wishlist";
}
