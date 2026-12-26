import type {
  AdLinkType,
  AdPlacement,
  ApplicationStatus,
  CompanyStatus,
  InternshipStatus,
  Mode,
  PaymentType,
  Role,
} from "@/lib/constants/enums";

// Row types mirroring the database tables (kept hand-written and small —
// supabase gen types can be added later if the schema grows).

export interface Profile {
  id: string;
  role: Role;
  full_name: string;
  created_at: string;
  /**
   * False only for OAuth (Google) signups, which arrive without a role
   * and must claim student/company once on /choose-role. Email signups
   * are created confirmed, and the DB refuses to flip this flag from
   * anywhere except that one claim.
   */
  role_confirmed: boolean;
}

export interface Student {
  user_id: string;
  college: string | null;
  course: string | null;
  graduation_year: number | null;
  district: string | null;
  bio: string | null;
  skills: string | null;
  resume_path: string | null;
  resume_name: string | null;
  updated_at: string;
}

export interface Company {
  id: string;
  owner_user_id: string;
  name: string;
  description: string;
  website: string | null;
  district: string;
  tech_park: string | null;
  status: CompanyStatus;
  rejection_reason: string | null;
  created_at: string;
}

export interface Internship {
  id: string;
  company_id: string;
  title: string;
  description: string;
  skills: string;
  district: string;
  tech_park: string | null;
  mode: Mode;
  duration_weeks: number;
  payment_type: PaymentType;
  amount: number | null;
  apply_by: string | null;
  status: InternshipStatus;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  internship_id: string;
  student_user_id: string;
  resume_path: string;
  resume_name: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

/** Internship joined with its company (what search results return). */
export type InternshipWithCompany = Internship & {
  companies: Pick<Company, "id" | "name" | "district" | "tech_park" | "status">;
};

/** Row shape used on the student's "My applications" page. */
export type ApplicationWithInternship = Application & {
  internships: Pick<
    Internship,
    "id" | "title" | "district" | "mode" | "payment_type" | "amount"
  > & { companies: Pick<Company, "id" | "name"> };
};

/** A sponsored creative, as the public read policy exposes it. */
export interface Ad {
  id: string;
  sponsor_name: string;
  image_path: string;
  text: string;
  link_type: AdLinkType;
  link: string;
  placement: AdPlacement;
  starts_on: string;
  ends_on: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/** One row of public.ad_stats() — totals for the admin table. */
export interface AdStats {
  ad_id: string;
  views: number;
  clicks: number;
}

/** Common shape returned by server actions used with useActionState. */
export interface ActionState {
  error?: string;
  success?: string;
}
