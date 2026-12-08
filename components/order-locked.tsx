"use client";

import { CONTACT_WHATSAPP_URL } from "@/lib/site";
import { ContactButton } from "./contact-dialog";

/**
 * What /order shows to someone who has no price link — an old bookmark, an
 * address typed by hand, a link that has been used up.
 *
 * No price and no form, because there is nothing here they can pay. It says
 * how to get a link instead of only saying no.
 */
export function OrderLocked() {
  return (
    <main className="page-surface flex min-h-[70dvh] items-center justify-center px-6 py-24">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center ring-1 ring-neutral-90/10 sm:p-10">
        <h1 className="font-noi-grotesk text-[28px] leading-[1.1] tracking-[-0.025em] text-balance">
          Enrolment is by personal link
        </h1>
        <p className="mt-3 font-noi-grotesk text-[16px] leading-[1.45] tracking-[-0.015em] text-neutral-50">
          Send us an enquiry and our team will share a link with your price and
          payment options. If you already have a link, open it again and come
          back here.
        </p>
        <div className="mt-7 flex flex-col gap-3">
          <ContactButton
            id="order-locked-enquire"
            source="order-locked"
            className="inline-flex h-12 cursor-pointer items-center justify-center rounded-full bg-neutral-90 px-6 font-noi-grotesk text-[16px] leading-none font-medium text-white transition duration-150 hover:bg-neutral-100"
          >
            Enquire now
          </ContactButton>
          <a
            id="order-locked-whatsapp"
            href={CONTACT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center rounded-full border border-neutral-90 px-6 font-noi-grotesk text-[16px] leading-none font-medium transition duration-150 hover:bg-neutral-90/8"
          >
            Message us on WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}
