import { DEFAULT_PLAN, INDIA_PLAN, type PricingPlan } from "./pricing";

/**
 * The vocabulary of a custom-price link, with no database behind it, so the
 * client components can read it without pulling the MongoDB driver into the
 * browser bundle — the same split as lib/watch-states.ts and
 * lib/email-kinds.ts.
 */

/** The two currencies the gateways actually settle. */
export const OFFER_CURRENCIES = ["INR", "AED"] as const;
export type OfferCurrency = (typeof OFFER_CURRENCIES)[number];

/** The cookie that carries a code from the link to every other page. It holds
 *  the code and nothing else: the price is resolved from the database each
 *  time, so editing this by hand changes which offer you are asking for, never
 *  what it costs. */
export const OFFER_COOKIE = "offer";

/** What /api/offer/validate hands back — enough to render a price, and no
 *  more. */
export type ResolvedOffer = {
  code: string;
  amount: number;
  currency: OfferCurrency;
  originalAmount?: number;
  byCountry?: CountryPrices;
};

/** The two figures of a by-country link: rupees in India, dirhams everywhere
 *  else — the same split lib/pricing.ts makes for the standard plans. */
export type CountryPrices = { inr: number; aed: number };

/** What a link costs in a given country. A fixed link ignores the country —
 *  that is its promise. A by-country link picks its side here, and here only,
 *  so the page and the charge cannot disagree about which one applies. */
export function offerPriceFor(
  offer: { amount: number; currency: OfferCurrency; originalAmount?: number | null; byCountry?: CountryPrices | null },
  country: string | undefined | null,
): { amount: number; currency: OfferCurrency; originalAmount?: number } {
  if (!offer.byCountry) {
    return { amount: offer.amount, currency: offer.currency, originalAmount: offer.originalAmount ?? undefined };
  }
  const india = country === "IN";
  const amount = india ? offer.byCountry.inr : offer.byCountry.aed;
  // The standard plan's struck-through figure, dropped when the link's own
  // price is not actually below it.
  const reference = (india ? INDIA_PLAN : DEFAULT_PLAN).originalAmount;
  return {
    amount,
    currency: india ? "INR" : "AED",
    originalAmount: reference && reference > amount ? reference : undefined,
  };
}

/** "₹2,999", "AED 99" — matching the labels lib/pricing.ts writes by hand for
 *  the standard plans, so an offer price sits in the same sentence as a plan
 *  price without looking foreign. */
export function formatOfferAmount(amount: number, currency: OfferCurrency): string {
  const figure = Number.isInteger(amount)
    ? amount.toLocaleString("en-IN")
    : amount.toFixed(2);
  return currency === "INR" ? `₹${figure}` : `AED ${figure}`;
}

/**
 * Dresses an offer up as a pricing plan, so every component that already
 * renders a plan renders this instead without knowing offers exist.
 *
 * Razorpay only, deliberately. It settles both rupees and dirhams and is the
 * lead method on every standard plan, whereas Abzer is dirhams-and-the-Gulf
 * only — so an INR offer opened in Dubai would have no gateway that could
 * take it. One method here means a custom link behaves the same everywhere,
 * which is the entire point of it.
 */
export function offerToPlan(offer: ResolvedOffer, country?: string | null): PricingPlan {
  const price = offerPriceFor(offer, country);
  return {
    country: "OFFER",
    amount: price.amount,
    currency: price.currency,
    label: formatOfferAmount(price.amount, price.currency),
    originalLabel:
      price.originalAmount != null
        ? formatOfferAmount(price.originalAmount, price.currency)
        : undefined,
    originalAmount: price.originalAmount,
    methods: ["razorpay"],
  };
}
