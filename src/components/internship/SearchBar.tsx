/** Big keyword box used on the home hero. Plain GET form -> /internships */
export function SearchBar({ initialQuery = "" }: { initialQuery?: string }) {
  return (
    <form action="/internships" method="get" className="w-full">
      <div className="flex flex-col gap-2 rounded-2xl bg-white/95 p-2 shadow-xl shadow-indigo-950/10 ring-1 ring-white/40 backdrop-blur sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            name="q"
            defaultValue={initialQuery}
            placeholder="Search role, skill, or company..."
            aria-label="Search internships"
            className="min-w-0 w-full bg-transparent py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <button type="submit" className="btn-primary w-full rounded-xl px-6 py-3! sm:w-auto">
          Search
        </button>
      </div>
    </form>
  );
}
