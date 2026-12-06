import type { NextRequest } from "next/server";
import { getPackage, getRadixPackageNames } from "@/lib/package";
import {
  packageNameOf,
  registryError,
  registryJson,
  trackDownload,
} from "@/lib/registry-response";
import { registryItemName } from "@/lib/registry-variants";

interface RegistryParams {
  params: Promise<{ component: string }>;
}

// `shadcn add @8bitcn/radix/<name>` fetches /r/radix/<name>.json through the
// default `@8bitcn` URL template: the component's Radix UI version.
export const GET = async (_: NextRequest, { params }: RegistryParams) => {
  const { component } = await params;
  const name = packageNameOf(component);

  if (name === null) {
    return registryError("Component must end with .json", 400);
  }

  const packageName = registryItemName(name, "radix");
  const pkg = await getPackage(packageName);

  if (!pkg) {
    return registryError(`Component ${packageName} not found`, 404);
  }

  await trackDownload(packageName);

  return registryJson(pkg);
};

export const generateStaticParams = async () => {
  const packageNames = await getRadixPackageNames();

  return packageNames.map((name) => ({ component: `${name}.json` }));
};
