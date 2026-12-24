import { z } from "zod";
import { DISTRICTS, TECH_PARKS } from "@/lib/constants/kerala";
import { MODES, PAYMENT_TYPES } from "@/lib/constants/enums";
import { optionalText } from "@/lib/validations/auth";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export const internshipSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title is too short")
      .max(140, "Title is too long"),
    description: z
      .string()
      .trim()
      .min(20, "Describe the role in at least 20 characters")
      .max(10000, "Description is too long"),
    skills: optionalText(500),
    district: z.enum(DISTRICTS, "Choose a district"),
    techPark: optionalText(80),
    mode: z.enum(MODES, "Choose a mode"),
    durationWeeks: z.coerce
      .number({ error: "Enter the duration in weeks" })
      .int("Weeks must be a whole number")
      .min(1, "Minimum 1 week")
      .max(52, "Maximum 52 weeks"),
    paymentType: z.enum(PAYMENT_TYPES, "Choose a payment type"),
    // Amount arrives as a string from the form; "" -> undefined.
    amount: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce
        .number({ error: "Enter a valid amount" })
        .positive("Amount must be greater than 0")
        .max(1000000, "Amount looks wrong")
        .optional(),
    ),
    applyBy: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z
        .string()
        .regex(DATE_RE, "Use a valid date")
        .refine((v) => {
          const d = new Date(`${v}T00:00:00`);
          if (Number.isNaN(d.getTime())) return false;
          const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          return iso === v;
        }, "Use a valid date")
        .refine((v) => v >= localToday(), "Application deadline must be today or later")
        .optional(),
    ),
  })
  .refine(
    (data) =>
      data.paymentType === "free" ||
      (data.amount !== undefined && data.amount > 0),
    {
      message: "Enter an amount for this payment type",
      path: ["amount"],
    },
  )
  .refine(
    (data) =>
      data.paymentType !== "free" || data.amount === undefined,
    {
      message: "Free posts cannot have an amount",
      path: ["amount"],
    },
  )
  .refine(
    (data) =>
      !data.techPark ||
      TECH_PARKS[data.district as keyof typeof TECH_PARKS]?.includes(data.techPark),
    { message: "That tech park is not in the selected district", path: ["techPark"] },
  );

export type InternshipInput = z.infer<typeof internshipSchema>;
