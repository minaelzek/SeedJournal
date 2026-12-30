import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isWorkersDevHostname } from "@/lib/http/request-origin";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const requestHeaders = await headers();
  const host = (
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    ""
  )
    .split(":")[0]
    ?.trim()
    .toLowerCase();

  if (host && isWorkersDevHostname(host)) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: ["/welcome", "/privacy", "/terms"],
      disallow: [
        "/",
        "/journal",
        "/api/",
        "/settings",
        "/img2threejs",
        "/living-sakura",
        "/design-system",
      ],
    },
  };
}
