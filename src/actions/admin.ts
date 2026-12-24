"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import type { ActionState } from "@/lib/types";

/**
 * Admin approves or rejects a company. Guarded three ways:
 *   1. requireRole('admin') — the caller's profile must say admin
 *      (role is only ever set by the SQL seed script),
 *   2. RLS "companies_update_admin" policy also checks is_admin(),
 *   3. the 00002 trigger blocks status changes from non-admin JWTs.
 */
async function decide(
  formData: FormData,
  status: "approved" | "rejected",
): Promise<ActionState> {
  await requireRole("admin");

  const id = z.uuid().safeParse(formData.get("companyId"));
  if (!id.success) return { error: "Invalid company" };

  const reason =
    status === "rejected"
      ? String(formData.get("reason") ?? "").trim().slice(0, 500) ||
        "Does not meet our listing guidelines."
      : null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .update({ status, rejection_reason: reason })
    .eq("id", id.data)
    .select("id");

  if (error) return { error: "Could not update the company. Try again." };
  if (!data || data.length === 0) return { error: "Company not found" };

  revalidatePath("/admin");
  revalidatePath("/company");
  revalidatePath("/internships");
  return {};
}

export async function approveCompany(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return decide(formData, "approved");
}

export async function rejectCompany(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return decide(formData, "rejected");
}
