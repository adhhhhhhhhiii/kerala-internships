"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { internshipSchema } from "@/lib/validations/internship";
import { firstMessage } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

function readForm(formData: FormData) {
  return internshipSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    skills: formData.get("skills"),
    district: formData.get("district"),
    techPark: formData.get("techPark"),
    mode: formData.get("mode"),
    durationWeeks: formData.get("durationWeeks"),
    paymentType: formData.get("paymentType"),
    amount: formData.get("amount"),
    applyBy: formData.get("applyBy"),
  });
}

/** The caller's company row (RLS ensures it is theirs). */
async function myCompany() {
  const profile = await requireRole("company");
  const supabase = await createClient();
  const { data } = await supabase
    .from("companies")
    .select("id, status")
    .eq("owner_user_id", profile.id)
    .maybeSingle();
  return { profile, supabase, company: data ?? null };
}

export async function createInternship(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, company } = await myCompany();
  if (!company) return { error: "Create your company profile first" };

  const parsed = readForm(formData);
  if (!parsed.success) return { error: firstMessage(parsed.error) };
  const input = parsed.data;

  const { error } = await supabase.from("internships").insert({
    company_id: company.id,
    title: input.title,
    description: input.description,
    skills: input.skills ?? "",
    district: input.district,
    tech_park: input.techPark ?? null,
    mode: input.mode,
    duration_weeks: input.durationWeeks,
    payment_type: input.paymentType,
    amount: input.paymentType === "free" ? null : input.amount,
    apply_by: input.applyBy ?? null,
    // status defaults to 'open'. Posts of a pending company stay
    // invisible to the public until the admin approves the company.
  });
  if (error) return { error: "Could not create the post. Try again." };

  revalidatePath("/company");
  revalidatePath("/internships");
  redirect("/company");
}

export async function updateInternship(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await myCompany();

  const id = z.uuid().safeParse(formData.get("internshipId"));
  if (!id.success) return { error: "Invalid internship" };

  const parsed = readForm(formData);
  if (!parsed.success) return { error: firstMessage(parsed.error) };
  const input = parsed.data;

  const { data, error } = await supabase
    .from("internships")
    .update({
      title: input.title,
      description: input.description,
      skills: input.skills ?? "",
      district: input.district,
      tech_park: input.techPark ?? null,
      mode: input.mode,
      duration_weeks: input.durationWeeks,
      payment_type: input.paymentType,
      amount: input.paymentType === "free" ? null : input.amount,
      apply_by: input.applyBy ?? null,
    })
    .eq("id", id.data)
    .select("id");

  if (error) return { error: "Could not save the post. Try again." };
  if (!data || data.length === 0) return { error: "Internship not found" };

  revalidatePath("/company");
  revalidatePath("/internships");
  revalidatePath(`/internships/${id.data}`);
  return { success: "Post updated" };
}

/** Open/close toggle used from the company dashboard. */
export async function setInternshipStatus(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await myCompany();

  const id = z.uuid().safeParse(formData.get("internshipId"));
  const status = z
    .enum(["open", "closed"])
    .safeParse(formData.get("status"));
  if (!id.success || !status.success) return { error: "Invalid input" };

  const { data, error } = await supabase
    .from("internships")
    .update({ status: status.data })
    .eq("id", id.data)
    .select("id");

  if (error) return { error: "Could not update the post. Try again." };
  if (!data || data.length === 0) return { error: "Post not found" };

  revalidatePath("/company");
  revalidatePath("/internships");
  revalidatePath(`/internships/${id.data}`);
  return {};
}
