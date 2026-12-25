"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "@/actions/auth";
import { initials } from "@/lib/utils";
import type { Profile } from "@/lib/types";

/**
 * Session-aware part of the header. The server renders the signed-out
 * view (instant, cacheable HTML); the browser then fetches /api/session
 * and swaps in the real links for logged-in users.
 *
 * This keeps every public page eligible for edge caching â€” the previous
 * server-side getProfile() here forced the whole site to render per
 * visitor.
 */
export function HeaderAuth() {
  const [profile, setProfile] = useState<Profile | null>(null);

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

  return (
    <>
      <nav className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-slate-600">
        <Link href="/internships" className="hover:text-indigo-600">
          Browse
        </Link>
        {profile?.role === "student" && (
          <>
            <Link href="/applications" className="hover:text-indigo-600">
              My applications
            </Link>
            <Link href="/profile" className="hover:text-indigo-600">
              Profile
            </Link>
          </>
        )}
        {profile?.role === "company" && (
          <Link href="/company" className="hover:text-indigo-600">
            Dashboard
          </Link>
        )}
        {profile?.role === "admin" && (
          <Link href="/admin" className="hover:text-indigo-600">
            Admin
          </Link>
        )}
      </nav>

      <div className="flex items-center gap-3 text-sm">
        {profile ? (
          <>
            <span className="hidden items-center gap-2 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-600">
                {initials(profile.full_name)}
              </span>
              <span className="max-w-[10rem] truncate font-medium text-slate-700">
                {profile.full_name}
              </span>
            </span>
            <form action={signOut}>
              <button type="submit" className="btn-secondary px-3! py-1.5!">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login" className="btn-secondary px-3! py-1.5!">
              Log in
            </Link>
            <Link href="/signup" className="btn-primary px-3! py-1.5!">
              Sign up
            </Link>
          </>
        )}
      </div>
    </>
  );
}

