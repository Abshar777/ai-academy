"use client";

import type { ReactNode } from "react";
import { usePlanLabel } from "@/lib/use-plan-price";

/**
 * Renders just the country-aware price label. A client island so the
 * server-rendered sections (hero.tsx's stat strip, curriculum-preview.tsx's
 * summary line) can quote the live price without the route going dynamic to
 * read cookies — see lib/use-plan-price.ts.
 *
 * A visitor with no price link gets `fallback` (nothing, by default), and
 * `before` — the words that only make sense in front of a figure, like " at "
 * — is dropped along with the price so the sentence still reads.
 */
export function PlanPrice({ before, fallback = null }: { before?: ReactNode; fallback?: ReactNode }) {
  const label = usePlanLabel();
  if (label === null) return <>{fallback}</>;
  return (
    <>
      {before}
      {label}
    </>
  );
}
