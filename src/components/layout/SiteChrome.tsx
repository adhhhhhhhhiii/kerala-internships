"use client";

import Link from "next/link";
import { Header } from "./Header";
import type { ReactNode } from "react";

/**
 * The site chrome (header + footer) — shown on every route. The auth
 * screens are narrow centred cards, so they read fine inside it.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
    </>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-lg font-bold tracking-[-0.03em] text-ink">
              Kerala Internships
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              A focused directory connecting students across Kerala&apos;s 14
              districts with verified engineering, product, and design teams.
              Every role states stipend terms upfront.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold text-ink">Directory</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/internships" className="hover:text-ink">
                  All internships
                </Link>
              </li>
              <li>
                <Link href="/companies" className="hover:text-ink">
                  Companies
                </Link>
              </li>
              <li>
                <Link href="/applications" className="hover:text-ink">
                  My applications
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold text-ink">Major tech parks</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link
                  href="/internships?district=Ernakulam&techPark=Infopark"
                  className="hover:text-ink"
                >
                  Infopark, Ernakulam
                </Link>
              </li>
              <li>
                <Link
                  href="/internships?district=Thiruvananthapuram&techPark=Technopark"
                  className="hover:text-ink"
                >
                  Technopark, Thiruvananthapuram
                </Link>
              </li>
              <li>
                <Link
                  href="/internships?district=Kozhikode&techPark=Cyberpark"
                  className="hover:text-ink"
                >
                  Cyberpark, Kozhikode
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold text-ink">For teams</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/company/new" className="hover:text-ink">
                  Post an internship
                </Link>
              </li>
              <li>
                <Link href="/advertise" className="hover:text-ink">
                  Advertise with us
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-ink">
                  Admin review
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-ink">
                  Get started
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-xs text-ink-subtle sm:flex-row sm:items-center">
          <p>&copy; 2026 Kerala Internships</p>
          <p>Built for students and approved companies across Kerala</p>
        </div>
      </div>
    </footer>
  );
}
