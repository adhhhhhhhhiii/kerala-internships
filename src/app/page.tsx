import { HomeHero } from "@/components/landing/HomeHero";

/**
 * The public home. Everyone gets the same hero — signed-out visitors
 * reach sign-in through the Account pill in the header, exactly like
 * the already-public /internships and /companies routes.
 *
 * Dropping the old getProfile() branch means this route no longer does
 * a per-visitor session lookup just to pick a landing variant.
 */
// Static, but re-rendered every 5 minutes so the hero's open-role counts
// and "latest internships" grid stay fresh without a per-visitor query.
export const revalidate = 300;

export default function HomePage() {
  return <HomeHero />;
}
