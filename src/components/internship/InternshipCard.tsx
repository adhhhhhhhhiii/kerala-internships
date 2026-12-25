import Link from "next/link";
import { PaymentBadge } from "@/components/internship/PaymentBadge";
import { MODE_LABELS } from "@/lib/constants/enums";
import { formatDate, formatDuration, skillList } from "@/lib/utils";
import type { InternshipWithCompany } from "@/lib/types";

/** One search-result card. Payment is the most prominent line. */
export function InternshipCard({ item }: { item: InternshipWithCompany }) {
  const skills = skillList(item.skills).slice(0, 4);

  return (
    <Link
      href={`/internships/${item.id}`}
      className="card block p-4 transition-colors hover:border-indigo-200 hover:shadow-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-500">
            {item.companies.name}
          </p>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900">
            {item.title}
          </h3>
        </div>
        <PaymentBadge paymentType={item.payment_type} amount={item.amount} />
      </div>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
        <span>
          {item.district}
          {item.tech_park ? ` Â· ${item.tech_park}` : ""}
        </span>
        <span>{MODE_LABELS[item.mode]}</span>
        <span>{formatDuration(item.duration_weeks)}</span>
      </div>

      {skills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <span
              key={skill}
              className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      {item.apply_by && (
        <p className="mt-2 text-xs font-medium text-indigo-600">
          Apply by {formatDate(item.apply_by)}
        </p>
      )}
    </Link>
  );
}

