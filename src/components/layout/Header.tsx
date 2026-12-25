import Link from "next/link";
import { HeaderAuth } from "@/components/layout/HeaderAuth";

/**
 * Top navigation - fully static, so it renders with the cached page.
 * The session-aware links (and the Log in / avatar area) live in
 * <HeaderAuth />, which fetches /api/session from the browser.
 */
export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-indigo-100/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm shadow-indigo-200">
            AI
          </span>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            OpenBot <span className="text-indigo-600">AI</span>
          </span>
        </Link>
        <HeaderAuth />
      </div>
    </header>
  );
}
