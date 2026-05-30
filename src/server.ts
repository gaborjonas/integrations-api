import { serve } from "@hono/node-server";

import app from "./app.js";
import logger from "./logger.js";
const port = 3000;

const server = serve({ fetch: app.fetch, port: port }, (info) => {
  logger.info(
    {
      port: info.port,
      openapi: `/openapi.json`,
      ui: `/ui`,
    },
    `Server running on http://localhost:${info.port}`,
  );
});

process.on("SIGINT", () => {
  server.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  server.close((err) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    process.exit(0);
  });
});
