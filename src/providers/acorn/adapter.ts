import type {
  CanonicalClient,
  CanonicalAddress,
  CanonicalContactDetail,
  LegalSex,
  MaritalStatus,
} from "../../canonical/schema.js";
import { AcornRawSchema } from "./schema.js";
import { countryNameToAlpha2 } from "../../utils/countries.js";
import { toNullableString, normaliseNiNumber, composeFullName } from "../../utils/strings.js";

const GENDER_MAP: Record<string, LegalSex> = {
  male: "male",
  female: "female",
  unspecified: "unspecified",
};

const MARITAL_STATUS_MAP: Record<string, MaritalStatus> = {
  single: "single",
  married: "married",
  "civil partner": "civil-partner",
  "living together": "cohabiting",
  engaged: "engaged",
  separated: "separated",
  divorced: "divorced",
  widowed: "widowed",
  unknown: "unknown",
};

const CHANNEL_MAP: Record<string, CanonicalContactDetail["type"]> = {
  emailaddress: "email",
  mobilephone: "mobile",
  landline: "telephone",
};

export function normalise(raw: unknown): CanonicalClient {
  const data = AcornRawSchema.parse(raw);
  const { person, addresses, contactPoints } = data;

  const title = toNullableString(person.title);
  const firstName = toNullableString(person.firstName);
  const middleNames = toNullableString(person.middleName);
  const lastName = toNullableString(person.lastName);

  const genderKey = person.gender?.toLowerCase();
  const legalSex: LegalSex | null = genderKey ? (GENDER_MAP[genderKey] ?? null) : null;

  const maritalKey = person.maritalStatus?.toLowerCase();
  const maritalStatus: MaritalStatus = maritalKey
    ? (MARITAL_STATUS_MAP[maritalKey] ?? "unknown")
    : "unknown";

  const canonicalAddresses: CanonicalAddress[] = addresses.map((addr) => {
    const buildingName = toNullableString(addr.buildingName);
    const street = toNullableString(addr.street);
    return {
      primary: addr.isPrimary ?? false,
      line1: buildingName ?? street,
      line2: buildingName ? street : null,
      town_city: toNullableString(addr.town),
      county: toNullableString(addr.region),
      postcode: toNullableString(addr.postcode),
      country: addr.countryName ? countryNameToAlpha2(addr.countryName) : null,
      move_in_date: toNullableString(addr.movedIn),
    };
  });

  const canonicalContacts: CanonicalContactDetail[] = contactPoints.map((cp) => ({
    type: CHANNEL_MAP[cp.channel.toLowerCase()] ?? "other",
    value: cp.detail,
    primary: cp.preferred,
  }));

  // Prefer isoCode over name for a normalised representation
  const nationality =
    toNullableString(person.nationalityCountry?.isoCode) ??
    toNullableString(person.nationalityCountry?.name);

  return {
    id: String(data.id),
    title,
    first_name: firstName,
    middle_names: middleNames,
    last_name: lastName,
    full_name: composeFullName(firstName, middleNames, lastName),
    date_of_birth: toNullableString(person.dateOfBirth),
    ni_number: normaliseNiNumber(person.niNumber),
    legal_sex: legalSex,
    marital_status: maritalStatus,
    nationality,
    addresses: canonicalAddresses,
    contact_details: canonicalContacts,
  };
}
