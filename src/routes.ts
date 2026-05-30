import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";

import logger from "@/logger.js";

import clientsRoute from "./routes/clients.js";
import providersRoute from "./routes/providers.js";

const routes = new OpenAPIHono();

routes.route("/v1/providers", providersRoute);
routes.route("/v1", clientsRoute);

routes.get("/ui", swaggerUI({ url: "/openapi.json" }));
routes.doc("/openapi.json", {
  openapi: "3.0.0",
  info: { title: "Integrations API", version: "1.0.0" },
});
routes.notFound((c) => c.json({ error: "not_found", message: "Route not found" }, 404));
routes.onError((err, c) => {
  logger.error({ err }, "Unhandled error");
  const error = {
    error: "internal_error",
    message: "An unexpected error occurred",
  };

  return c.json(error, 500);
});
export default routes;
