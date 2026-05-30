import { OpenAPIHono } from "@hono/zod-openapi";

import "./providers/index.js";
import logger from "./logger.js";
import registerRoutes from "./routes.js";

const app = new OpenAPIHono();

registerRoutes(app);

app.onError((err, c) => {
  logger.error({ err }, "Unhandled error");
  const error = {
    error: "internal_error",
    message: "An unexpected error occurred",
  };

  return c.json(error, 500);
});

export default app;
