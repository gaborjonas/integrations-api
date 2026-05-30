import { describe, it, expect } from "vitest";

import { normalise as normaliseAcorn } from "../../src/providers/acorn/adapter.js";
import { normalise as normaliseBeacon } from "../../src/providers/beacon/adapter.js";

const ACORN_PAYLOAD = {
  id: 90210,
  person: {
    title: "Mrs",
    firstName: "Priya",
    middleName: null,
    lastName: "Chandra-Bose",
    dateOfBirth: "1985-07-02",
    niNumber: "QQ123456C",
    gender: "Female",
    maritalStatus: "Living Together",
    nationalityCountry: { name: "United Kingdom", isoCode: "GB" },
  },
  addresses: [
    {
      kind: "Home",
      isPrimary: true,
      buildingName: "Flat 4",
      street: "12 Vereker Road",
      locality: null,
      town: "London",
      region: "Greater London",
      postcode: "W14 9JR",
      countryName: "United Kingdom",
      movedIn: "2016-03-01",
    },
  ],
  contactPoints: [
    { channel: "EmailAddress", detail: "priya.cb@example.co.uk", preferred: true },
    { channel: "MobilePhone", detail: "+44 7700 900123", preferred: true },
    { channel: "EmailAddress", detail: "priya@oldmail.example", preferred: false },
  ],
};

const BEACON_PAYLOAD = {
  recordId: "c0ffee7a-1e4b-4c9d-8e00-000000000001",
  attributes: [
    { key: "firstname", value: "Priya" },
    { key: "middlename", value: "" },
    { key: "lastname", value: "Chandra-Bose" },
    { key: "birthdate", value: "02/07/1985" },
    { key: "t4a_ninumber", value: "QQ 12 34 56 C" },
    { key: "t4a_nationality", value: "British" },
  ],
  formattedValues: [
    { key: "title", value: "Mrs" },
    { key: "gendercode", value: "Female" },
    { key: "familystatuscode", value: "Cohabiting" },
  ],
  addresses: [
    {
      line1: "Flat 4, 12 Vereker Road",
      line2: "",
      city: "London",
      county: "Greater London",
      postcode: "W14 9JR",
      country: "GBR",
      primary: "true",
    },
  ],
  contacts: [
    { type: 1, value: "priya.cb@example.co.uk", isPrimary: true },
    { type: 2, value: "07700900123", isPrimary: true },
  ],
};

describe("Round-trip consistency", () => {
  it("produces the same values on all shared fields for the sample person", () => {
    const acorn = normaliseAcorn(ACORN_PAYLOAD);
    const beacon = normaliseBeacon(BEACON_PAYLOAD);

    // Core identity fields
    expect(acorn.title).toBe(beacon.title);
    expect(acorn.first_name).toBe(beacon.first_name);
    expect(acorn.middle_names).toBe(beacon.middle_names);
    expect(acorn.last_name).toBe(beacon.last_name);
    expect(acorn.full_name).toBe(beacon.full_name);

    // Normalised date and NI
    expect(acorn.date_of_birth).toBe(beacon.date_of_birth);
    expect(acorn.ni_number).toBe(beacon.ni_number);

    // Enums
    expect(acorn.legal_sex).toBe(beacon.legal_sex);
    expect(acorn.marital_status).toBe(beacon.marital_status);

    // Address country code (both should be 'GB')
    expect(acorn.addresses[0].country).toBe(beacon.addresses[0].country);
    expect(acorn.addresses[0].town_city).toBe(beacon.addresses[0].town_city);
    expect(acorn.addresses[0].postcode).toBe(beacon.addresses[0].postcode);
    expect(acorn.addresses[0].primary).toBe(beacon.addresses[0].primary);

    // Primary email
    const acornPrimaryEmail = acorn.contact_details.find((c) => c.type === "email" && c.primary);
    const beaconPrimaryEmail = beacon.contact_details.find((c) => c.type === "email" && c.primary);
    expect(acornPrimaryEmail?.value).toBe(beaconPrimaryEmail?.value);
  });

  it("documents known legitimate differences between providers", () => {
    const acorn = normaliseAcorn(ACORN_PAYLOAD);
    const beacon = normaliseBeacon(BEACON_PAYLOAD);

    // IDs differ — each provider uses its own identifier
    expect(acorn.id).toBe("90210");
    expect(beacon.id).toBe("c0ffee7a-1e4b-4c9d-8e00-000000000001");

    // Nationality representation differs — Acorn supplies an ISO code, Beacon free text
    expect(acorn.nationality).toBe("GB");
    expect(beacon.nationality).toBe("British");

    // Address line format differs — Acorn splits building/street; Beacon pre-concatenates
    expect(acorn.addresses[0].line1).toBe("Flat 4");
    expect(acorn.addresses[0].line2).toBe("12 Vereker Road");
    expect(beacon.addresses[0].line1).toBe("Flat 4, 12 Vereker Road");
    expect(beacon.addresses[0].line2).toBeNull();

    // move_in_date: Acorn supplies it; Beacon does not
    expect(acorn.addresses[0].move_in_date).toBe("2016-03-01");
    expect(beacon.addresses[0].move_in_date).toBeNull();

    // Phone format: Acorn has E.164; Beacon has national format
    const acornMobile = acorn.contact_details.find((c) => c.type === "mobile");
    const beaconMobile = beacon.contact_details.find((c) => c.type === "mobile");
    expect(acornMobile?.value).toBe("+44 7700 900123");
    expect(beaconMobile?.value).toBe("07700900123");

    // Secondary email only present in Acorn
    const acornEmails = acorn.contact_details.filter((c) => c.type === "email");
    const beaconEmails = beacon.contact_details.filter((c) => c.type === "email");
    expect(acornEmails).toHaveLength(2);
    expect(beaconEmails).toHaveLength(1);
  });
});
