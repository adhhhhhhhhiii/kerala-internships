import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { signOut } from "@/actions/auth";
import { initials } from "@/lib/utils";

/** Top navigation — server component, reads the session per request. */
export async function Header() {
  const result = await getProfile();
  const profile = result?.profile ?? null;

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link
          href="/"
          className="text-lg font-extrabold tracking-tight text-blue-700"
        >
          Kerala<span className="text-zinc-900">Internships</span>
        </Link>

        <nav className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-zinc-600">
          <Link href="/internships" className="hover:text-blue-700">
            Browse
          </Link>
          {profile?.role === "student" && (
            <>
              <Link href="/applications" className="hover:text-blue-700">
                My applications
              </Link>
              <Link href="/profile" className="hover:text-blue-700">
                Profile
              </Link>
            </>
          )}
          {profile?.role === "company" && (
            <Link href="/company" className="hover:text-blue-700">
              Dashboard
            </Link>
          )}
          {profile?.role === "admin" && (
            <Link href="/admin" className="hover:text-blue-700">
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3 text-sm">
          {profile ? (
            <>
              <span className="hidden items-center gap-2 sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                  {initials(profile.full_name)}
                </span>
                <span className="max-w-[10rem] truncate font-medium text-zinc-700">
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
      </div>
    </header>
  );
}
