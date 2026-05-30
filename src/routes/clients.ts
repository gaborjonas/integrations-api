import { Hono } from "hono";
import { ZodError } from "zod";
import { getProvider } from "../providers/registry.js";
import { CanonicalClientSchema } from "../canonical/schema.js";

const app = new Hono();

function notFound(message: string) {
  return { error: "not_found", message };
}

function validationError(issues: ZodError["issues"]) {
  return { error: "validation_error", issues };
}

function internalError() {
  return { error: "internal_error", message: "An unexpected error occurred" };
}

app.post("/:provider/clients/normalise", async (c) => {
  const slug = c.req.param("provider");
  const provider = getProvider(slug);

  if (!provider) {
    return c.json(notFound(`Unknown provider: ${slug}`), 404);
  }
  if (!provider.adapter.normalise) {
    return c.json(notFound(`Provider '${slug}' does not support normalise`), 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "bad_request", message: "Request body must be valid JSON" }, 400);
  }

  try {
    const canonical = provider.adapter.normalise(body);
    return c.json(canonical);
  } catch (err) {
    if (err instanceof ZodError) {
      return c.json(validationError(err.issues), 400);
    }
    console.error(`[normalise] ${slug}:`, err);
    return c.json(internalError(), 500);
  }
});

app.post("/:provider/clients/build-request", async (c) => {
  const slug = c.req.param("provider");
  const provider = getProvider(slug);

  if (!provider) {
    return c.json(notFound(`Unknown provider: ${slug}`), 404);
  }
  if (!provider.adapter.buildRequest) {
    return c.json(notFound(`Provider '${slug}' does not support build-request`), 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "bad_request", message: "Request body must be valid JSON" }, 400);
  }

  const parsed = CanonicalClientSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(validationError(parsed.error.issues), 400);
  }

  try {
    const request = provider.adapter.buildRequest(parsed.data);
    const response = {
      id: parsed.data.id,
      status: "created" as const,
      created_at: new Date().toISOString(),
    };
    return c.json({ request, response }, 201);
  } catch (err) {
    console.error(`[build-request] ${slug}:`, err);
    return c.json(internalError(), 500);
  }
});

export default app;
