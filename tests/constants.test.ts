import { describe, expect, it } from "vitest";
import {
  ALL_TECH_PARKS,
  DISTRICTS,
  TECH_PARKS,
} from "@/lib/constants/kerala";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_BADGES,
  APPLICATION_STATUS_LABELS,
  DURATION_OPTIONS,
  MODES,
  PAYMENT_TYPES,
} from "@/lib/constants/enums";
import { homeFor } from "@/lib/auth";

describe("Kerala constants", () => {
  it("has all 14 districts", () => {
    expect(DISTRICTS).toHaveLength(14);
    expect(new Set(DISTRICTS).size).toBe(14);
  });

  it("has a tech-park entry for every district", () => {
    for (const district of DISTRICTS) {
      expect(TECH_PARKS[district]).toBeDefined();
    }
    expect(Object.keys(TECH_PARKS).sort()).toEqual([...DISTRICTS].sort());
  });

  it("lists only non-empty park names", () => {
    for (const park of ALL_TECH_PARKS) {
      expect(park.trim().length).toBeGreaterThan(0);
    }
    expect(new Set(ALL_TECH_PARKS).size).toBe(ALL_TECH_PARKS.length);
  });
});

describe("duration filter options", () => {
  it("covers weeks 1-52 with no gaps or overlaps", () => {
    expect(DURATION_OPTIONS[0].min).toBe(1);
    for (let i = 1; i < DURATION_OPTIONS.length; i++) {
      expect(DURATION_OPTIONS[i].min).toBe(DURATION_OPTIONS[i - 1].max + 1);
    }
    expect(DURATION_OPTIONS[DURATION_OPTIONS.length - 1].max).toBe(52);
  });
});

describe("application status presentation", () => {
  it("has a label and badge class for every status", () => {
    for (const status of APPLICATION_STATUSES) {
      expect(APPLICATION_STATUS_LABELS[status]).toBeTruthy();
      expect(APPLICATION_STATUS_BADGES[status]).toBeTruthy();
    }
    expect(Object.keys(APPLICATION_STATUS_LABELS).sort()).toEqual(
      [...APPLICATION_STATUSES].sort(),
    );
  });
});

describe("mode and payment enums", () => {
  it("matches the database CHECK values", () => {
    expect([...MODES]).toEqual(["onsite", "remote", "hybrid"]);
    expect([...PAYMENT_TYPES]).toEqual(["stipend", "free", "student_pays"]);
  });
});

describe("homeFor — post-login redirect per role", () => {
  it("sends students to the public board", () => {
    expect(homeFor("student")).toBe("/");
  });
  it("sends companies to their dashboard", () => {
    expect(homeFor("company")).toBe("/company");
  });
  it("sends admins to the admin page", () => {
    expect(homeFor("admin")).toBe("/admin");
  });
});
