import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";

import clientsRoute from "./routes/clients.js";
import providersRoute from "./routes/providers.js";

function registerRoutes(app: OpenAPIHono) {
  app.get("/ui", swaggerUI({ url: "/openapi.json" }));
  app.route("/v1/providers", providersRoute);
  app.route("/v1", clientsRoute);
  app.doc("/openapi.json", {
    openapi: "3.0.0",
    info: { title: "Integrations API", version: "1.0.0" },
  });
  app.notFound((c) => c.json({ error: "not_found", message: "Route not found" }, 404));
}

export default registerRoutes;
