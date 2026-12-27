import { offers, type Offer } from "./offers";

export const categories = ["All perks", "AI tools", "Cloud credits"] as const;
export type Category = typeof categories[number];
export const orders = ["Featured", "Name A–Z", "Highest credits"] as const;
export type Order = typeof orders[number];

export function selectOffers(ids: string[]) {
  return [...new Set(ids)].map(id => offers.find(offer => offer.id === id))
    .filter((offer): offer is Offer => offer !== undefined);
}

export function filterOffers(query: string, category: Category, order: Order) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = offers.filter(offer => {
    if (category !== categories[0] && category !== offer.category) return false;
    const text = [offer.name, offer.description, offer.category, offer.benefit, ...offer.tags].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (order === "Name A–Z") matches.sort((a, b) => a.name.localeCompare(b.name));
  if (order === "Highest credits") matches.sort((a, b) => (b.credits ?? 0) - (a.credits ?? 0));
  return matches;
}

export function estimate(monthly: number, months: number, cap: number) {
  if (![monthly, months, cap].every(n => Number.isFinite(n) && n >= 0)
      || !Number.isInteger(months) || months > 12 || months === 0 || monthly > 1e9) return null;
  const spend = Math.round(monthly * 100) / 100 * months;
  const savings = Math.min(spend, cap);
  return { spend, savings, remaining: Math.max(spend - savings, 0) };
}

export const usd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2,
});
