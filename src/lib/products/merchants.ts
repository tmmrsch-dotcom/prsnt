// Known webshops. Purely cosmetic (nice names); any domain works.
// Affiliate and partner logic lives in lib/affiliates, never here.
const KNOWN: Record<string, string> = {
  "bol.com": "bol",
  "coolblue.nl": "Coolblue",
  "coolblue.be": "Coolblue",
  "amazon.nl": "Amazon",
  "amazon.de": "Amazon",
  "amazon.com": "Amazon",
  "amazon.co.uk": "Amazon",
  "fonq.nl": "fonQ",
  "wehkamp.nl": "Wehkamp",
  "ikea.com": "IKEA",
  "hema.nl": "HEMA",
  "zalando.nl": "Zalando",
  "mediamarkt.nl": "MediaMarkt",
  "apple.com": "Apple",
  "vitra.com": "Vitra",
  "hay.com": "HAY",
  "sonos.com": "Sonos",
  "bijenkorf.nl": "de Bijenkorf",
  "decathlon.nl": "Decathlon",
};

export function domainFromUrl(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export function merchantFromUrl(url: string, nameHint?: string | null): { domain: string; name: string } | null {
  const domain = domainFromUrl(url);
  if (!domain) return null;
  const known = KNOWN[domain];
  if (nameHint && nameHint.trim()) return { domain, name: nameHint.trim() };
  if (known) return { domain, name: known };
  const base = domain.split(".").slice(-2, -1)[0] ?? domain;
  return { domain, name: base.charAt(0).toUpperCase() + base.slice(1) };
}

export const SUGGESTED_MERCHANTS = ["bol", "Coolblue", "Amazon", "fonQ", "Wehkamp", "IKEA", "Zalando", "Apple"];
