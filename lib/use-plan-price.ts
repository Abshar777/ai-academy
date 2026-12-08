"use client";

import { useActivePlan } from "./use-plan";
import { usePricingUnlocked } from "./use-pricing-access";

/**
 * The current plan's display price ("₹1,499", "AED 99") — the visitor's
 * country plan, or the fixed figure on a custom link if they arrived on one
 * — so prose that quotes a price can't contradict what /order actually
 * charges.
 *
 * Client-side by design: the country lives in a cookie, and reading it in a
 * server component would opt the whole route out of static rendering. The
 * cookie read is deferred out of the effect body (same pattern as
 * enroll-bar.tsx) so the first client render still matches the server's.
 *
 * Null for a visitor who has no price link (lib/use-pricing-access.ts): there
 * is no figure to quote them, and the callers say something else instead.
 */
export function usePlanLabel(): string | null {
  const label = useActivePlan().label;
  return usePricingUnlocked() ? label : null;
}

/** What canned copy says in place of a sentence that quotes the price, to a
 *  visitor who has not been given one. */
export const PRICE_ON_ENQUIRY =
  "Pricing is shared by our team. Send us an enquiry and we'll get back to you with the details.";

/** Swaps the `{price}` token in canned copy for the live price label. With no
 *  label to give, a sentence built around the price is replaced whole — a gap
 *  where the figure was would read as a broken page. */
export function withPlanPrice(text: string, label: string | null): string {
  if (label === null) return text.includes("{price}") ? PRICE_ON_ENQUIRY : text;
  return text.replace(/\{price\}/g, label);
}
