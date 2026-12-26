import { createAnonClient } from "@/lib/supabase/anon";
import type { AdPlacement } from "@/lib/constants/enums";
import type { Ad } from "@/lib/types";

/**
 * How many ad slots a single page may fill. Search has two (one top
 * banner, one inline card); home has one. Never exceeded, and never
 * filled with the same creative twice on one page.
 */
export const MAX_ADS_PER_PAGE = 2;

/**
 * Reads ads for one placement as an anonymous visitor.
 *
 * Two things matter here:
 *
 *  1. It uses the cookie-less anon client, so the statically rendered
 *     home page stays static — a server client would call cookies() and
 *     force a per-request render.
 *  2. "Only currently active ads" is enforced by Row Level Security
 *     (ads_select_public), not by this function. The query is
 *     deliberately bare: security lives in one place, in the database.
 *
 * Returns [] when nothing matches, so callers can render no markup at
 * all rather than an empty box.
 */
export async function getAds(
  placement: AdPlacement,
  count: number,
): Promise<Ad[]> {
  if (count <= 0) return [];

  const supabase = createAnonClient();
  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .eq("placement", placement)
    .limit(100);

  if (error || !data || data.length === 0) return [];

  return shuffle(data as Ad[]).slice(0, count);
}

/**
 * PostgREST has no ORDER BY random(), and fetching every ad on every
 * render is not worth a SQL function — so shuffle in the app instead.
 * Fisher–Yates, unbiased.
 */
function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Public URL for a stored creative (the bucket is public). */
export function adImageUrl(imagePath: string): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return "";
  return `${raw.replace(/\/+$/, "")}/storage/v1/object/public/ads/${imagePath}`;
}

/**
 * Where the "Learn more" button goes. WhatsApp ads store bare digits
 * and are expanded to a wa.me deep link; website ads are used as-is
 * (the schema has already rejected anything not http/https).
 */
export function adHref(ad: Pick<Ad, "link_type" | "link">): string {
  return ad.link_type === "whatsapp"
    ? `https://wa.me/${ad.link}`
    : ad.link;
}

/** Button label that matches where the link actually goes. */
export function adCtaLabel(ad: Pick<Ad, "link_type">): string {
  return ad.link_type === "whatsapp" ? "Chat on WhatsApp" : "Learn more";
}
