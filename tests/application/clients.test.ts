import { describe, it, expect } from "vitest";

import app from "@/app.js";

const CANONICAL = {
  id: "1",
  title: null,
  first_name: "Ada",
  middle_names: null,
  last_name: "Lovelace",
  full_name: "Ada Lovelace",
  date_of_birth: "1815-12-10",
  ni_number: null,
  legal_sex: "female",
  marital_status: "single",
  nationality: "GB",
  addresses: [],
  contact_details: [],
};

const ACORN_RAW = {
  id: 1,
  person: { firstName: "Ada", lastName: "Lovelace" },
};

function post(path: string, body: unknown) {
  return app.request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /v1/:provider/clients/normalise", () => {
  it("200 — normalises a valid acorn payload", async () => {
    const res = await post("/v1/acorn/clients/normalise", ACORN_RAW);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ id: "1", first_name: "Ada", last_name: "Lovelace" });
  });

  it("400 — returns validation_error for invalid provider payload", async () => {
    const res = await post("/v1/acorn/clients/normalise", { not: "valid" });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("validation_error");
    expect(body.issues).toBeDefined();
  });

  it("404 — unknown provider", async () => {
    const res = await post("/v1/unknown/clients/normalise", ACORN_RAW);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("not_found");
  });

  it("404 — provider does not support normalise", async () => {
    const res = await post("/v1/cosper/clients/normalise", ACORN_RAW);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("not_found");
  });
});

describe("POST /v1/:provider/clients/build-request", () => {
  it("201 — builds a cosper request from a canonical client", async () => {
    const res = await post("/v1/cosper/clients/build-request", CANONICAL);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.request).toBeDefined();
    expect(body.response).toMatchObject({ id: "1", status: "created" });
    expect(body.response.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("400 — returns error for invalid canonical body", async () => {
    const res = await post("/v1/cosper/clients/build-request", { not: "canonical" });
    expect(res.status).toBe(400);
  });

  it("404 — unknown provider", async () => {
    const res = await post("/v1/unknown/clients/build-request", CANONICAL);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("not_found");
  });

  it("404 — provider does not support build-request", async () => {
    const res = await post("/v1/acorn/clients/build-request", CANONICAL);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("not_found");
  });
});
