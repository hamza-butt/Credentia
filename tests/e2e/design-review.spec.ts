import { execSync } from "node:child_process";
import { expect, type Page, test } from "@playwright/test";
import { roles, signInAs } from "./helpers";

// Design quality gate (SPEC 7a): full-page screenshots at 1440 and 375 px into design-review/.
// Reseeds first, because demo.spec.ts (which runs before it) approves, issues and revokes.
type Shot = { name: string; path: string | ((page: Page) => Promise<string>); as?: keyof typeof roles; landing?: RegExp };

/** The demo share URL, as the seed sent it to hr@xyz-gmbh.demo. */
async function demoShare(page: Page) {
  await page.goto("/demo/outbox");
  await page.getByRole("link", { name: /hr@xyz-gmbh\.demo/ }).first().click();
  return (await page.getByRole("link", { name: "View the shared documents" }).getAttribute("href"))!;
}

const pages: Shot[] = [
  { name: "home", path: "/" },
  { name: "design", path: "/design" },
  { name: "login", path: "/login" },
  { name: "register", path: "/register" },
  { name: "outbox", path: "/demo/outbox" },
  { name: "trust", path: "/trust", as: "trust", landing: /\/trust$/ },
  { name: "org-dashboard", path: "/org", as: "upt", landing: /\/org$/ },
  { name: "org-pending", path: "/org", as: "academy", landing: /\/org$/ },
  { name: "org-register", path: "/org/register", as: "hamza", landing: /\/me$/ },
  { name: "me", path: "/me", as: "hamza", landing: /\/me$/ },
  { name: "me-shares", path: "/me/shares", as: "hamza", landing: /\/me$/ },
  { name: "share", path: demoShare },
  { name: "share-unknown", path: "/s/this-is-not-a-real-token" },
  { name: "check", path: "/check" },
  { name: "check-id", path: "/check?id=CRED-HSFU-MSC-2026-0087" },
];
const widths = [1440, 375];

test.beforeAll(() => {
  execSync("npm run seed", { stdio: "ignore" });
});

for (const { name, path, as, landing } of pages) {
  for (const width of widths) {
    test(`${name} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      if (as) await signInAs(page, as, landing!);
      await page.goto(typeof path === "string" ? path : await path(page));
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      // Every streamed section has loaded (the /design page shows skeletons on purpose).
      if (name !== "design") await expect(page.locator("[data-slot=skeleton]")).toHaveCount(0);
      // No horizontal scrolling at any width.
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ path: `design-review/${name}-${width}.png`, fullPage: true, animations: "disabled" });
    });
  }
}
