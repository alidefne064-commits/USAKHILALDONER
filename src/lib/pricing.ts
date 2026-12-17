import type { Fulfillment } from "./types";

export interface PricingRules {
  deliveryFee: number;
  minOrder: number;
  freeDeliveryOver: number;
}

export interface Totals {
  subtotal: number;
  deliveryFee: number;
  total: number;
  /** Adrese teslimde minimum sepet tutarına ulaşmak için eksik kalan tutar (0 ise uygun). */
  missingForMinimum: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Sepet tutarı kuralları: gel-al ücretsizdir ve alt limiti yoktur. */
export function computeTotals(
  lines: { price: number; quantity: number }[],
  fulfillment: Fulfillment,
  rules: PricingRules,
): Totals {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
  if (fulfillment === "pickup" || subtotal === 0) {
    return { subtotal, deliveryFee: 0, total: subtotal, missingForMinimum: 0 };
  }
  const free = rules.freeDeliveryOver > 0 && subtotal >= rules.freeDeliveryOver;
  const deliveryFee = free ? 0 : round2(rules.deliveryFee);
  return {
    subtotal,
    deliveryFee,
    total: round2(subtotal + deliveryFee),
    missingForMinimum: round2(Math.max(0, rules.minOrder - subtotal)),
  };
}