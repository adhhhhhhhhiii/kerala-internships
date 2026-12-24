import { APPLICATION_STATUS_BADGES, APPLICATION_STATUS_LABELS, type ApplicationStatus } from "@/lib/constants/enums";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <span className={cn("badge", APPLICATION_STATUS_BADGES[status], className)}>
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  );
}
