import { requireRole } from "@/lib/auth";

/** Route guard: only student accounts may render this group. */
export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("student");
  return <>{children}</>;
}
