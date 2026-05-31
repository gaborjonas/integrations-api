import { describe, it, expect } from "vitest";

import { normalise } from "@/providers/acorn/adapter.js";

const SAMPLE = {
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

describe("Acorn adapter — normalise", () => {
  it("maps sample payload to canonical client", () => {
    const result = normalise(SAMPLE);

    expect(result.id).toBe("90210");
    expect(result.title).toBe("Mrs");
    expect(result.first_name).toBe("Priya");
    expect(result.middle_names).toBeNull();
    expect(result.last_name).toBe("Chandra-Bose");
    expect(result.full_name).toBe("Priya Chandra-Bose");
    expect(result.date_of_birth).toBe("1985-07-02");
    expect(result.ni_number).toBe("QQ123456C");
    expect(result.legal_sex).toBe("female");
    expect(result.marital_status).toBe("cohabiting");
    expect(result.nationality).toBe("GB");
  });

  it("maps address fields correctly", () => {
    const { addresses } = normalise(SAMPLE);
    expect(addresses).toHaveLength(1);
    expect(addresses[0]).toMatchObject({
      primary: true,
      line1: "Flat 4",
      line2: "12 Vereker Road",
      town_city: "London",
      county: "Greater London",
      postcode: "W14 9JR",
      country: "GB",
      move_in_date: "2016-03-01",
    });
  });

  it("maps contact points correctly", () => {
    const { contact_details } = normalise(SAMPLE);
    expect(contact_details).toHaveLength(3);
    expect(contact_details[0]).toMatchObject({
      type: "email",
      value: "priya.cb@example.co.uk",
      primary: true,
    });
    expect(contact_details[1]).toMatchObject({
      type: "mobile",
      value: "+44 7700 900123",
      primary: true,
    });
    expect(contact_details[2]).toMatchObject({
      type: "email",
      value: "priya@oldmail.example",
      primary: false,
    });
  });

  it('maps "Engaged" marital status', () => {
    const result = normalise({ ...SAMPLE, person: { ...SAMPLE.person, maritalStatus: "Engaged" } });
    expect(result.marital_status).toBe("engaged");
  });

  it('maps "Unspecified" gender to legal_sex: unspecified', () => {
    const result = normalise({ ...SAMPLE, person: { ...SAMPLE.person, gender: "Unspecified" } });
    expect(result.legal_sex).toBe("unspecified");
  });

  it('defaults unknown marital status to "unknown" without throwing', () => {
    const result = normalise({
      ...SAMPLE,
      person: { ...SAMPLE.person, maritalStatus: "Betrothed" },
    });
    expect(result.marital_status).toBe("unknown");
  });

  it("defaults unknown gender to null without throwing", () => {
    const result = normalise({ ...SAMPLE, person: { ...SAMPLE.person, gender: "Alien" } });
    expect(result.legal_sex).toBeNull();
  });

  it("handles null optional fields gracefully", () => {
    const result = normalise({
      ...SAMPLE,
      person: {
        ...SAMPLE.person,
        title: null,
        middleName: null,
        dateOfBirth: null,
        niNumber: null,
        gender: null,
        nationalityCountry: null,
      },
    });
    expect(result.title).toBeNull();
    expect(result.middle_names).toBeNull();
    expect(result.date_of_birth).toBeNull();
    expect(result.ni_number).toBeNull();
    expect(result.legal_sex).toBeNull();
    expect(result.nationality).toBeNull();
  });

  it("normalises NI number: strips spaces, uppercases", () => {
    const result = normalise({
      ...SAMPLE,
      person: { ...SAMPLE.person, niNumber: "qq 12 34 56 c" },
    });
    expect(result.ni_number).toBe("QQ123456C");
  });

  it("defaults address primary to false when isPrimary is absent", () => {
    const { isPrimary: _, ...addressWithoutPrimary } = SAMPLE.addresses[0];
    const result = normalise({ ...SAMPLE, addresses: [addressWithoutPrimary] });
    expect(result.addresses[0].primary).toBe(false);
  });

  it("handles address with no building name: street becomes line1, line2 is null", () => {
    const result = normalise({
      ...SAMPLE,
      addresses: [{ ...SAMPLE.addresses[0], buildingName: null, street: "12 Vereker Road" }],
    });
    expect(result.addresses[0].line1).toBe("12 Vereker Road");
    expect(result.addresses[0].line2).toBeNull();
  });

  it('maps unknown contact channel to "other"', () => {
    const result = normalise({
      ...SAMPLE,
      contactPoints: [{ channel: "Fax", detail: "01234567890", preferred: false }],
    });
    expect(result.contact_details[0].type).toBe("other");
  });

  it("composes full_name from available parts only", () => {
    const result = normalise({
      ...SAMPLE,
      person: { ...SAMPLE.person, firstName: null, middleName: null, lastName: "Bose" },
    });
    expect(result.full_name).toBe("Bose");
  });

  it("returns null full_name when all name parts are null", () => {
    const result = normalise({
      ...SAMPLE,
      person: { ...SAMPLE.person, firstName: null, middleName: null, lastName: null },
    });
    expect(result.full_name).toBeNull();
  });

  it("rejects a malformed payload with a ZodError", () => {
    expect(() => normalise({ notValid: true })).toThrow();
  });
});
