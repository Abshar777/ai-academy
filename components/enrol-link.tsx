"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePricingUnlocked } from "@/lib/use-pricing-access";
import { useContact } from "./contact-dialog";

/**
 * Every "Join now" on the site.
 *
 * To a visitor who arrived on one of the admin's price links it is what it
 * always was: a link to /order. To everyone else there is no checkout to go
 * to, so the same button, in the same place with the same styling, opens the
 * enquiry dialog instead and says so.
 *
 * `href` exists for the header, whose one button points at /learn for someone
 * already enrolled. Anything other than /order is an ordinary link for
 * everybody.
 */
export function EnrolLink({
  href = "/order",
  id,
  className = "",
  source = "enrol",
  locked = "Enquire now",
  onClick,
  children,
}: {
  href?: string;
  id?: string;
  className?: string;
  /** Recorded with the enquiry, so it is clear which button it came from. */
  source?: string;
  /** What the button says to a visitor with no link. */
  locked?: ReactNode;
  onClick?: () => void;
  children: ReactNode;
}) {
  const unlocked = usePricingUnlocked();
  const { open } = useContact();

  if (href !== "/order" || unlocked) {
    return (
      <Link id={id} href={href} className={className} onClick={onClick}>
        {children}
      </Link>
    );
  }

  return (
    <button
      id={id}
      type="button"
      className={`cursor-pointer ${className}`}
      onClick={() => {
        onClick?.();
        open(source);
      }}
    >
      {locked}
    </button>
  );
}
