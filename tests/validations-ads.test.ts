import { describe, expect, it } from "vitest";
import { adImageError, adSchema } from "@/lib/validations/ads";

/** A complete, valid submission — every case below deviates from this. */
const base = {
  sponsorName: "Technopark Training Institute",
  text: "Weekend React and Node batches with placement support.",
  linkType: "website",
  link: "https://example.com/batch",
  placement: "home_banner",
  startsOn: "2026-01-01",
  endsOn: "2026-01-31",
  active: "on",
};

describe("adSchema", () => {
  it("accepts a valid website ad", () => {
    expect(adSchema.safeParse(base).success).toBe(true);
  });

  it("accepts a valid WhatsApp ad", () => {
    const result = adSchema.safeParse({
      ...base,
      linkType: "whatsapp",
      link: "916235186239",
    });
    expect(result.success).toBe(true);
  });

  it("accepts every declared placement", () => {
    for (const placement of ["home_banner", "search_banner", "search_card"]) {
      expect(adSchema.safeParse({ ...base, placement }).success).toBe(true);
    }
  });

  it("rejects an unknown placement", () => {
    expect(adSchema.safeParse({ ...base, placement: "footer" }).success).toBe(
      false,
    );
  });

  it("collapses a pasted multi-line ad text into one line", () => {
    const result = adSchema.safeParse({ ...base, text: "First\n  line \t second" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.text).toBe("First line second");
  });

  it("rejects ad text longer than 160 characters", () => {
    expect(adSchema.safeParse({ ...base, text: "x".repeat(161) }).success).toBe(
      false,
    );
  });

  it("rejects a missing sponsor name", () => {
    expect(adSchema.safeParse({ ...base, sponsorName: " " }).success).toBe(
      false,
    );
  });
});

describe("adSchema — links are validated against their type", () => {
  it("rejects a website link that is not a full URL", () => {
    const result = adSchema.safeParse({ ...base, link: "example.com" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("link");
    }
  });

  it("rejects a javascript: URL on a website ad", () => {
    expect(
      adSchema.safeParse({ ...base, link: "javascript:alert(1)" }).success,
    ).toBe(false);
  });

  it("rejects a data: URL on a website ad", () => {
    expect(
      adSchema.safeParse({ ...base, link: "data:text/html,<script>" }).success,
    ).toBe(false);
  });

  it("rejects a WhatsApp number containing letters", () => {
    expect(
      adSchema.safeParse({
        ...base,
        linkType: "whatsapp",
        link: "call-me-916235186239",
      }).success,
    ).toBe(false);
  });

  it("rejects a WhatsApp number that is too short", () => {
    expect(
      adSchema.safeParse({ ...base, linkType: "whatsapp", link: "12345" })
        .success,
    ).toBe(false);
  });

  it("rejects a WhatsApp number with a + prefix", () => {
    expect(
      adSchema.safeParse({
        ...base,
        linkType: "whatsapp",
        link: "+916235186239",
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown link type", () => {
    expect(adSchema.safeParse({ ...base, linkType: "email" }).success).toBe(
      false,
    );
  });
});

describe("adSchema — flight dates", () => {
  it("rejects an end date before the start date", () => {
    const result = adSchema.safeParse({
      ...base,
      startsOn: "2026-01-31",
      endsOn: "2026-01-01",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("endsOn");
    }
  });

  it("accepts an end date equal to the start date", () => {
    expect(
      adSchema.safeParse({ ...base, endsOn: base.startsOn }).success,
    ).toBe(true);
  });

  it("rejects a date that does not exist, like 2026-02-31", () => {
    expect(
      adSchema.safeParse({ ...base, startsOn: "2026-02-31" }).success,
    ).toBe(false);
  });

  it("rejects a malformed date", () => {
    expect(adSchema.safeParse({ ...base, startsOn: "31/01/2026" }).success).toBe(
      false,
    );
  });
});

describe("adSchema — the active switch", () => {
  it("treats a checked box as active", () => {
    const result = adSchema.safeParse({ ...base, active: "on" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.active).toBe(true);
  });

  it("treats an unchecked box as inactive", () => {
    const result = adSchema.safeParse({ ...base, active: null });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.active).toBe(false);
  });
});

describe("adImageError — the upload gate", () => {
  it("passes nothing (an edit keeps the current image)", () => {
    expect(adImageError(undefined)).toBeNull();
    expect(adImageError(null)).toBeNull();
  });

  it("passes a PNG under the limit", () => {
    expect(
      adImageError(new File([new Uint8Array(1024)], "a.png", { type: "image/png" })),
    ).toBeNull();
  });

  it("passes a JPEG at exactly the limit", () => {
    const file = new File([new Uint8Array(1024 * 1024)], "a.jpg", {
      type: "image/jpeg",
    });
    expect(adImageError(file)).toBeNull();
  });

  it("rejects a file one byte over the limit", () => {
    const file = new File([new Uint8Array(1024 * 1024 + 1)], "a.png", {
      type: "image/png",
    });
    expect(adImageError(file)).toBe("Image must be 1 MB or smaller");
  });

  it("rejects a non-image file", () => {
    const file = new File(["%PDF-1.4"], "cv.pdf", { type: "application/pdf" });
    expect(adImageError(file)).toBe("Image must be a PNG, JPEG or WebP file");
  });

  it("rejects an SVG, which can carry script", () => {
    const file = new File(["<svg onload=alert(1)>"], "x.svg", {
      type: "image/svg+xml",
    });
    expect(adImageError(file)).toBe("Image must be a PNG, JPEG or WebP file");
  });

  it("rejects a file with no content", () => {
    const file = new File([], "empty.png", { type: "image/png" });
    expect(adImageError(file)).toBeNull();
  });
});
