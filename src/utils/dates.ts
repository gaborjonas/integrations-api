export function ddmmyyyyToISO(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) {
    return null;
  }
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export function isoToDDMMYYYY(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) {
    return null;
  }
  return `${m[3]}/${m[2]}/${m[1]}`;
}
