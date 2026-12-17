import { NextResponse } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { isValidEmail, isValidName, isValidPhone } from "@/lib/contact-validation";
import { hasLiveEnrollment, recordEnrollment } from "@/lib/enrollments";
import { grantCourseAccess, isCourseAccessConfigured } from "@/lib/course-access";
import { sendInvoiceEmail } from "@/lib/email";
import { MANUAL_CURRENCIES, MANUAL_METHODS } from "@/lib/manual-enrolment";

export const runtime = "nodejs";

/** Above any real course fee, and low enough to catch a figure typed in
 *  paise or fils by mistake. */
const MAX_AMOUNT = 1_000_000;

/**
 * Adds a student by hand: someone who paid in cash or by bank transfer, so no
 * gateway ever recorded them.
 *
 * Course access is granted first and the payment recorded second. A grant
 * that fails stops here with nothing written, so the admin can simply try
 * again; the other order would leave a payment on the books for someone who
 * cannot open the course, and a retry would count it twice. The grant itself
 * is keyed on the address, so trying again never produces a second one.
 */
export async function POST(request: Request) {
  if (!(await isAdminRequestAuthenticated())) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

  const name = text(body?.name);
  const email = text(body?.email).toLowerCase();
  const phone = text(body?.phone);
  const currency = text(body?.currency).toUpperCase();
  const method = text(body?.method);
  const amount = Number(body?.amount);

  if (!isValidName(name)) {
    return NextResponse.json({ error: "Give the student's name." }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
  }
  if (phone && !isValidPhone(phone)) {
    return NextResponse.json({ error: "That phone number doesn't look right." }, { status: 400 });
  }
  if (!MANUAL_CURRENCIES.some((c) => c.code === currency)) {
    return NextResponse.json({ error: "Pick INR or AED." }, { status: 400 });
  }
  if (!MANUAL_METHODS.includes(method as (typeof MANUAL_METHODS)[number])) {
    return NextResponse.json({ error: "Pick how they paid." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_AMOUNT) {
    return NextResponse.json({ error: "Give the amount they paid, zero or more." }, { status: 400 });
  }

  const country =
    text(body?.country).toUpperCase().slice(0, 2) ||
    MANUAL_CURRENCIES.find((c) => c.code === currency)!.country;
  const amountMinorUnits = Math.round(amount * 100);

  /* Asked rather than refused: the same person paying twice is unusual, not
     impossible, and the admin is the one who knows which this is. */
  if (body?.allowDuplicate !== true && (await hasLiveEnrollment(email))) {
    return NextResponse.json(
      { error: "This email already has a payment recorded.", duplicate: true },
      { status: 409 },
    );
  }

  if (!isCourseAccessConfigured()) {
    return NextResponse.json(
      { error: "The course service isn't connected, so access can't be given from here." },
      { status: 503 },
    );
  }

  const { handoffToken } = await grantCourseAccess({
    email,
    name,
    phone: phone || undefined,
    country,
    source: "manual",
    orderRef: `manual:${email}`,
  });
  // The API answers every successful grant with a ticket, so none means it
  // did not answer — see lib/course-access.ts, which swallows the reason.
  if (handoffToken === null) {
    return NextResponse.json(
      { error: "Couldn't give course access just now. Nothing was saved — try again." },
      { status: 502 },
    );
  }

  const { created, id } = await recordEnrollment({
    name,
    email,
    ...(phone ? { phone } : {}),
    country,
    amountMinorUnits,
    currency,
    source: "manual",
    manualMethod: method,
  });

  let emailSent = false;
  if (body?.sendReceipt !== false) {
    try {
      const result = await sendInvoiceEmail({
        name,
        email,
        amountMinorUnits,
        currency,
        paymentId: `manual (${method})`,
        orderId: `manual-${Date.now()}`,
      });
      emailSent = result.sent;
    } catch (err) {
      console.error("[admin] Failed to send receipt for a manual enrolment", err);
    }
  }

  return NextResponse.json({ ok: true, recorded: created, emailSent, id: id ?? null });
}
