import type { PaymentType } from "@/lib/constants/enums";

/** Tiny class-name joiner (no dependency needed for this app). */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/**
 * The money line shown on every card and detail page.
 *   stipend     -> "₹8,000/month stipend"
 *   free        -> "Free"
 *   student_pays-> "₹2,500 fee — paid by student"
 */
export function formatPayment(
  paymentType: PaymentType,
  amount: number | null,
): string {
  if (paymentType === "free") return "Free";
  const rupees = `₹${Math.round(amount ?? 0).toLocaleString("en-IN")}`;
  if (paymentType === "stipend") return `${rupees}/month stipend`;
  return `${rupees} fee — paid by student`;
}

/** Badge colour per payment type. */
export function paymentBadgeClass(paymentType: PaymentType): string {
  if (paymentType === "stipend") return "bg-accent-tint text-accent";
  if (paymentType === "free") return "bg-teal-tint text-teal-ink";
  return "bg-amber-tint text-amber-ink";
}

export function formatDuration(weeks: number): string {
  if (weeks === 1) return "1 week";
  if (weeks % 4 === 0 && weeks >= 4) {
    const months = weeks / 4;
    return `${months} month${months > 1 ? "s" : ""} (${weeks} weeks)`;
  }
  return `${weeks} weeks`;
}

export function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "A B" -> "AB" for avatar placeholders. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/** Split the comma-separated skills string into a clean list. */
export function skillList(skills: string | null): string[] {
  if (!skills) return [];
  return skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Strip characters that would break PostgREST's or=(...) filter syntax
 * and cap the length. Used by the internship search.
 */
export function sanitizeLike(value: string): string {
  return value
    .replace(/[,%()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

/** First Zod issue message, for friendly server-action errors. */
export function firstMessage(error: {
  issues: Array<{ message: string }>;
}): string {
  return error.issues[0]?.message ?? "Invalid input";
}
