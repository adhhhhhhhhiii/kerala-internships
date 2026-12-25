import Link from "next/link";
import { HeaderAuth } from "@/components/layout/HeaderAuth";

/**
 * Top navigation - fully static, so it renders with the cached page.
 * The session-aware links (and the Account / Sign in area) live in
 * <HeaderAuth />, which fetches /api/session from the browser.
 *
 * Three zones on a 1200px measure: wordmark, centred nav, one action.
 * The header is its own positioning context (sticky), which is what
 * <HeaderAuth />'s mobile drawer anchors against.
 */
export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-[-0.03em] text-ink"
        >
          Kerala Internships
        </Link>
        <HeaderAuth />
      </div>
    </header>
  );
}
