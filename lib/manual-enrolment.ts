/**
 * The choices on the admin's "Add student" form, shared by the form and the
 * route that checks what it sent. No imports, so the form can read them
 * without the route's database code following it into the browser.
 */

/** Each currency with the country an enrolment in it is filed under when the
 *  admin does not say — which is what the reports group by. */
export const MANUAL_CURRENCIES = [
  { code: "INR", country: "IN" },
  { code: "AED", country: "AE" },
] as const;

export const MANUAL_METHODS = ["Cash", "Bank transfer", "UPI", "Other"] as const;
