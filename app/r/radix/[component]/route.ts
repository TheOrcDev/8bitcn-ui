import { track } from "@vercel/analytics/server";
import { notFound } from "next/navigation";
import { type NextRequest, NextResponse } from "next/server";
import { getPackage, getRadixPackageNames } from "@/lib/package";
import { registryItemName } from "@/lib/registry-variants";

interface RegistryParams {
  params: Promise<{ component: string }>;
}

// `shadcn add @8bitcn/radix/<name>` fetches /r/radix/<name>.json through the
// default `@8bitcn` URL template: the component's Radix UI version.
export const GET = async (_: NextRequest, { params }: RegistryParams) => {
  const { component } = await params;

  if (!component.endsWith(".json")) {
    return NextResponse.json(
      { error: "Component must end with .json" },
      { status: 400 }
    );
  }

  const packageName = registryItemName(component.replace(".json", ""), "radix");

  if (process.env.NODE_ENV === "production") {
    try {
      await track("Registry download", {
        component: packageName,
      });
    } catch (error) {
      console.error(error);
    }
  }

  try {
    const pkg = await getPackage(packageName);

    return NextResponse.json(pkg);
  } catch (error) {
    console.error(error);
    notFound();
  }
};

export const generateStaticParams = async () => {
  const packageNames = await getRadixPackageNames();

  return packageNames.map((name) => ({ component: `${name}.json` }));
};
