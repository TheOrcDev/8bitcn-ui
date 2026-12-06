import { type NextProxy, NextResponse } from "next/server";
import {
  resolveRegistryDownload,
  trackRegistryDownload,
} from "@/lib/registry-download";

export const proxy: NextProxy = (request, event) => {
  if (request.method === "GET") {
    const component = resolveRegistryDownload(request.nextUrl.pathname);
    if (component !== null) {
      event.waitUntil(trackRegistryDownload(component, request));
    }
  }

  return NextResponse.next();
};

export const config = {
  matcher: ["/r/:path*"],
};
