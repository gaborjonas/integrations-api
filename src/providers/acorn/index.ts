import { registerProvider } from "../registry.js";
import { normalise } from "./adapter.js";

registerProvider({
  slug: "acorn",
  adapter: { normalise },
  capabilities: ["normalise"],
});
