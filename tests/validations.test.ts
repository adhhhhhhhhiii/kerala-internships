import { describe, expect, it } from "vitest";
import { studentProfileSchema } from "@/lib/validations/profile";
import { companySchema } from "@/lib/validations/company";
import { internshipSchema } from "@/lib/validations/internship";

describe("studentProfileSchema", () => {
  it("accepts a fully empty optional profile", () => {
    const result = studentProfileSchema.safeParse({
      fullName: "Anjali Menon",
      college: "",
      course: "",
      graduationYear: "",
      district: "",
      bio: "",
      skills: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      // "" becomes undefined, not an empty string in the database
      expect(result.data.college).toBeUndefined();
      expect(result.data.graduationYear).toBeUndefined();
      expect(result.data.district).toBeUndefined();
    }
  });

  it("accepts a filled profile", () => {
    const result = studentProfileSchema.safeParse({
      fullName: "Anjali Menon",
      college: "CET Trivandrum",
      course: "B.Tech CSE",
      graduationYear: "2027",
      district: "Thiruvananthapuram",
      bio: "Looking for a frontend internship.",
      skills: "React, TypeScript",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.graduationYear).toBe(2027);
  });

  it("rejects a graduation year outside the bounds", () => {
    expect(
      studentProfileSchema.safeParse({
        fullName: "A B",
        graduationYear: "2020",
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown district", () => {
    expect(
      studentProfileSchema.safeParse({
        fullName: "A B",
        district: "Karnataka",
      }).success,
    ).toBe(false);
  });
});

describe("companySchema", () => {
  const base = {
    name: "Infolabs",
    description: "A software company building web products for startups.",
    website: "",
    district: "Ernakulam" as const,
    techPark: "",
  };

  it("accepts a valid company", () => {
    expect(companySchema.safeParse(base).success).toBe(true);
  });

  it("requires a description of at least 10 characters", () => {
    expect(companySchema.safeParse({ ...base, description: "hi" }).success).toBe(
      false,
    );
  });

  it("rejects a website without http(s)", () => {
    expect(
      companySchema.safeParse({ ...base, website: "example.com" }).success,
    ).toBe(false);
    expect(
      companySchema.safeParse({ ...base, website: "https://example.com" })
        .success,
    ).toBe(true);
  });

  it("rejects a tech park from the wrong district", () => {
    expect(
      companySchema.safeParse({ ...base, techPark: "Technopark" }).success,
    ).toBe(false);
  });

  it("accepts a tech park that belongs to the district", () => {
    expect(
      companySchema.safeParse({ ...base, techPark: "Infopark" }).success,
    ).toBe(true);
  });
});

describe("internshipSchema — payment rules match the DB CHECK", () => {
  const base = {
    title: "Frontend Developer Intern",
    description: "Work with our React team on customer-facing dashboards.",
    skills: "React, CSS",
    district: "Ernakulam" as const,
    techPark: "",
    mode: "onsite" as const,
    durationWeeks: "8",
    applyBy: "",
  };

  it("accepts a stipend post with an amount", () => {
    const result = internshipSchema.safeParse({
      ...base,
      paymentType: "stipend",
      amount: "8000",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.amount).toBe(8000);
  });

  it("rejects a stipend post WITHOUT an amount", () => {
    expect(
      internshipSchema.safeParse({ ...base, paymentType: "stipend", amount: "" })
        .success,
    ).toBe(false);
  });

  it("accepts a free post without an amount", () => {
    expect(
      internshipSchema.safeParse({ ...base, paymentType: "free", amount: "" })
        .success,
    ).toBe(true);
  });

  it("rejects a free post WITH an amount (mirrors the DB CHECK)", () => {
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "free",
        amount: "100",
      }).success,
    ).toBe(false);
  });

  it("accepts a student-pays post with an amount", () => {
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "student_pays",
        amount: "2500",
      }).success,
    ).toBe(true);
  });

  it("rejects an unknown payment type", () => {
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "crypto",
        amount: "1",
      }).success,
    ).toBe(false);
  });

  it("enforces duration bounds 1-52", () => {
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "free",
        durationWeeks: "0",
      }).success,
    ).toBe(false);
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "free",
        durationWeeks: "53",
      }).success,
    ).toBe(false);
  });

  it("rejects a title shorter than 3 characters", () => {
    expect(
      internshipSchema.safeParse({ ...base, paymentType: "free", title: "Go" })
        .success,
    ).toBe(false);
  });

  it("rejects an invalid apply-by date", () => {
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "free",
        applyBy: "31/01/2027",
      }).success,
    ).toBe(false);
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "free",
        applyBy: "2027-02-31",
      }).success,
    ).toBe(false);
  });

  it("rejects an apply-by date in the past", () => {
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "free",
        applyBy: "2020-01-01",
      }).success,
    ).toBe(false);
  });

  it("accepts a future apply-by date", () => {
    expect(
      internshipSchema.safeParse({
        ...base,
        paymentType: "free",
        applyBy: "2099-12-31",
      }).success,
    ).toBe(true);
  });
});
