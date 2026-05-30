# ZeroKey Integrations API

A small integration layer that ingests client data from multiple providers, normalises it into a single canonical model, and re-shapes it for outbound systems.

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # run all tests once
npm run test:watch
```

## API

### List providers

```bash
curl http://localhost:3000/v1/providers
```

### Normalise an inbound payload

```bash
# Acorn
curl -X POST http://localhost:3000/v1/acorn/clients/normalise \
  -H 'Content-Type: application/json' \
  -d '{
    "id": 90210,
    "person": {
      "title": "Mrs", "firstName": "Priya", "middleName": null,
      "lastName": "Chandra-Bose", "dateOfBirth": "1985-07-02",
      "niNumber": "QQ123456C", "gender": "Female",
      "maritalStatus": "Living Together",
      "nationalityCountry": { "name": "United Kingdom", "isoCode": "GB" }
    },
    "addresses": [{
      "kind": "Home", "isPrimary": true,
      "buildingName": "Flat 4", "street": "12 Vereker Road",
      "locality": null, "town": "London", "region": "Greater London",
      "postcode": "W14 9JR", "countryName": "United Kingdom",
      "movedIn": "2016-03-01"
    }],
    "contactPoints": [
      { "channel": "EmailAddress", "detail": "priya.cb@example.co.uk", "preferred": true },
      { "channel": "MobilePhone", "detail": "+44 7700 900123", "preferred": true }
    ]
  }'

# Beacon
curl -X POST http://localhost:3000/v1/beacon/clients/normalise \
  -H 'Content-Type: application/json' \
  -d '{
    "recordId": "c0ffee7a-1e4b-2c9d-3e00-000000000001",
    "attributes": [
      { "key": "firstname", "value": "Priya" },
      { "key": "middlename", "value": "" },
      { "key": "lastname", "value": "Chandra-Bose" },
      { "key": "birthdate", "value": "02/07/1985" },
      { "key": "t4a_ninumber", "value": "QQ 12 34 56 C" },
      { "key": "t4a_nationality", "value": "British" }
    ],
    "formattedValues": [
      { "key": "title", "value": "Mrs" },
      { "key": "gendercode", "value": "Female" },
      { "key": "familystatuscode", "value": "Cohabiting" }
    ],
    "addresses": [{
      "line1": "Flat 4, 12 Vereker Road", "line2": "",
      "city": "London", "county": "Greater London",
      "postcode": "W14 9JR", "country": "GBR", "primary": "true"
    }],
    "contacts": [
      { "type": 1, "value": "priya.cb@example.co.uk", "isPrimary": true },
      { "type": 2, "value": "07700900123", "isPrimary": true }
    ]
  }'
```

### Build a Cosper request

```bash
curl -X POST http://localhost:3000/v1/cosper/clients/build-request \
  -H 'Content-Type: application/json' \
  -d '{
    "id": "90210",
    "title": "Mrs",
    "first_name": "Priya",
    "middle_names": null,
    "last_name": "Chandra-Bose",
    "full_name": "Priya Chandra-Bose",
    "date_of_birth": "1985-07-02",
    "ni_number": "QQ123456C",
    "legal_sex": "female",
    "marital_status": "cohabiting",
    "nationality": "GB",
    "addresses": [{
      "primary": true, "line1": "Flat 4", "line2": "12 Vereker Road",
      "town_city": "London", "county": "Greater London",
      "postcode": "W14 9JR", "country": "GB", "move_in_date": "2016-03-01"
    }],
    "contact_details": [
      { "type": "email", "value": "priya.cb@example.co.uk", "primary": true },
      { "type": "mobile", "value": "+44 7700 900123", "primary": true }
    ]
  }'
```

## Canonical model

Both inbound adapters produce a `CanonicalClient` (defined and validated as a Zod schema in `src/canonical/schema.ts`). TypeScript types are inferred from the schemas — no divergence possible.

**Boundaries drawn:**

- `marital_status` is never null — defaults to `'unknown'` rather than propagating null through the system.
- `legal_sex` is nullable — there is a meaningful difference between "not supplied" and "unspecified".
- `full_name` is composed from `[first_name, middle_names, last_name]`, empty parts collapsed. Title excluded — full name typically means the person's name, not their honorific.
- `ni_number` is normalised at ingest: uppercased, spaces removed.
- `date_of_birth` is always ISO 8601 (`YYYY-MM-DD`) internally regardless of source format.
- `country` on addresses is always ISO 3166-1 alpha-2 internally.
- `nationality` is free text — providers supply it in incompatible forms (alpha-2 code vs. demonym), normalising it is a lossy operation flagged as a stretch goal.

## Adding a new provider

1. Create `src/providers/<slug>/schema.ts` — Zod schema for the raw payload.
2. Create `src/providers/<slug>/adapter.ts` — implement `normalise(raw)` and/or `buildRequest(canonical)`.
3. Create `src/providers/<slug>/index.ts` — call `registerProvider(...)`.
4. Add one import line to `src/providers/index.ts`.

No existing files change. Routes derive capabilities from the registry at runtime.

## Assumptions and trade-offs

### Acorn address mapping

Acorn splits `buildingName` and `street` into `line1`/`line2` cleanly. When `buildingName` is absent, `street` becomes `line1` and `line2` is null.

### Beacon address format

Beacon pre-concatenates building and street into `line1` ("Flat 4, 12 Vereker Road"). The canonical model preserves this as-is. This means a canonical client from Beacon will have a different `line1`/`line2` split than the same client from Acorn — an inherent limitation of Beacon's format.

### Cosper: `engaged` → `MaritalStatus`

Cosper has no numeric code for `engaged`. We map `engaged → 0` (unknown) rather than guessing `single` or `married`. Unknown is the only honest representation that doesn't assert an incorrect legal status, which matters for compliance data.

### Cosper: `legal_sex: null` → `Sex`

We map null to `2` (the same bucket as `other`/`unspecified`). Asserting male or female when the data is absent would be worse than grouping with "unspecified".

### Cosper: primary contact selection

- **Email**: first contact where `type = email` and `primary = true`; falls back to first email of any primary value.
- **Telephone**: prefers mobile over landline (mobile is almost always the more useful number for advisers); same primary-first, then any fallback logic.

### Round-trip consistency

`normalise(acorn)` and `normalise(beacon)` agree on: title, name, DOB, NI, legal_sex, marital_status, primary email, address country/town/postcode. They legitimately differ on: `id` (different source identifiers), `nationality` (alpha-2 vs demonym), address line split, `move_in_date` (Beacon doesn't supply it), and phone format (E.164 vs national). See `tests/round-trip.test.ts`.

## What I'd do next with more time

- **Phone number normalisation** — parse all numbers to E.164 using `libphonenumber-js`, so Acorn's `+44 7700 900123` and Beacon's `07700900123` agree in the canonical model.
- **Nationality normalisation** — map demonyms ("British", "American") to ISO codes; flag anything unrecognised rather than silently storing free text.
- **OpenAPI spec** — Hono has first-class support via `@hono/zod-openapi`; the Zod schemas are already in place so this would be low-effort.
- **Structured logging** — replace `console.error` with pino, so errors are queryable in production.
- **HTTP route tests** — test the Hono routes end-to-end with `app.request()` to cover 404/400/500 error paths.
- **Additional resources** — the same adapter/registry pattern works for `Address` or `ContactDetail` as first-class entities if providers expose them separately.
