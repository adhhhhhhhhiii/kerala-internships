"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import type { ActionState } from "@/lib/types";
import type { ApplicationStatus } from "@/lib/constants/enums";

/**
 * Student applies. The insert itself re-checks everything through RLS
 * (open post, approved company, has resume, is a student) — the code
 * below only produces friendly error messages.
 */
export async function applyToInternship(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const profile = await requireRole("student");

  const id = z.uuid().safeParse(formData.get("internshipId"));
  if (!id.success) return { error: "Invalid internship" };

  const supabase = await createClient();

  const { data: student } = await supabase
    .from("students")
    .select("resume_path, resume_name")
    .eq("user_id", profile.id)
    .maybeSingle();

  if (!student?.resume_path) {
    return { error: "Upload your resume first, then apply." };
  }

  // Snapshot: copy the file to a per-application path BEFORE writing
  // the row, so the company always sees the document submitted here
  // even if the student re-uploads their resume later. The copy lands
  // in the student's own folder (RLS: resumes_insert_own).
  const applicationId = crypto.randomUUID();
  const snapshotPath = `${profile.id}/applications/${applicationId}.pdf`;

  const { error: copyError } = await supabase.storage
    .from("resumes")
    .copy(student.resume_path, snapshotPath);

  if (copyError) {
    // Missing/unreadable source file — fail before the row exists.
    return { error: "Could not submit your application. Try again." };
  }

  const { error } = await supabase.from("applications").insert({
    id: applicationId,
    internship_id: id.data,
    student_user_id: profile.id,
    resume_path: snapshotPath,
    resume_name: student.resume_name ?? "resume.pdf",
  });

  if (error) {
    // Best-effort cleanup of the copy we just made.
    await supabase.storage.from("resumes").remove([snapshotPath]);
    if (error.code === "23505") {
      return { error: "You have already applied to this internship." };
    }
    if (error.code === "42501") {
      return { error: "You cannot apply to this internship." };
    }
    return { error: "Could not submit your application. Try again." };
  }

  revalidatePath("/applications");
  revalidatePath(`/internships/${id.data}`);
  return { success: "Application submitted!" };
}

/** Company moves an applicant through the pipeline. */
export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus,
): Promise<{ error?: string }> {
  await requireRole("company");

  const id = z.uuid().safeParse(applicationId);
  const next = z
    .enum(["applied", "shortlisted", "rejected", "selected"])
    .safeParse(status);
  if (!id.success || !next.success) return { error: "Invalid input" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .update({ status: next.data })
    .eq("id", id.data)
    .select("id");

  if (error) return { error: "Could not update status" };
  if (!data || data.length === 0) return { error: "Applicant not found" };

  revalidatePath("/company/[id]/applicants", "page");
  revalidatePath("/applications");
  return {};
}

/**
 * Mint a 60-second signed URL for the applicant's resume. The row
 * lookup goes through RLS first (own internship only), so a company
 * can never obtain a URL for someone else's applicant.
 */
export async function getResumeSignedUrl(
  applicationId: string,
): Promise<{ url?: string; error?: string }> {
  await requireRole("company");

  const id = z.uuid().safeParse(applicationId);
  if (!id.success) return { error: "Invalid application" };

  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("resume_path")
    .eq("id", id.data)
    .maybeSingle();

  if (!data?.resume_path) return { error: "Resume not found" };

  const { data: signed, error } = await supabase.storage
    .from("resumes")
    .createSignedUrl(data.resume_path, 60);

  if (error || !signed) return { error: "Could not open resume" };
  return { url: signed.signedUrl };
}
