import { track } from "@vercel/analytics/server";
import { type NextRequest, NextResponse } from "next/server";
import { getRegistry } from "@/lib/package";

export const GET = async (_: NextRequest) => {
  if (process.env.NODE_ENV === "production") {
    try {
      await track("Registry download", {
        component: "registry",
      });
    } catch (error) {
      console.error(error);
    }
  }

  return NextResponse.json(await getRegistry());
};
