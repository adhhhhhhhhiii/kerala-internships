import { z } from "zod";
import { AD_LINK_TYPES, AD_PLACEMENTS } from "@/lib/constants/enums";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const WHATSAPP_RE = /^\d{10,15}$/;

/** Ad creatives are small by design; mirrors the storage policy. */
export const AD_MAX_IMAGE_BYTES = 1024 * 1024; // 1 MB
export const AD_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/**
 * Type + size gate for an uploaded creative. Returns a message to show
 * the admin, or null when the file is acceptable (or absent, which is
 * how an edit keeps the existing image).
 */
export function adImageError(file: unknown): string | null {
  if (!(file instanceof File) || file.size === 0) return null;
  if (!(AD_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Image must be a PNG, JPEG or WebP file";
  }
  if (file.size > AD_MAX_IMAGE_BYTES) {
    return "Image must be 1 MB or smaller";
  }
  return null;
}

/** True only for a real, navigable http(s) URL. Rejects javascript:, data:, etc. */
function isWebUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    (url.protocol === "http:" || url.protocol === "https:") &&
    url.hostname.length > 0
  );
}

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return iso === value;
}

export const adSchema = z
  .object({
    sponsorName: z
      .string()
      .trim()
      .min(2, "Sponsor name is too short")
      .max(120, "Sponsor name is too long"),
    // One line of copy: collapse every run of whitespace (including
    // pasted newlines) before measuring, so the card can never break.
    text: z
      .string()
      .transform((v) => v.replace(/\s+/g, " ").trim())
      .pipe(
        z
          .string()
          .min(1, "Add one line of ad text")
          .max(160, "Ad text must be 160 characters or fewer"),
      ),
    linkType: z.enum(AD_LINK_TYPES, "Choose a link type"),
    link: z.string().trim().max(300, "Link is too long"),
    placement: z.enum(AD_PLACEMENTS, "Choose a placement"),
    startsOn: z
      .string()
      .regex(DATE_RE, "Use a valid date")
      .refine(isValidDate, "Use a valid date"),
    endsOn: z
      .string()
      .regex(DATE_RE, "Use a valid date")
      .refine(isValidDate, "Use a valid date"),
    active: z.preprocess(
      (v) => v === "on" || v === true || v === "true",
      z.boolean(),
    ),
  })
  .superRefine((data, ctx) => {
    // The link rule depends on the chosen type, so it cannot live on
    // the field itself.
    if (data.linkType === "website") {
      if (!isWebUrl(data.link)) {
        ctx.addIssue({
          code: "custom",
          path: ["link"],
          message: "Enter a full URL starting with http:// or https://",
        });
      }
    } else if (!WHATSAPP_RE.test(data.link)) {
      ctx.addIssue({
        code: "custom",
        path: ["link"],
        message:
          "Enter the WhatsApp number with country code, e.g. 916235186239",
      });
    }

    if (data.endsOn < data.startsOn) {
      ctx.addIssue({
        code: "custom",
        path: ["endsOn"],
        message: "End date must be on or after the start date",
      });
    }
  });

export type AdInput = z.infer<typeof adSchema>;
