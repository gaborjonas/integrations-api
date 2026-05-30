import type {
  CanonicalClient,
  CanonicalAddress,
  CanonicalContactDetail,
  LegalSex,
  MaritalStatus,
} from "../../canonical/schema.js";
import { alpha3ToAlpha2 } from "../../utils/countries.js";
import { ddmmyyyyToISO } from "../../utils/dates.js";
import { toNullableString, normaliseNiNumber, composeFullName } from "../../utils/strings.js";
import { BeaconRawSchema } from "./schema.js";

const GENDER_MAP: Record<string, LegalSex | null> = {
  male: "male",
  female: "female",
  "non-binary": "other",
  unknown: null,
};

const MARITAL_STATUS_MAP: Record<string, MaritalStatus> = {
  single: "single",
  married: "married",
  "civil partnership": "civil-partner",
  cohabiting: "cohabiting",
  "intend to marry": "engaged",
  separated: "separated",
  divorced: "divorced",
  widowed: "widowed",
  unknown: "unknown",
};

const CONTACT_TYPE_MAP: Record<number, CanonicalContactDetail["type"]> = {
  1: "email",
  2: "mobile",
  3: "telephone",
};

function getAttr(list: Array<{ key: string; value: string }>, key: string): string | null {
  return toNullableString(list.find((a) => a.key === key)?.value);
}

export function normalise(raw: unknown): CanonicalClient {
  const data = BeaconRawSchema.parse(raw);
  const { attributes, formattedValues, addresses, contacts } = data;

  const firstName = getAttr(attributes, "firstname");
  const middleNames = getAttr(attributes, "middlename");
  const lastName = getAttr(attributes, "lastname");
  const title = getAttr(formattedValues, "title");

  const genderKey = getAttr(formattedValues, "gendercode")?.toLowerCase();
  const legalSex: LegalSex | null =
    genderKey !== undefined && genderKey !== null && genderKey in GENDER_MAP
      ? GENDER_MAP[genderKey]
      : null;

  const maritalKey = getAttr(formattedValues, "familystatuscode")?.toLowerCase();
  const maritalStatus: MaritalStatus = maritalKey
    ? (MARITAL_STATUS_MAP[maritalKey] ?? "unknown")
    : "unknown";

  const rawDob = getAttr(attributes, "birthdate");
  const dob = ddmmyyyyToISO(rawDob);

  const canonicalAddresses: CanonicalAddress[] = addresses.map((addr) => ({
    primary: addr.primary === "true",
    line1: toNullableString(addr.line1),
    line2: toNullableString(addr.line2),
    town_city: toNullableString(addr.city),
    county: toNullableString(addr.county),
    postcode: toNullableString(addr.postcode),
    country: addr.country ? alpha3ToAlpha2(addr.country) : null,
    move_in_date: null, // Beacon does not supply move-in date
  }));

  const canonicalContacts: CanonicalContactDetail[] = contacts.map((c) => ({
    type: CONTACT_TYPE_MAP[c.type] ?? "other",
    value: c.value,
    primary: c.isPrimary,
  }));

  return {
    id: data.recordId,
    title,
    first_name: firstName,
    middle_names: middleNames,
    last_name: lastName,
    full_name: composeFullName(firstName, middleNames, lastName),
    date_of_birth: dob,
    ni_number: normaliseNiNumber(getAttr(attributes, "t4a_ninumber")),
    legal_sex: legalSex,
    marital_status: maritalStatus,
    nationality: getAttr(attributes, "t4a_nationality"),
    addresses: canonicalAddresses,
    contact_details: canonicalContacts,
  };
}
