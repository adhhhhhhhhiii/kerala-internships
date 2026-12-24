import { requireRole } from "@/lib/auth";

/** Route guard: only company accounts may render this group. */
export default async function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("company");
  return <>{children}</>;
}
