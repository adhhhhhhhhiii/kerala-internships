import { describe, expect, it } from "vitest";
import {
  cn,
  firstMessage,
  formatDate,
  formatDuration,
  formatPayment,
  initials,
  paymentBadgeClass,
  sanitizeLike,
  skillList,
} from "@/lib/utils";
import { z } from "zod";

describe("formatPayment — shown on every card", () => {
  it("formats a stipend", () => {
    expect(formatPayment("stipend", 8000)).toBe("₹8,000/month stipend");
  });

  it("formats free posts without an amount", () => {
    expect(formatPayment("free", null)).toBe("Free");
  });

  it("formats student-pays-fee posts", () => {
    expect(formatPayment("student_pays", 2500)).toBe(
      "₹2,500 fee — paid by student",
    );
  });

  it("uses Indian digit grouping", () => {
    expect(formatPayment("stipend", 100000)).toBe("₹1,00,000/month stipend");
  });
});

describe("paymentBadgeClass", () => {
  it("gives each payment type a distinct colour", () => {
    const stipend = paymentBadgeClass("stipend");
    const free = paymentBadgeClass("free");
    const studentPays = paymentBadgeClass("student_pays");

    expect(stipend).toContain("accent");
    expect(free).toContain("teal");
    expect(studentPays).toContain("amber");
    expect(new Set([stipend, free, studentPays]).size).toBe(3);
  });
});

describe("formatDuration", () => {
  it("handles singular weeks", () => {
    expect(formatDuration(1)).toBe("1 week");
  });

  it("shows months for multiples of four", () => {
    expect(formatDuration(4)).toBe("1 month (4 weeks)");
    expect(formatDuration(8)).toBe("2 months (8 weeks)");
    expect(formatDuration(12)).toBe("3 months (12 weeks)");
  });

  it("falls back to weeks", () => {
    expect(formatDuration(6)).toBe("6 weeks");
  });
});

describe("skillList", () => {
  it("splits and trims comma-separated skills", () => {
    expect(skillList("React, Python ,SQL")).toEqual(["React", "Python", "SQL"]);
  });

  it("drops empty segments", () => {
    expect(skillList("a,,b,")).toEqual(["a", "b"]);
  });

  it("handles null and empty", () => {
    expect(skillList(null)).toEqual([]);
    expect(skillList("")).toEqual([]);
  });
});

describe("sanitizeLike — search input safety", () => {
  it("removes PostgREST syntax and LIKE wildcard characters", () => {
    expect(sanitizeLike("react,(node)")).toBe("react node");
    expect(sanitizeLike("100% of, them")).toBe("100 of them");
  });

  it("caps the length at 100", () => {
    expect(sanitizeLike("x".repeat(500))).toHaveLength(100);
  });
});

describe("initials", () => {
  it("takes the first letters of two words", () => {
    expect(initials("Anjali Menon")).toBe("AM");
  });

  it("survives empty input", () => {
    expect(initials("   ")).toBe("");
  });
});

describe("formatDate", () => {
  it("formats an ISO date", () => {
    expect(formatDate("2027-01-31")).toBe("31 Jan 2027");
  });

  it("returns null for null/invalid", () => {
    expect(formatDate(null)).toBeNull();
    expect(formatDate("not-a-date")).toBeNull();
  });
});

describe("cn", () => {
  it("joins truthy class names", () => {
    expect(cn("a", false, "b", undefined, null)).toBe("a b");
  });
});

describe("firstMessage — Zod errors surfaced in forms", () => {
  const schema = z.object({ email: z.string().email() });

  it("returns the first issue's message", () => {
    const result = schema.safeParse({ email: "nope" });
    expect(result.success).toBe(false);
    if (!result.success) expect(firstMessage(result.error)).toBe(result.error.issues[0].message);
  });

  it("falls back when there are no issues", () => {
    expect(firstMessage({ issues: [] })).toBe("Invalid input");
  });
});
