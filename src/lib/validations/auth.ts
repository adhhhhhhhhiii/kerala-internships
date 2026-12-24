import { z } from "zod";

/** Trimmed text that treats "" as "not provided". */
export const optionalText = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.string().trim().max(max).optional(),
  );

export const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Password is required").max(128),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(120, "Name is too long"),
  email: z.email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(128, "Password is too long"),
  // 'admin' is not an option here, and the database trigger would
  // reject it anyway — only student/company can be chosen.
  role: z.enum(["student", "company"], "Choose an account type"),
});

/**
 * The one-time role claim after an OAuth signup. Deliberately the same
 * two options as signupSchema — 'admin' is unreachable from here and
 * the protect_profile_role trigger rejects it even if the wire value
 * were tampered with.
 */
export const chooseRoleSchema = z.object({
  role: z.enum(["student", "company"], "Choose an account type"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ChooseRoleInput = z.infer<typeof chooseRoleSchema>;

/** Step 1 of password recovery: just the email address. */
export const forgotPasswordSchema = z.object({
  // Trim before validating — users routinely paste an address with a
  // trailing space, which would otherwise fail the format check.
  email: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : v),
    z.email("Enter a valid email"),
  ),
});

/** Step 2: the new password, typed twice. */
export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
