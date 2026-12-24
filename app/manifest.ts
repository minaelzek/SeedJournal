import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Seed Journal",
    short_name: "Seed Journal",
    description:
      "A private reflection ritual that nurtures a living sakura tree.",
    start_url: "/welcome",
    scope: "/",
    display: "standalone",
    background_color: "#f5f3ed",
    theme_color: "#c78179",
    lang: "en",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
