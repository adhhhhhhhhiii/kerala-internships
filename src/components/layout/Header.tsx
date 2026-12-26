import Link from "next/link";
import { HeaderAuth } from "@/components/layout/HeaderAuth";

/**
 * The brand mark: a location pin with an upward arrow — “roles near you,
 * moving you up.” Drawn inline so the header costs no extra request and
 * stays crisp at any DPI. Swap the path here to change the logo.
 */
function LogoMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      width="30"
      height="30"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path
        d="M16 28C13.5 24.5 5 19.5 5 14A11 11 0 0 1 27 14C27 19.5 18.5 24.5 16 28Z"
        fill="#0b5d4a"
      />
      <path
        d="M16 19.6V10.4M11.7 14.7 16 10.4l4.3 4.3"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 md:gap-8 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-[-0.03em] text-ink"
        >
          <LogoMark />
          Kerala Internships
        </Link>
        <HeaderAuth />
      </div>
    </header>
  );
}
