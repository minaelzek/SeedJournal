import { describe, expect, it } from "vitest";
import manifest from "../app/manifest";

describe("web app manifest", () => {
  it("exports the installable Seed Journal manifest", () => {
    const value = manifest();
    expect(value).toMatchObject({
      id: "/",
      name: "Seed Journal",
      short_name: "Seed Journal",
      description:
        "A private reflection ritual that nurtures a living sakura tree.",
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "any",
      background_color: "#f8f4ee",
      theme_color: "#f8f4ee",
      lang: "en",
    });
    expect(value.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/icons/icon-192.png",
          sizes: "192x192",
          purpose: "any",
        }),
        expect.objectContaining({
          src: "/icons/icon-512.png",
          sizes: "512x512",
          purpose: "any",
        }),
        expect.objectContaining({
          src: "/icons/icon-maskable-512.png",
          purpose: "maskable",
        }),
        expect.objectContaining({
          src: "/icons/icon-monochrome-512.png",
          purpose: "monochrome",
        }),
      ]),
    );
    expect(value.screenshots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/screenshots/narrow-welcome.png",
          form_factor: "narrow",
        }),
        expect.objectContaining({
          src: "/screenshots/wide-welcome.png",
          form_factor: "wide",
        }),
      ]),
    );
    expect(value.shortcuts?.map((shortcut) => shortcut.name)).toEqual([
      "New reflection",
      "Journal",
    ]);
    expect(value.categories).toEqual(
      expect.arrayContaining(["lifestyle", "productivity"]),
    );
  });
});
