import { cookies } from "next/headers";
import { OFFER_COOKIE } from "./offer-shape";
import { lookupOffer, type Offer } from "./offers";

/**
 * The server's half of "prices are by link only".
 *
 * lib/use-pricing-access.ts hides the price and the way to checkout from
 * anyone who has not opened one of the admin's links. That is presentation.
 * This is the check that makes it true: /order and every route that starts a
 * payment ask here, so typing the address or calling the API by hand gets the
 * same answer as the page does.
 */

/** Said to anyone who reaches checkout without a link. */
export const LINK_REQUIRED_ERROR =
  "Enrolment is by personal link. Send us an enquiry and our team will share yours.";

/** The live offer this request arrived on, or null — no cookie, an unknown
 *  code, one that has been switched off, or one already used up. */
export async function offerFromRequest(): Promise<Offer | null> {
  const code = (await cookies()).get(OFFER_COOKIE)?.value?.trim() ?? "";
  if (!code) return null;
  const lookup = await lookupOffer(code);
  return lookup.valid ? lookup.offer : null;
}
