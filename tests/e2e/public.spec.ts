import { completeWelcomeSandbox, openWelcome } from "./support/app";
import { test } from "./support/fixtures";
import { waitForIdle } from "./support/ready";

test.describe("public surfaces", () => {
  test("welcome sandbox and follow-up", async ({ page, auditScreen }) => {
    await openWelcome(page);
    await waitForIdle(page);
    await auditScreen("welcome");
    await completeWelcomeSandbox(page);
    await auditScreen("welcome sandbox");
  });

  test("privacy and terms", async ({ page, auditScreen }) => {
    await page.goto("/privacy", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "How a journal is kept." }).waitFor();
    await auditScreen("privacy");

    await page.goto("/terms", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Terms of the garden." }).waitFor();
    await auditScreen("terms");
  });

  test("unknown paths render the not-found screen", async ({ page, auditScreen }) => {
    const response = await page.goto("/this-path-does-not-grow", {
      waitUntil: "domcontentloaded",
    });
    test.expect(response?.status()).toBe(404);
    await page.getByRole("heading", { name: "This path does not grow here." }).waitFor();
    await page.waitForFunction(() => document.title === "Page not found · Seed Journal");
    await auditScreen("404");
  });
});
