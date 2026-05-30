import { z } from "zod";

export const AcornRawSchema = z.object({
  id: z.number(),
  person: z.object({
    title: z.string().nullable().optional(),
    firstName: z.string().nullable().optional(),
    middleName: z.string().nullable().optional(),
    lastName: z.string().nullable().optional(),
    dateOfBirth: z.string().nullable().optional(),
    niNumber: z.string().nullable().optional(),
    gender: z.string().nullable().optional(),
    maritalStatus: z.string().nullable().optional(),
    nationalityCountry: z
      .object({
        name: z.string().nullable().optional(),
        isoCode: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  }),
  addresses: z
    .array(
      z.object({
        kind: z.string().optional(),
        isPrimary: z.boolean().optional(),
        buildingName: z.string().nullable().optional(),
        street: z.string().nullable().optional(),
        locality: z.string().nullable().optional(),
        town: z.string().nullable().optional(),
        region: z.string().nullable().optional(),
        postcode: z.string().nullable().optional(),
        countryName: z.string().nullable().optional(),
        movedIn: z.string().nullable().optional(),
      }),
    )
    .optional()
    .default([]),
  contactPoints: z
    .array(
      z.object({
        channel: z.string(),
        detail: z.string(),
        preferred: z.boolean().optional().default(false),
      }),
    )
    .optional()
    .default([]),
});

export type AcornRaw = z.infer<typeof AcornRawSchema>;
