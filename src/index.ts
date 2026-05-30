import { serve } from "@hono/node-server";
import { Hono } from "hono";

// Register all providers before mounting routes
import "./providers/index.js";

import providersRoute from "./routes/providers.js";
import clientsRoute from "./routes/clients.js";

const app = new Hono();

app.route("/v1/providers", providersRoute);
app.route("/v1", clientsRoute);

app.notFound((c) => c.json({ error: "not_found", message: "Route not found" }, 404));

app.onError((err, c) => {
  console.error("Unhandled error:", err);
  return c.json({ error: "internal_error", message: "An unexpected error occurred" }, 500);
});

serve({ fetch: app.fetch, port: 3000 }, (info) => {
  console.log(`Server running on http://localhost:${info.port}`);
});
