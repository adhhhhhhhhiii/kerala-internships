"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { studentProfileSchema } from "@/lib/validations/profile";
import { firstMessage } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Creates or updates the student's profile, and optionally replaces
 * the resume (PDF, max 5 MB) in the private `resumes` bucket at
 * "<uid>/resume.pdf".
 */
export async function saveStudentProfile(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const profile = await requireRole("student");

  const parsed = studentProfileSchema.safeParse({
    fullName: formData.get("fullName"),
    college: formData.get("college"),
    course: formData.get("course"),
    graduationYear: formData.get("graduationYear"),
    district: formData.get("district"),
    bio: formData.get("bio"),
    skills: formData.get("skills"),
  });
  if (!parsed.success) return { error: firstMessage(parsed.error) };
  const input = parsed.data;

  // Validate the resume before any write, so a rejected file never
  // leaves a half-saved profile behind.
  const file = formData.get("resume");
  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf") {
      return { error: "Resume must be a PDF file" };
    }
    if (file.size > MAX_RESUME_BYTES) {
      return { error: "Resume must be 5 MB or smaller" };
    }
  }

  const supabase = await createClient();

  // Upload first: storage is the step most likely to fail. If it fails,
  // no profile row has been touched yet.
  let resumePath: string | undefined;
  let resumeName: string | undefined;
  if (file instanceof File && file.size > 0) {
    resumePath = `${profile.id}/resume.pdf`;
    resumeName = file.name;
    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .upload(resumePath, file, {
        upsert: true,
        contentType: "application/pdf",
      });
    if (uploadError) {
      return { error: "Could not upload your resume. Try again." };
    }
  }

  const { error: nameError } = await supabase
    .from("profiles")
    .update({ full_name: input.fullName })
    .eq("id", profile.id);
  if (nameError) return { error: "Could not save your profile" };

  // One atomic upsert for the student row + resume pointer.
  const { error: studentError } = await supabase.from("students").upsert(
    {
      user_id: profile.id,
      college: input.college ?? null,
      course: input.course ?? null,
      graduation_year: input.graduationYear ?? null,
      district: input.district ?? null,
      bio: input.bio ?? null,
      skills: input.skills ?? null,
      ...(resumePath
        ? { resume_path: resumePath, resume_name: resumeName }
        : {}),
    },
    { onConflict: "user_id" },
  );
  if (studentError) {
    revalidatePath("/profile");
    revalidatePath("/profile/edit");
    revalidatePath("/internships");
    return { error: "Could not save your profile" };
  }

  revalidatePath("/profile");
  revalidatePath("/profile/edit");
  revalidatePath("/internships");
  return { success: "Profile saved" };
}
