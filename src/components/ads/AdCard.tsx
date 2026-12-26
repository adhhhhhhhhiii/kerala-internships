"use client";

import Image from "next/image";
import { adCtaLabel, adHref, adImageUrl } from "@/lib/ads";
import { trackAd, useAdView } from "@/components/ads/useAdTracking";
import type { Ad } from "@/lib/types";

/**
 * Inline ad that occupies one cell of the search-results grid.
 *
 * Deliberately horizontal and compact: a real <InternshipCard /> is only
 * about 150px tall, and because grid cells stretch, a tall ad would
 * inflate the listing beside it into a mostly-empty box. A thumbnail on
 * the left with the badge, copy and button on the right keeps the row
 * balanced while still being unmistakably not a listing — dashed border,
 * muted surface, "Sponsored" badge.
 *
 * The copy is clamped to two lines so a long sentence can never push the
 * card past its neighbours either.
 */
export function AdCard({ ad }: { ad: Ad }) {
  const ref = useAdView(ad.id);

  return (
    <div
      ref={ref}
      data-ad-id={ad.id}
      className="flex gap-3 rounded-lg border border-dashed border-line-strong bg-surface-muted p-4"
    >
      <div className="relative aspect-[4/3] w-24 shrink-0 self-start overflow-hidden rounded border border-line bg-surface sm:w-28">
        <Image
          src={adImageUrl(ad.image_path)}
          alt={ad.sponsor_name}
          fill
          sizes="(min-width: 640px) 112px, 96px"
          className="object-cover"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="badge border border-line-strong bg-surface text-ink-subtle">
            Sponsored
          </span>
          <span className="truncate text-xs font-medium text-ink-muted">
            {ad.sponsor_name}
          </span>
        </div>

        <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-ink">
          {ad.text}
        </p>

        <a
          href={adHref(ad)}
          target="_blank"
          rel="sponsored noopener"
          onClick={() => trackAd(ad.id, "click")}
          className="btn-secondary mt-2.5"
        >
          {adCtaLabel(ad)}
        </a>
      </div>
    </div>
  );
}
