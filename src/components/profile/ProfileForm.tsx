"use client";

import { useActionState } from "react";
import { saveStudentProfile } from "@/actions/profile";
import { FormMessage } from "@/components/ui/FormMessage";
import { DISTRICTS } from "@/lib/constants/kerala";
import type { ActionState, Student } from "@/lib/types";

/** Student profile editor, including the PDF resume upload. */
export function ProfileForm({
  fullName,
  student,
}: {
  fullName: string;
  student: Student | null;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    saveStudentProfile,
    {},
  );

  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="label">
            Full name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            required
            maxLength={120}
            defaultValue={fullName}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="district" className="label">
            District
          </label>
          <select
            id="district"
            name="district"
            defaultValue={student?.district ?? ""}
            className="input"
          >
            <option value="">Prefer not to say</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="college" className="label">
            College
          </label>
          <input
            id="college"
            name="college"
            type="text"
            maxLength={160}
            defaultValue={student?.college ?? ""}
            placeholder="College of Engineering Trivandrum"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="course" className="label">
            Course & branch
          </label>
          <input
            id="course"
            name="course"
            type="text"
            maxLength={120}
            defaultValue={student?.course ?? ""}
            placeholder="B.Tech Computer Science"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="graduationYear" className="label">
            Graduation year
          </label>
          <input
            id="graduationYear"
            name="graduationYear"
            type="number"
            min={2024}
            max={2040}
            defaultValue={student?.graduation_year ?? ""}
            placeholder="2027"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="skills" className="label">
            Skills
          </label>
          <input
            id="skills"
            name="skills"
            type="text"
            maxLength={500}
            defaultValue={student?.skills ?? ""}
            placeholder="React, Python, SQL (comma separated)"
            className="input"
          />
        </div>
      </div>

      <div>
        <label htmlFor="bio" className="label">
          About you
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={4}
          maxLength={2000}
          defaultValue={student?.bio ?? ""}
          placeholder="A short paragraph about what you are looking for."
          className="input"
        />
      </div>

      <div className="rounded-md border border-line/80 bg-surface-muted p-4">
        <label htmlFor="resume" className="label">
          Resume (PDF, max 5 MB)
        </label>
        <input
          id="resume"
          name="resume"
          type="file"
          accept="application/pdf"
          className="block w-full text-sm text-ink-muted file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white hover:file:bg-accent-hover"
        />
        <p className="mt-2 text-xs text-ink-subtle">
          {student?.resume_name ? (
            <>
              Current resume:{" "}
              <span className="font-medium text-ink-muted">
                {student.resume_name}
              </span>
              . Choosing a new file replaces it.
            </>
          ) : (
            "No resume uploaded yet. You need one before you can apply."
          )}
        </p>
      </div>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Savingâ€¦" : "Save profile"}
      </button>
    </form>
  );
}

