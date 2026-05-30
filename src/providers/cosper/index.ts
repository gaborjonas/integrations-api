import { registerProvider } from "../registry.js";
import { buildRequest } from "./adapter.js";

registerProvider({
  slug: "cosper",
  adapter: { buildRequest },
  capabilities: ["build-request"],
});
