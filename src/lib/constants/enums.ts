// Enumerations shared by the database CHECK constraints and the UI.
// Keep these in sync with supabase/migrations/*.sql.

export const ROLES = ["student", "company", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const MODES = ["onsite", "remote", "hybrid"] as const;
export type Mode = (typeof MODES)[number];

export const MODE_LABELS: Record<Mode, string> = {
  onsite: "On-site",
  remote: "Remote",
  hybrid: "Hybrid",
};

export const PAYMENT_TYPES = ["stipend", "free", "student_pays"] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

export const PAYMENT_LABELS: Record<PaymentType, string> = {
  stipend: "Stipend",
  free: "Free",
  student_pays: "Student pays fee",
};

export const COMPANY_STATUSES = ["pending", "approved", "rejected"] as const;
export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const COMPANY_STATUS_LABELS: Record<CompanyStatus, string> = {
  pending: "Awaiting approval",
  approved: "Approved",
  rejected: "Rejected",
};

export const INTERNSHIP_STATUSES = ["open", "closed"] as const;
export type InternshipStatus = (typeof INTERNSHIP_STATUSES)[number];

export const APPLICATION_STATUSES = [
  "applied",
  "shortlisted",
  "rejected",
  "selected",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: "Applied",
  shortlisted: "Shortlisted",
  rejected: "Rejected",
  selected: "Selected",
};

/** Tailwind classes per application status (StatusBadge). */
export const APPLICATION_STATUS_BADGES: Record<ApplicationStatus, string> = {
  applied: "bg-surface-muted text-ink-muted",
  shortlisted: "bg-amber-tint text-amber-ink",
  rejected: "bg-danger-tint text-danger-ink",
  selected: "bg-accent-tint text-accent",
};

export const COMPANY_STATUS_BADGES: Record<CompanyStatus, string> = {
  pending: "bg-amber-tint text-amber-ink",
  approved: "bg-accent-tint text-accent",
  rejected: "bg-danger-tint text-danger-ink",
};

// --- advertising -------------------------------------------------------

/** Where an ad is allowed to render. Kept in sync with the ads CHECK. */
export const AD_PLACEMENTS = [
  "home_banner",
  "search_banner",
  "search_card",
] as const;
export type AdPlacement = (typeof AD_PLACEMENTS)[number];

export const AD_PLACEMENT_LABELS: Record<AdPlacement, string> = {
  home_banner: "Home banner",
  search_banner: "Search banner",
  search_card: "Search results card",
};

export const AD_LINK_TYPES = ["website", "whatsapp"] as const;
export type AdLinkType = (typeof AD_LINK_TYPES)[number];

export const AD_LINK_LABELS: Record<AdLinkType, string> = {
  website: "Website",
  whatsapp: "WhatsApp",
};

export const AD_EVENT_KINDS = ["view", "click"] as const;
export type AdEventKind = (typeof AD_EVENT_KINDS)[number];

/** Duration filter ranges, matched against duration_weeks. */
export const DURATION_OPTIONS = [
  { value: "1-4", label: "1–4 weeks", min: 1, max: 4 },
  { value: "5-12", label: "5–12 weeks", min: 5, max: 12 },
  { value: "13+", label: "13+ weeks", min: 13, max: 52 },
] as const;

export type DurationOption = (typeof DURATION_OPTIONS)[number];

