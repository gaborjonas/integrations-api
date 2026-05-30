import type { CanonicalClient } from "../canonical/schema.js";

export interface Adapter {
  normalise?(raw: unknown): CanonicalClient;
  buildRequest?(canonical: CanonicalClient): unknown;
}

export type Capability = "normalise" | "build-request";

export interface ProviderEntry {
  slug: string;
  adapter: Adapter;
  capabilities: Capability[];
}

const registry = new Map<string, ProviderEntry>();

export function registerProvider(entry: ProviderEntry): void {
  registry.set(entry.slug, entry);
}

export function getProvider(slug: string): ProviderEntry | undefined {
  return registry.get(slug);
}

export function listProviders(): Array<{ slug: string; supports: Capability[] }> {
  return Array.from(registry.values()).map(({ slug, capabilities }) => ({
    slug,
    supports: capabilities,
  }));
}
