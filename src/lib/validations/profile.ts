import { z } from "zod";
import { DISTRICTS } from "@/lib/constants/kerala";
import { optionalText } from "@/lib/validations/auth";

export const studentProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(120, "Name is too long"),
  college: optionalText(160),
  course: optionalText(120),
  graduationYear: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce
      .number({ error: "Enter a valid year" })
      .int("Enter a valid year")
      .min(2024, "Year must be 2024 or later")
      .max(2040, "Year must be 2040 or earlier")
      .optional(),
  ),
  district: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.enum(DISTRICTS).optional(),
  ),
  bio: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.string().trim().max(2000, "Keep the bio under 2000 characters").optional(),
  ),
  skills: optionalText(500),
});

export type StudentProfileInput = z.infer<typeof studentProfileSchema>;
