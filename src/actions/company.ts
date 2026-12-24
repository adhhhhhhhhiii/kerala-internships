"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { companySchema } from "@/lib/validations/company";
import { firstMessage } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

function readForm(formData: FormData) {
  return companySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    website: formData.get("website"),
    district: formData.get("district"),
    techPark: formData.get("techPark"),
  });
}

/** Company signup step 2: create the (always pending) company row. */
export async function createCompany(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const profile = await requireRole("company");

  const parsed = readForm(formData);
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_user_id", profile.id)
    .maybeSingle();
  if (existing) return { error: "You already have a company profile" };

  const { error } = await supabase.from("companies").insert({
    owner_user_id: profile.id,
    name: parsed.data.name,
    description: parsed.data.description,
    website: parsed.data.website ?? null,
    district: parsed.data.district,
    tech_park: parsed.data.techPark ?? null,
    // status defaults to 'pending' — never set it here.
  });
  if (error) return { error: "Could not create the company. Try again." };

  revalidatePath("/company");
  redirect("/company");
}

/** Company profile edit (status is untouched — RLS + trigger enforce it). */
export async function updateCompany(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const profile = await requireRole("company");

  const parsed = readForm(formData);
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const companyId = z.uuid().safeParse(formData.get("companyId"));
  if (!companyId.success) return { error: "Invalid company" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
      website: parsed.data.website ?? null,
      district: parsed.data.district,
      tech_park: parsed.data.techPark ?? null,
    })
    .eq("id", companyId.data)
    .eq("owner_user_id", profile.id)
    .select("id");

  if (error) return { error: "Could not save the company. Try again." };
  if (!data || data.length === 0) return { error: "Company not found" };

  revalidatePath("/company");
  return { success: "Company profile updated" };
}
