import type { PaymentType } from "@/lib/constants/enums";
import { cn, formatPayment, paymentBadgeClass } from "@/lib/utils";

/**
 * The money line. Shown on EVERY card, the detail page and search
 * results — payment is never hidden behind a click.
 */
export function PaymentBadge({
  paymentType,
  amount,
  size = "sm",
}: {
  paymentType: PaymentType;
  amount: number | null;
  size?: "sm" | "lg";
}) {
  return (
    <span
      className={cn(
        "badge whitespace-nowrap",
        paymentBadgeClass(paymentType),
        size === "lg" && "px-3 py-1 text-sm",
      )}
    >
      {formatPayment(paymentType, amount)}
    </span>
  );
}
