import type { NextRequest } from "next/server";
import { getAllPackageNames, getPackage } from "@/lib/package";
import {
  packageNameOf,
  registryError,
  registryJson,
  trackDownload,
} from "@/lib/registry-response";

interface RegistryParams {
  params: Promise<{ component: string }>;
}

export const GET = async (_: NextRequest, { params }: RegistryParams) => {
  const { component } = await params;
  const packageName = packageNameOf(component);

  if (packageName === null) {
    return registryError("Component must end with .json", 400);
  }

  const pkg = await getPackage(packageName);

  if (!pkg) {
    return registryError(`Component ${packageName} not found`, 404);
  }

  await trackDownload(packageName);

  return registryJson(pkg);
};

export const generateStaticParams = async () => {
  const packageNames = await getAllPackageNames();

  return packageNames.map((name) => ({ component: `${name}.json` }));
};
