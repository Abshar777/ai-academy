"use client";

import { useOffer } from "./use-offer";

/**
 * Whether this visitor may be shown a price and taken to checkout.
 *
 * Prices are not public any more. They belong to the links the admin makes
 * (lib/offers.ts): someone who arrives on one sees the whole site as it used
 * to be, at that link's figure, and everyone else sees a site that describes
 * the programme and asks them to enquire.
 *
 * False until an offer has actually resolved — so the server-rendered page and
 * the first client render never carry a price, and the common case, a visitor
 * with no link, never sees one flash past.
 *
 * This only decides what is drawn. What may be charged is decided again on
 * the server (lib/offer-access.ts), because a hidden button is not a lock.
 */
export function usePricingUnlocked(): boolean {
  return useOffer() !== null;
}
