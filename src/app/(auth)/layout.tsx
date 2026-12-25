/** Wraps the auth screens (signup, forgot-password, ...) in a centred, narrow card. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:py-14">
      <div className="mb-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">Welcome</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Kerala Internships</h1>
        <p className="mt-1 text-sm text-slate-600">Sign in or create an account to continue.</p>
      </div>
      <div className="card p-6 sm:p-7">{children}</div>
    </div>
  );
}
