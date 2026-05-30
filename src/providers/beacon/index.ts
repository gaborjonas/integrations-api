import { registerProvider } from "../registry.js";
import { normalise } from "./adapter.js";

registerProvider({
  slug: "beacon",
  adapter: { normalise },
  capabilities: ["normalise"],
});
