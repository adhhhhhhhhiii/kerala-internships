import { describe, expect, it } from "vitest";
import {
  chooseRoleSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validations/auth";

describe("loginSchema", () => {
  it("accepts valid credentials", () => {
    const result = loginSchema.safeParse({
      email: "student@example.com",
      password: "secret123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "secret123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty password", () => {
    const result = loginSchema.safeParse({
      email: "a@b.com",
      password: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("signupSchema — the role can never be admin", () => {
  const base = {
    fullName: "Anjali Menon",
    email: "anjali@example.com",
    password: "strongpass1",
  };

  it("accepts a student signup", () => {
    expect(signupSchema.safeParse({ ...base, role: "student" }).success).toBe(
      true,
    );
  });

  it("accepts a company signup", () => {
    expect(signupSchema.safeParse({ ...base, role: "company" }).success).toBe(
      true,
    );
  });

  it("rejects role=admin even if a client sends it", () => {
    const result = signupSchema.safeParse({ ...base, role: "admin" });
    expect(result.success).toBe(false);
  });

  it("rejects a short password", () => {
    const result = signupSchema.safeParse({ ...base, role: "student", password: "short" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing name", () => {
    const result = signupSchema.safeParse({
      ...base,
      role: "student",
      fullName: " ",
    });
    expect(result.success).toBe(false);
  });
});

describe("forgotPasswordSchema — step 1 only needs an email", () => {
  it("accepts a valid email", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "student@example.com" }).success,
    ).toBe(true);
  });

  it("trims surrounding whitespace", () => {
    const result = forgotPasswordSchema.safeParse({
      email: "  student@example.com  ",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe("student@example.com");
  });

  it("rejects a missing email", () => {
    expect(forgotPasswordSchema.safeParse({}).success).toBe(false);
  });

  it("rejects an empty email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("rejects a malformed email", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "not-an-email" }).success,
    ).toBe(false);
  });
});

describe("resetPasswordSchema — step 2 requires matching passwords", () => {
  const good = { password: "brand-new-pass-99", confirmPassword: "brand-new-pass-99" };

  it("accepts matching passwords of sufficient length", () => {
    expect(resetPasswordSchema.safeParse(good).success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    const result = resetPasswordSchema.safeParse({
      password: "brand-new-pass-99",
      confirmPassword: "something-else",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("confirmPassword");
      expect(result.error.issues[0].message).toBe("Passwords don't match");
    }
  });

  it("rejects a short password even when both match", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "short", confirmPassword: "short" })
        .success,
    ).toBe(false);
  });

  it("rejects a password longer than 128 characters", () => {
    const long = "a".repeat(129);
    expect(
      resetPasswordSchema.safeParse({ password: long, confirmPassword: long })
        .success,
    ).toBe(false);
  });

  it("rejects a missing confirmation", () => {
    const result = resetPasswordSchema.safeParse({
      password: "brand-new-pass-99",
      confirmPassword: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("chooseRoleSchema — the OAuth one-time claim", () => {
  it("accepts student", () => {
    expect(chooseRoleSchema.safeParse({ role: "student" }).success).toBe(true);
  });

  it("accepts company", () => {
    expect(chooseRoleSchema.safeParse({ role: "company" }).success).toBe(true);
  });

  it("rejects admin — the claim can never grant it", () => {
    expect(chooseRoleSchema.safeParse({ role: "admin" }).success).toBe(false);
  });

  it("rejects a missing role", () => {
    expect(chooseRoleSchema.safeParse({}).success).toBe(false);
  });

  it("rejects an unknown role", () => {
    expect(chooseRoleSchema.safeParse({ role: "moderator" }).success).toBe(
      false,
    );
  });
});
