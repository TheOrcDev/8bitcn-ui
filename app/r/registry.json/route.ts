import { getRegistry } from "@/lib/package";
import { registryJson, trackDownload } from "@/lib/registry-response";

export const GET = async () => {
  const registry = await getRegistry();

  await trackDownload("registry");

  return registryJson(registry);
};
