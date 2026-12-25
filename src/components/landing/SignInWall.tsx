import Link from "next/link";
import { SignInForm } from "./SignInForm";

/**
 * The landing page when nobody is signed in: a dark, Higgsfield-style
 * sign-in wall. The sign-in form is the focus; the rest of the site
 * stays reachable through the links at the bottom.
 */
export function SignInWall({ error }: { error?: string }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#05060a] text-slate-200">
      {/* ambient glows */}
      <div aria-hidden="true" className="orb orb-1" />
      <div aria-hidden="true" className="orb orb-2" />
      <div aria-hidden="true" className="orb orb-3" />

      {/* wordmark */}
      <div className="relative z-10 flex w-full items-center justify-center px-4 pt-6">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
          Kerala Internships
        </span>
      </div>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-16">
        <div className="w-full max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300">
            Find internships across Kerala
          </p>
          <h1 className="font-display mt-4 text-4xl font-black tracking-tight text-white sm:text-6xl">
            Find your next{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              IT internship
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Kerala Internships connects students with companies across Kochi,
            Thiruvananthapuram and beyond. Sign in to browse openings, apply in
            minutes and track every application.
          </p>

          {/* sign-in card */}
          <div className="mx-auto mt-10 w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/50 backdrop-blur sm:p-8">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-white">Welcome back</h2>
              <p className="mt-1 text-sm text-slate-400">
                Log in to continue your search.
              </p>
            </div>
            {error ? (
              <p className="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
                {error}
              </p>
            ) : null}
            <SignInForm />
          </div>
        </div>
      </main>

      <footer className="relative z-10 flex w-full items-center justify-center gap-6 px-4 pb-8 text-sm">
        <Link
          href="/internships"
          className="text-slate-500 transition hover:text-slate-300"
        >
          Browse internships
        </Link>
        <span className="text-slate-600">•</span>
        <Link
          href="/companies"
          className="text-slate-500 transition hover:text-slate-300"
        >
          Companies
        </Link>
      </footer>
    </div>
  );
}
