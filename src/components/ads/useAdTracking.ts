"use client";

import { useEffect, useRef } from "react";
import type { AdEventKind } from "@/lib/constants/enums";

const STORAGE_KEY = "ki_ad_visitor";

/**
 * Stable, anonymous id for this browser. Generated once and kept in
 * localStorage so a page reload is recognisable as the same visitor —
 * that is what lets the server collapse repeat impressions. It carries
 * no personal data; the server hashes it before it is ever stored.
 *
 * Falls back to a per-session id when storage is unavailable (private
 * mode with storage disabled, or a blocked context).
 */
let sessionFallback: string | null = null;

function visitorId(): string {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;
    const fresh = crypto.randomUUID();
    window.localStorage.setItem(STORAGE_KEY, fresh);
    return fresh;
  } catch {
    sessionFallback ??= crypto.randomUUID();
    return sessionFallback;
  }
}

/**
 * Fire one event at /api/ads/track. Always resolves: telemetry must
 * never block a click or throw into a render. keepalive lets the
 * request survive the navigation that a click triggers.
 */
export function trackAd(adId: string, kind: AdEventKind): void {
  try {
    void fetch("/api/ads/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ adId, kind, visitor: visitorId() }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* telemetry is best-effort */
  }
}

/**
 * Reports a single view once the element is at least half on screen —
 * so "views" means seen, not merely server-rendered. Returns a ref to
 * attach to the ad's root element.
 *
 * Disconnects after the first qualifying intersection: an ad should
 * count once per page load, not once per scroll pass.
 */
export function useAdView(adId: string): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // No IntersectionObserver (very old browser): count the view rather
    // than silently losing it.
    if (typeof IntersectionObserver === "undefined") {
      trackAd(adId, "view");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          trackAd(adId, "view");
        }
      },
      { threshold: 0.5 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [adId]);

  return ref;
}
