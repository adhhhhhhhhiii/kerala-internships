import Link from "next/link";

/** Centred card shell for /login and /signup. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-4 block text-center text-lg font-extrabold tracking-tight text-indigo-600"
        >
          Kerala<span className="text-zinc-900">Internships</span>
        </Link>
        <div className="card p-6">{children}</div>
      </div>
    </div>
  );
}

