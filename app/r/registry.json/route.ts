import { getRegistry } from "@/lib/package";
import { registryJson } from "@/lib/registry-response";

export const GET = async () => {
  const registry = await getRegistry();

  return registryJson(registry);
};
