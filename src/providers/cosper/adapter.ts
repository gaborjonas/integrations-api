import type { CanonicalClient, CanonicalContactDetail } from "../../canonical/schema.js";
import { alpha2ToCountryName } from "../../utils/countries.js";
import { isoToDDMMYYYY } from "../../utils/dates.js";
import type { CosperRequest } from "./schema.js";

// 0=male, 1=female, 2=other/unspecified/null
// null maps to 2 — safest fallback that avoids asserting an incorrect sex
const SEX_MAP: Record<string, number> = {
  male: 0,
  female: 1,
  other: 2,
  unspecified: 2,
};

// Cosper has no "engaged" code.
// We map engaged → 0 (unknown) rather than guessing single or married,
// because unknown is honest and won't create incorrect compliance data.
const MARITAL_STATUS_MAP: Record<string, number> = {
  unknown: 0,
  single: 1,
  married: 2,
  cohabiting: 3,
  "civil-partner": 4,
  separated: 5,
  divorced: 6,
  widowed: 7,
  engaged: 0,
};

function primaryContact(
  contacts: CanonicalContactDetail[],
  types: CanonicalContactDetail["type"][],
): string | null {
  for (const type of types) {
    const primary = contacts.find((c) => c.type === type && c.primary);
    if (primary) {
      return primary.value;
    }
    const any = contacts.find((c) => c.type === type);
    if (any) {
      return any.value;
    }
  }
  return null;
}

export function buildRequest(canonical: CanonicalClient): CosperRequest {
  const address = canonical.addresses.find((a) => a.primary) ?? canonical.addresses[0] ?? null;

  const email = primaryContact(canonical.contact_details, ["email"]);
  // Prefer mobile over landline telephone
  const phone = primaryContact(canonical.contact_details, ["mobile", "telephone"]);

  return {
    ClientRef: canonical.id,
    Forename: canonical.first_name,
    Surname: canonical.last_name,
    DateOfBirth: isoToDDMMYYYY(canonical.date_of_birth),
    Sex: canonical.legal_sex !== null ? (SEX_MAP[canonical.legal_sex] ?? 2) : 2,
    MaritalStatus: MARITAL_STATUS_MAP[canonical.marital_status] ?? 0,
    AddressLine1: address?.line1 ?? null,
    AddressLine2: address?.line2 ?? null,
    Town: address?.town_city ?? null,
    Postcode: address?.postcode ?? null,
    Country: address?.country ? alpha2ToCountryName(address.country) : null,
    Email: email,
    Telephone: phone,
  };
}
