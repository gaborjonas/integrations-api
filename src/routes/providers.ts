import { Hono } from "hono";
import { listProviders } from "../providers/registry.js";

const app = new Hono();

app.get("/", (c) => c.json(listProviders()));

export default app;
