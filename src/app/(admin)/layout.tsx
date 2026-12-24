import { requireRole } from "@/lib/auth";

/** Route guard: only the SQL-seeded admin may render this group. */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("admin");
  return <>{children}</>;
}
