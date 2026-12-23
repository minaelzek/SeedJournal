import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/living-sakura", "/img2threejs", "/img2threejs/"],
    },
  };
}
