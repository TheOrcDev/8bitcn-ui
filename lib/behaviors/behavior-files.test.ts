import { describe, expect, it } from "vitest";

import { behaviorItems, behaviorLoaders } from "@/behaviors";
import registry from "@/registry.json";

const registryNames = new Set(registry.items.map((item) => item.name));

// Every behaviors/<item>.behaviors.ts must load (defineBehaviors validates it
// on import), name a registry item, and match its file name.
describe("behaviors files", () => {
  for (const [item, preview] of Object.entries(behaviorItems)) {
    it(`${item} is valid`, async () => {
      const load = behaviorLoaders[preview];
      expect(load).toBeDefined();
      const { default: spec } = await (load as NonNullable<typeof load>)();
      expect(spec.item).toBe(item);
      expect(registryNames.has(item)).toBe(true);
    });
  }
});
