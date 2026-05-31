import { describe, it, expect } from "vitest";

import { normalise } from "@/providers/beacon/adapter.js";

const SAMPLE = {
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

describe("Beacon adapter — normalise", () => {
  it("maps sample payload to canonical client", () => {
    const result = normalise(SAMPLE);

    expect(result.id).toBe("c0ffee7a-1e4b-4c9d-8e00-000000000001");
    expect(result.title).toBe("Mrs");
    expect(result.first_name).toBe("Priya");
    expect(result.middle_names).toBeNull(); // empty string normalised to null
    expect(result.last_name).toBe("Chandra-Bose");
    expect(result.full_name).toBe("Priya Chandra-Bose");
    expect(result.date_of_birth).toBe("1985-07-02"); // DD/MM/YYYY → ISO
    expect(result.ni_number).toBe("QQ123456C"); // spaces stripped, uppercased
    expect(result.legal_sex).toBe("female");
    expect(result.marital_status).toBe("cohabiting");
    expect(result.nationality).toBe("British");
  });

  it("maps address fields correctly", () => {
    const { addresses } = normalise(SAMPLE);
    expect(addresses).toHaveLength(1);
    expect(addresses[0]).toMatchObject({
      primary: true,
      line1: "Flat 4, 12 Vereker Road",
      line2: null, // empty string → null
      town_city: "London",
      county: "Greater London",
      postcode: "W14 9JR",
      country: "GB", // GBR → GB
      move_in_date: null, // Beacon does not supply this
    });
  });

  it("maps contact types correctly", () => {
    const { contact_details } = normalise(SAMPLE);
    expect(contact_details).toHaveLength(2);
    expect(contact_details[0]).toMatchObject({
      type: "email",
      value: "priya.cb@example.co.uk",
      primary: true,
    });
    expect(contact_details[1]).toMatchObject({
      type: "mobile",
      value: "07700900123",
      primary: true,
    });
  });

  it('maps "Intend to Marry" to engaged', () => {
    const result = normalise({
      ...SAMPLE,
      formattedValues: [
        ...SAMPLE.formattedValues.filter((f) => f.key !== "familystatuscode"),
        { key: "familystatuscode", value: "Intend to Marry" },
      ],
    });
    expect(result.marital_status).toBe("engaged");
  });

  it('maps "Civil Partnership" to civil-partner', () => {
    const result = normalise({
      ...SAMPLE,
      formattedValues: [
        ...SAMPLE.formattedValues.filter((f) => f.key !== "familystatuscode"),
        { key: "familystatuscode", value: "Civil Partnership" },
      ],
    });
    expect(result.marital_status).toBe("civil-partner");
  });

  it('maps "Non-Binary" gender to legal_sex: other', () => {
    const result = normalise({
      ...SAMPLE,
      formattedValues: [
        ...SAMPLE.formattedValues.filter((f) => f.key !== "gendercode"),
        { key: "gendercode", value: "Non-Binary" },
      ],
    });
    expect(result.legal_sex).toBe("other");
  });

  it("maps unknown gender to null without throwing", () => {
    const result = normalise({
      ...SAMPLE,
      formattedValues: [
        ...SAMPLE.formattedValues.filter((f) => f.key !== "gendercode"),
        { key: "gendercode", value: "Alien" },
      ],
    });
    expect(result.legal_sex).toBeNull();
  });

  it('defaults unknown marital status to "unknown" without throwing', () => {
    const result = normalise({
      ...SAMPLE,
      formattedValues: [
        ...SAMPLE.formattedValues.filter((f) => f.key !== "familystatuscode"),
        { key: "familystatuscode", value: "Betrothed" },
      ],
    });
    expect(result.marital_status).toBe("unknown");
  });

  it("converts alpha-3 country code to alpha-2", () => {
    const { addresses } = normalise(SAMPLE);
    expect(addresses[0].country).toBe("GB");
  });

  it("converts DD/MM/YYYY birthdate to ISO 8601", () => {
    const result = normalise(SAMPLE);
    expect(result.date_of_birth).toBe("1985-07-02");
  });

  it("handles contact type 3 as telephone", () => {
    const result = normalise({
      ...SAMPLE,
      contacts: [{ type: 3, value: "02071234567", isPrimary: true }],
    });
    expect(result.contact_details[0].type).toBe("telephone");
  });

  it("maps unknown contact type to other", () => {
    const result = normalise({
      ...SAMPLE,
      contacts: [{ type: 99, value: "unknown", isPrimary: false }],
    });
    expect(result.contact_details[0].type).toBe("other");
  });

  it("maps middle names from the middlename attribute", () => {
    const result = normalise({
      ...SAMPLE,
      attributes: [
        ...SAMPLE.attributes.filter((a) => a.key !== "middlename"),
        { key: "middlename", value: "Anjali" },
      ],
    });
    expect(result.middle_names).toBe("Anjali");
  });

  it("maps a non-primary address to primary: false", () => {
    const result = normalise({
      ...SAMPLE,
      addresses: [{ ...SAMPLE.addresses[0], primary: "false" }],
    });
    expect(result.addresses[0].primary).toBe(false);
  });

  it("handles missing optional attributes", () => {
    const result = normalise({
      ...SAMPLE,
      attributes: [],
      formattedValues: [],
    });
    expect(result.first_name).toBeNull();
    expect(result.last_name).toBeNull();
    expect(result.date_of_birth).toBeNull();
    expect(result.ni_number).toBeNull();
    expect(result.legal_sex).toBeNull();
    expect(result.marital_status).toBe("unknown");
  });

  it("rejects malformed payload with a ZodError", () => {
    expect(() => normalise({ notValid: true })).toThrow();
  });

  it("rejects a missing recordId with a ZodError", () => {
    const { recordId: _, ...withoutRecordId } = SAMPLE;
    expect(() => normalise(withoutRecordId)).toThrow();
  });
});
