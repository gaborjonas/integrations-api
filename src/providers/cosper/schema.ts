import { z } from "zod";

export const CosperRequestSchema = z.object({
  ClientRef: z.string(),
  Forename: z.string().nullable(),
  Surname: z.string().nullable(),
  DateOfBirth: z.string().nullable(),
  Sex: z.number().int(),
  MaritalStatus: z.number().int(),
  AddressLine1: z.string().nullable(),
  AddressLine2: z.string().nullable(),
  Town: z.string().nullable(),
  Postcode: z.string().nullable(),
  Country: z.string().nullable(),
  Email: z.string().nullable(),
  Telephone: z.string().nullable(),
});

export type CosperRequest = z.infer<typeof CosperRequestSchema>;
