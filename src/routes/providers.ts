import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";

import { listProviders } from "../providers/registry.js";

const app = new OpenAPIHono();

const ProviderEntrySchema = z
  .object({
    slug: z.string(),
    supports: z.array(z.enum(["normalise", "build-request"])),
  })
  .openapi("ProviderEntry");

const listRoute = createRoute({
  method: "get",
  path: "/",
  tags: ["Providers"],
  summary: "List registered providers",
  responses: {
    200: {
      description: "Array of registered providers and their capabilities",
      content: { "application/json": { schema: z.array(ProviderEntrySchema) } },
    },
  },
});

app.openapi(listRoute, (c) => c.json(listProviders()));

export default app;
