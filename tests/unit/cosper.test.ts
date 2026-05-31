import { describe, it, expect } from "vitest";

import type { CanonicalClient } from "@/canonical/schema.js";
import { buildRequest } from "@/providers/cosper/adapter.js";

const CANONICAL: CanonicalClient = {
  id: "90210",
  title: "Mrs",
  first_name: "Priya",
  middle_names: null,
  last_name: "Chandra-Bose",
  full_name: "Priya Chandra-Bose",
  date_of_birth: "1985-07-02",
  ni_number: "QQ123456C",
  legal_sex: "female",
  marital_status: "cohabiting",
  nationality: "GB",
  addresses: [
    {
      primary: true,
      line1: "Flat 4",
      line2: "12 Vereker Road",
      town_city: "London",
      county: "Greater London",
      postcode: "W14 9JR",
      country: "GB",
      move_in_date: "2016-03-01",
    },
  ],
  contact_details: [
    { type: "email", value: "priya.cb@example.co.uk", primary: true },
    { type: "mobile", value: "+44 7700 900123", primary: true },
    { type: "email", value: "priya@oldmail.example", primary: false },
  ],
};

describe("Cosper adapter — buildRequest", () => {
  it("maps canonical client to Cosper request shape", () => {
    const result = buildRequest(CANONICAL);

    expect(result).toMatchObject({
      ClientRef: "90210",
      Forename: "Priya",
      Surname: "Chandra-Bose",
      DateOfBirth: "02/07/1985",
      Sex: 1,
      MaritalStatus: 3,
      AddressLine1: "Flat 4",
      AddressLine2: "12 Vereker Road",
      Town: "London",
      Postcode: "W14 9JR",
      Country: "United Kingdom",
      Email: "priya.cb@example.co.uk",
      Telephone: "+44 7700 900123",
    });
  });

  it("encodes Sex correctly", () => {
    expect(buildRequest({ ...CANONICAL, legal_sex: "male" }).Sex).toBe(0);
    expect(buildRequest({ ...CANONICAL, legal_sex: "female" }).Sex).toBe(1);
    expect(buildRequest({ ...CANONICAL, legal_sex: "other" }).Sex).toBe(2);
    expect(buildRequest({ ...CANONICAL, legal_sex: "unspecified" }).Sex).toBe(2);
    // null → 2 (safe fallback, documented)
    expect(buildRequest({ ...CANONICAL, legal_sex: null }).Sex).toBe(2);
  });

  it("encodes MaritalStatus correctly", () => {
    expect(buildRequest({ ...CANONICAL, marital_status: "unknown" }).MaritalStatus).toBe(0);
    expect(buildRequest({ ...CANONICAL, marital_status: "single" }).MaritalStatus).toBe(1);
    expect(buildRequest({ ...CANONICAL, marital_status: "married" }).MaritalStatus).toBe(2);
    expect(buildRequest({ ...CANONICAL, marital_status: "cohabiting" }).MaritalStatus).toBe(3);
    expect(buildRequest({ ...CANONICAL, marital_status: "civil-partner" }).MaritalStatus).toBe(4);
    expect(buildRequest({ ...CANONICAL, marital_status: "separated" }).MaritalStatus).toBe(5);
    expect(buildRequest({ ...CANONICAL, marital_status: "divorced" }).MaritalStatus).toBe(6);
    expect(buildRequest({ ...CANONICAL, marital_status: "widowed" }).MaritalStatus).toBe(7);
    // engaged → 0 (unknown); Cosper has no engaged code
    expect(buildRequest({ ...CANONICAL, marital_status: "engaged" }).MaritalStatus).toBe(0);
  });

  it("selects primary email", () => {
    const result = buildRequest({
      ...CANONICAL,
      contact_details: [
        { type: "email", value: "secondary@example.com", primary: false },
        { type: "email", value: "primary@example.com", primary: true },
      ],
    });
    expect(result.Email).toBe("primary@example.com");
  });

  it("falls back to first email when none is primary", () => {
    const result = buildRequest({
      ...CANONICAL,
      contact_details: [
        { type: "email", value: "first@example.com", primary: false },
        { type: "email", value: "second@example.com", primary: false },
      ],
    });
    expect(result.Email).toBe("first@example.com");
  });

  it("prefers mobile over telephone for Telephone field", () => {
    const result = buildRequest({
      ...CANONICAL,
      contact_details: [
        { type: "telephone", value: "01234567890", primary: true },
        { type: "mobile", value: "07700900123", primary: true },
      ],
    });
    expect(result.Telephone).toBe("07700900123");
  });

  it("falls back to telephone when no mobile", () => {
    const result = buildRequest({
      ...CANONICAL,
      contact_details: [{ type: "telephone", value: "01234567890", primary: true }],
    });
    expect(result.Telephone).toBe("01234567890");
  });

  it("type-checks fallback contact — ignores non-matching types when no primary", () => {
    const result = buildRequest({
      ...CANONICAL,
      contact_details: [
        { type: "email", value: "x@example.com", primary: false },
        { type: "telephone", value: "01234567890", primary: false },
      ],
    });
    expect(result.Telephone).toBe("01234567890");
    expect(result.Email).toBe("x@example.com");
  });

  it("uses null for Email and Telephone when none available", () => {
    const result = buildRequest({ ...CANONICAL, contact_details: [] });
    expect(result.Email).toBeNull();
    expect(result.Telephone).toBeNull();
  });

  it("uses primary address", () => {
    const result = buildRequest({
      ...CANONICAL,
      addresses: [
        {
          primary: false,
          line1: "Old St",
          line2: null,
          town_city: "Leeds",
          county: null,
          postcode: "LS1 1AA",
          country: "GB",
          move_in_date: null,
        },
        {
          primary: true,
          line1: "Flat 4",
          line2: "12 Vereker Road",
          town_city: "London",
          county: null,
          postcode: "W14 9JR",
          country: "GB",
          move_in_date: null,
        },
      ],
    });
    expect(result.AddressLine1).toBe("Flat 4");
    expect(result.Town).toBe("London");
  });

  it("maps alpha-2 country code to full country name", () => {
    const result = buildRequest(CANONICAL);
    expect(result.Country).toBe("United Kingdom");
  });

  it("handles null address gracefully", () => {
    const result = buildRequest({ ...CANONICAL, addresses: [] });
    expect(result.AddressLine1).toBeNull();
    expect(result.Town).toBeNull();
    expect(result.Country).toBeNull();
  });

  it("formats date as DD/MM/YYYY", () => {
    const result = buildRequest(CANONICAL);
    expect(result.DateOfBirth).toBe("02/07/1985");
  });

  it("handles null date_of_birth", () => {
    const result = buildRequest({ ...CANONICAL, date_of_birth: null });
    expect(result.DateOfBirth).toBeNull();
  });
});
