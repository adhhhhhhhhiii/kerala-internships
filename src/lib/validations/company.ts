import { z } from "zod";
import { DISTRICTS, TECH_PARKS } from "@/lib/constants/kerala";

export const companySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Company name is too short")
    .max(120, "Company name is too long"),
  description: z
    .string()
    .trim()
    .min(10, "Describe the company in at least 10 characters")
    .max(5000, "Description is too long"),
  website: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z
      .string()
      .trim()
      .regex(/^https?:\/\/.+/, "Must start with http:// or https://")
      .max(300)
      .optional(),
  ),
  district: z.enum(DISTRICTS, "Choose a district"),
  techPark: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.string().trim().max(80).optional(),
  ),
}).refine(
  (data) =>
    !data.techPark ||
    TECH_PARKS[data.district as keyof typeof TECH_PARKS]?.includes(data.techPark),
  { message: "That tech park is not in the selected district", path: ["techPark"] },
);

export type CompanyInput = z.infer<typeof companySchema>;
