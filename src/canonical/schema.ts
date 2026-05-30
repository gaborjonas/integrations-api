import { z } from "zod";

export const LegalSexSchema = z.enum(["male", "female", "other", "unspecified"]).openapi({
  description: "Legal sex as reported by the provider",
});

export const MaritalStatusSchema = z
  .enum([
    "single",
    "married",
    "civil-partner",
    "cohabiting",
    "engaged",
    "separated",
    "divorced",
    "widowed",
    "unknown",
  ])
  .openapi({ description: "Marital status; defaults to 'unknown' when not provided" });

export const CanonicalAddressSchema = z
  .object({
    primary: z.boolean(),
    line1: z.string().nullable(),
    line2: z.string().nullable(),
    town_city: z.string().nullable(),
    county: z.string().nullable(),
    postcode: z.string().nullable(),
    country: z.string().nullable().openapi({ description: "ISO 3166-1 alpha-2" }),
    move_in_date: z.string().nullable().openapi({ description: "ISO 8601 YYYY-MM-DD" }),
  })
  .openapi("CanonicalAddress");

export const CanonicalContactDetailSchema = z
  .object({
    type: z.enum(["email", "mobile", "telephone", "other"]),
    value: z.string(),
    primary: z.boolean(),
  })
  .openapi("CanonicalContactDetail");

export const CanonicalClientSchema = z
  .object({
    id: z.string(),
    title: z.string().nullable(),
    first_name: z.string().nullable(),
    middle_names: z.string().nullable(),
    last_name: z.string().nullable(),
    full_name: z
      .string()
      .nullable()
      .openapi({ description: "Composed from name parts; missing parts collapsed" }),
    date_of_birth: z.string().nullable().openapi({ description: "ISO 8601 YYYY-MM-DD" }),
    ni_number: z.string().nullable().openapi({ description: "Upper-case, no spaces" }),
    legal_sex: LegalSexSchema.nullable(),
    marital_status: MaritalStatusSchema,
    nationality: z.string().nullable(),
    addresses: z.array(CanonicalAddressSchema),
    contact_details: z.array(CanonicalContactDetailSchema),
  })
  .openapi("CanonicalClient");

export type LegalSex = z.infer<typeof LegalSexSchema>;
export type MaritalStatus = z.infer<typeof MaritalStatusSchema>;
export type CanonicalAddress = z.infer<typeof CanonicalAddressSchema>;
export type CanonicalContactDetail = z.infer<typeof CanonicalContactDetailSchema>;
export type CanonicalClient = z.infer<typeof CanonicalClientSchema>;
