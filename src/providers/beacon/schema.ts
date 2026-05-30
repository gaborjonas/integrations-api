import { z } from "zod";

const AttributeSchema = z.object({
  key: z.string(),
  value: z.string(),
});

export const BeaconRawSchema = z.object({
  recordId: z.string(),
  attributes: z.array(AttributeSchema).optional().default([]),
  formattedValues: z.array(AttributeSchema).optional().default([]),
  addresses: z
    .array(
      z.object({
        line1: z.string().optional(),
        line2: z.string().optional(),
        city: z.string().optional(),
        county: z.string().optional(),
        postcode: z.string().optional(),
        country: z.string().optional(), // ISO 3166-1 alpha-3
        primary: z.string().optional(), // "true" | "false"
      }),
    )
    .optional()
    .default([]),
  contacts: z
    .array(
      z.object({
        type: z.number(),
        value: z.string(),
        isPrimary: z.boolean().optional().default(false),
      }),
    )
    .optional()
    .default([]),
});

export type BeaconRaw = z.infer<typeof BeaconRawSchema>;
