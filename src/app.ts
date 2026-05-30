import { OpenAPIHono } from "@hono/zod-openapi";

import "./providers/index.js";
import routes from "./routes.js";

const app = new OpenAPIHono();

app.route("/", routes);

export default app;
