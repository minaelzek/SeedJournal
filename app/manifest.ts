import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Seed Journal",
    short_name: "Seed Journal",
    description:
      "A private reflection ritual that nurtures a living sakura tree.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#f8f4ee",
    theme_color: "#f8f4ee",
    lang: "en",
    dir: "ltr",
    categories: ["lifestyle", "health", "productivity"],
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
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-monochrome-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "monochrome",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    screenshots: [
      {
        src: "/screenshots/narrow-welcome.png",
        sizes: "390x844",
        type: "image/png",
        form_factor: "narrow",
        label: "Welcome to Seed Journal",
      },
      {
        src: "/screenshots/wide-welcome.png",
        sizes: "1440x900",
        type: "image/png",
        form_factor: "wide",
        label: "Seed Journal on a wide display",
      },
    ],
    shortcuts: [
      {
        name: "New reflection",
        short_name: "Reflect",
        description: "Begin a private reflection",
        url: "/journal/new",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Journal",
        short_name: "Journal",
        description: "Open your journal archive",
        url: "/journal",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
