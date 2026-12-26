"use client";

import Image from "next/image";
import { adCtaLabel, adHref, adImageUrl } from "@/lib/ads";
import { trackAd, useAdView } from "@/components/ads/useAdTracking";
import type { Ad } from "@/lib/types";

/**
 * Wide ad slot: the home banner and the top of the search results.
 *
 * Deliberately NOT a .card — dashed border, muted surface and a
 * "Sponsored" badge so it never reads as an internship listing. The
 * whole creative is not a link; only the button is, which keeps the
 * destination explicit and gives us one place to record the click.
 */
export function AdBanner({ ad }: { ad: Ad }) {
  const ref = useAdView(ad.id);

  return (
    <div
      ref={ref}
      data-ad-id={ad.id}
      className="flex flex-col gap-4 rounded-lg border border-dashed border-line-strong bg-surface-muted p-4 sm:flex-row sm:items-center"
    >
      <div className="relative aspect-[16/6] w-full shrink-0 overflow-hidden rounded-md border border-line bg-surface sm:aspect-[3/1] sm:w-52">
        <Image
          src={adImageUrl(ad.image_path)}
          alt={ad.sponsor_name}
          fill
          sizes="(min-width: 640px) 208px, 100vw"
          className="object-cover"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge border border-line-strong bg-surface text-ink-subtle">
            Sponsored
          </span>
          <span className="truncate text-xs font-medium text-ink-muted">
            {ad.sponsor_name}
          </span>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-ink">{ad.text}</p>

        <a
          href={adHref(ad)}
          target="_blank"
          rel="sponsored noopener"
          onClick={() => trackAd(ad.id, "click")}
          className="btn-primary mt-3"
        >
          {adCtaLabel(ad)}
        </a>
      </div>
    </div>
  );
}
