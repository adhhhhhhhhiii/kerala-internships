/** Big keyword box used on the home hero. Plain GET form -> /internships */
export function SearchBar({ initialQuery = "" }: { initialQuery?: string }) {
  return (
    <form action="/internships" method="get" className="w-full">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          name="q"
          defaultValue={initialQuery}
          placeholder="Search by title, skill or keyword…"
          aria-label="Search internships"
          className="input py-3! text-base shadow-sm"
        />
        <button type="submit" className="btn-primary py-3! sm:w-auto">
          Search
        </button>
      </div>
    </form>
  );
}
