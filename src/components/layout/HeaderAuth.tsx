"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { signOut } from "@/actions/auth";
import type { Profile } from "@/lib/types";

type NavItem = {
  label: string;
  href: string;
  active: (pathname: string) => boolean;
};

/**
 * Session-aware part of the header. The server renders the signed-out
 * view (instant, cacheable HTML); the browser then fetches /api/session
 * and swaps in the real links for logged-in users.
 *
 * This keeps every public page eligible for edge caching — the previous
 * server-side getProfile() here forced the whole site to render per
 * visitor.
 *
 * Nav and the account pill live together so the mobile drawer can share
 * one piece of state; the drawer is positioned against <header>, which
 * is sticky and therefore its own containing block.
 */
export function HeaderAuth() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let alive = true;
    fetch("/api/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data) setProfile(data.profile ?? null);
      })
      .catch(() => {
        /* signed-out stays the default on any failure */
      });
    return () => {
      alive = false;
    };
  }, []);

  const role = profile?.role;

  const items: NavItem[] = [
    { label: "Home", href: "/", active: (p) => p === "/" },
    {
      label: "Internships",
      href: "/internships",
      active: (p) => p.startsWith("/internships"),
    },
    {
      label: "Companies",
      href: "/companies",
      active: (p) => p.startsWith("/companies"),
    },
  ];

  if (role === "student") {
    items.push({
      label: "Applications",
      href: "/applications",
      active: (p) => p.startsWith("/applications") || p.startsWith("/profile"),
    });
  }
  if (role === "company" || role === "admin") {
    items.push({
      label: "Company",
      href: "/company",
      active: (p) => p.startsWith("/company"),
    });
  }
  if (role === "admin") {
    items.push({
      label: "Admin",
      href: "/admin",
      active: (p) => p.startsWith("/admin"),
    });
  }

  const linkClass = (active: boolean) =>
    active
      ? "relative shrink-0 whitespace-nowrap py-1 text-sm font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-[19px] after:h-[2px] after:bg-accent"
      : "relative shrink-0 whitespace-nowrap py-1 text-sm font-medium text-ink-muted transition-colors hover:text-ink";

  const accountHref = profile
    ? role === "company"
      ? "/company"
      : role === "admin"
        ? "/admin"
        : "/profile"
    : "/login";

  const accountLabel = profile ? "Account" : "Sign in";

  const accountButton = (
    <Link
      href={accountHref}
      className="inline-flex cursor-pointer items-center justify-center rounded-md bg-ink px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-accent"
    >
      {accountLabel}
    </Link>
  );

  return (
    <>
      {/* Mobile trigger. Sits first in the flex row (and is ordered ahead of
          the wordmark) so the bars land top-left on small screens; hidden
          from md up, where the centred nav takes over. */}
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        className="order-first inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line text-ink transition-colors hover:bg-surface-muted md:hidden"
      >
        {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Zone 2: primary navigation */}
      <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            aria-current={item.active(pathname) ? "page" : undefined}
            className={linkClass(item.active(pathname))}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Zone 3: one primary action. ml-auto pins it to the right edge on
          mobile — auto margins override justify-between, which is what stops
          the wordmark from being centred between the bars and this zone.
          Reset at md so the desktop row can go back to justify-between and
          keep the nav centred. */}
      <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
        {profile ? (
          <form action={signOut} className="hidden sm:block">
            <button
              type="submit"
              className="cursor-pointer rounded-md border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              Sign out
            </button>
          </form>
        ) : (
          <Link
            href="/signup"
            className="hidden cursor-pointer items-center justify-center rounded-md border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted sm:inline-flex"
          >
            Sign up
          </Link>
        )}

        <span className="hidden md:inline-flex">{accountButton}</span>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full border-t border-line bg-surface px-4 py-3 shadow-sm md:hidden"
        >
          <div className="flex flex-col divide-y divide-line">
            {items.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={item.active(pathname) ? "page" : undefined}
                className={`flex min-h-[44px] items-center text-sm ${
                  item.active(pathname)
                    ? "font-semibold text-accent"
                    : "font-medium text-ink-muted"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="flex flex-col gap-2 pt-3">
              {accountButton}
              {profile ? (
                <form action={signOut}>
                  <button
                    type="submit"
                    className="w-full cursor-pointer rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
                  >
                    Sign out
                  </button>
                </form>
              ) : (
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
                >
                  Sign up
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </>
  );
}
