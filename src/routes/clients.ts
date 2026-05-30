import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { ZodError } from "zod";

import { CanonicalClientSchema } from "../canonical/schema.js";
import logger from "../logger.js";
import { getProvider } from "../providers/registry.js";

const app = new OpenAPIHono();

const ProviderParam = z.object({ provider: z.string().openapi({ example: "cosper" }) });

const ErrorSchema = z
  .object({
    error: z.string(),
    message: z.string().optional(),
    issues: z.array(z.any()).optional(),
  })
  .openapi("ErrorResponse");

const BuildRequestResponseSchema = z
  .object({
    request: z
      .record(z.string(), z.unknown())
      .openapi({ description: "Provider-specific request payload" }),
    response: z.object({
      id: z.string(),
      status: z.literal("created"),
      created_at: z.string().openapi({ description: "ISO 8601 timestamp" }),
    }),
  })
  .openapi("BuildRequestResponse");

const normaliseRoute = createRoute({
  method: "post",
  path: "/{provider}/clients/normalise",
  tags: ["Clients"],
  summary: "Normalise a provider-specific client record into canonical form",
  request: {
    params: ProviderParam,
    body: {
      required: true,
      description: "Raw provider-specific client payload (schema varies by provider)",
      content: { "application/json": { schema: z.record(z.string(), z.unknown()) } },
    },
  },
  responses: {
    200: {
      description: "Normalised canonical client",
      content: { "application/json": { schema: CanonicalClientSchema } },
    },
    400: {
      description: "Validation error",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Unknown provider or capability",
      content: { "application/json": { schema: ErrorSchema } },
    },
    500: {
      description: "Internal error",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const buildRequestRoute = createRoute({
  method: "post",
  path: "/{provider}/clients/build-request",
  tags: ["Clients"],
  summary: "Build a provider-specific API request from a canonical client",
  request: {
    params: ProviderParam,
    body: {
      required: true,
      content: { "application/json": { schema: CanonicalClientSchema } },
    },
  },
  responses: {
    201: {
      description: "Provider request payload and creation metadata",
      content: { "application/json": { schema: BuildRequestResponseSchema } },
    },
    400: {
      description: "Validation error",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Unknown provider or capability",
      content: { "application/json": { schema: ErrorSchema } },
    },
    500: {
      description: "Internal error",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

app.openapi(normaliseRoute, async (c) => {
  const { provider: slug } = c.req.valid("param");
  const provider = getProvider(slug);

  if (!provider) {
    return c.json({ error: "not_found", message: `Unknown provider: ${slug}` }, 404);
  }
  if (!provider.adapter.normalise) {
    return c.json(
      { error: "not_found", message: `Provider '${slug}' does not support normalise` },
      404,
    );
  }

  const body = c.req.valid("json");

  try {
    const canonical = provider.adapter.normalise(body);
    return c.json(canonical, 200);
  } catch (err) {
    if (err instanceof ZodError) {
      return c.json({ error: "validation_error", issues: err.issues }, 400);
    }
    logger.error({ err, provider: slug }, "normalise failed");
    return c.json({ error: "internal_error", message: "An unexpected error occurred" }, 500);
  }
});

app.openapi(buildRequestRoute, async (c) => {
  const { provider: slug } = c.req.valid("param");
  const provider = getProvider(slug);

  if (!provider) {
    return c.json({ error: "not_found", message: `Unknown provider: ${slug}` }, 404);
  }
  if (!provider.adapter.buildRequest) {
    return c.json(
      { error: "not_found", message: `Provider '${slug}' does not support build-request` },
      404,
    );
  }

  const canonical = c.req.valid("json");

  try {
    const request = provider.adapter.buildRequest(canonical);
    const response = {
      id: canonical.id,
      status: "created" as const,
      created_at: new Date().toISOString(),
    };
    return c.json({ request: request as Record<string, unknown>, response }, 201);
  } catch (err) {
    logger.error({ err, provider: slug }, "build-request failed");
    return c.json({ error: "internal_error", message: "An unexpected error occurred" }, 500);
  }
});

export default app;
