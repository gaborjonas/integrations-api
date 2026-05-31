import { describe, it, expect } from "vitest";

import { ddmmyyyyToISO, isoToDDMMYYYY } from "@/utils/dates.js";
import { toNullableString } from "@/utils/strings.js";

describe("ddmmyyyyToISO", () => {
  it("returns null for null", () => {
    expect(ddmmyyyyToISO(null)).toBeNull();
  });

  it("converts a valid DD/MM/YYYY string to ISO", () => {
    expect(ddmmyyyyToISO("02/07/1985")).toBe("1985-07-02");
  });

  it("returns null when the value has a leading prefix", () => {
    expect(ddmmyyyyToISO("foo02/07/1985")).toBeNull();
  });

  it("returns null when the value has a trailing suffix", () => {
    expect(ddmmyyyyToISO("02/07/1985X")).toBeNull();
  });
});

describe("isoToDDMMYYYY", () => {
  it("returns null for null", () => {
    expect(isoToDDMMYYYY(null)).toBeNull();
  });

  it("converts a valid ISO date to DD/MM/YYYY", () => {
    expect(isoToDDMMYYYY("1985-07-02")).toBe("02/07/1985");
  });

  it("returns null when the value has a leading prefix", () => {
    expect(isoToDDMMYYYY("foo1985-07-02")).toBeNull();
  });
});

describe("toNullableString", () => {
  it("returns null for null", () => {
    expect(toNullableString(null)).toBeNull();
  });

  it("returns null for undefined", () => {
    expect(toNullableString(undefined)).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(toNullableString("")).toBeNull();
  });

  it("returns null for a whitespace-only string", () => {
    expect(toNullableString("   ")).toBeNull();
  });

  it("returns the value for a non-empty string", () => {
    expect(toNullableString("hello")).toBe("hello");
  });
});
