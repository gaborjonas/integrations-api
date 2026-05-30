export function toNullableString(value: string | null | undefined): string | null {
  if (value == null || value.trim() === "") {
    return null;
  }
  return value;
}

export function normaliseNiNumber(value: string | null | undefined): string | null {
  const string = toNullableString(value);
  if (string === null) {
    return null;
  }
  return string.replace(/\s/g, "").toUpperCase();
}

export function composeFullName(
  firstName: string | null,
  middleNames: string | null,
  lastName: string | null,
): string | null {
  const parts = [firstName, middleNames, lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : null;
}
