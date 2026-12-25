import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="card max-w-md p-8 text-center">
        <p className="text-4xl font-extrabold text-zinc-300">404</p>
        <h1 className="mt-2 text-lg font-bold text-slate-900">
          Page not found
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          This internship may have been closed, or the link is wrong.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/internships" className="btn-primary">
            Browse internships
          </Link>
          <Link href="/" className="btn-secondary">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
