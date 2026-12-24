import Link from "next/link";
import { HeaderAuth } from "@/components/layout/HeaderAuth";

/**
 * Top navigation — fully static, so it renders with the cached page.
 * The session-aware links (and the Log in / avatar area) live in
 * <HeaderAuth />, which fetches /api/session from the browser.
 */
export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link
          href="/"
          className="text-lg font-extrabold tracking-tight text-blue-700"
        >
          Kerala<span className="text-zinc-900">Internships</span>
        </Link>
        <HeaderAuth />
      </div>
    </header>
  );
}
