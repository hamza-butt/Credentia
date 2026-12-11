import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { signInAs } from "./helpers";

test.describe.configure({ mode: "serial" });

test("Hamza sees the documents from Hochschule Fulda and Deutsche Bank and downloads a copy", async ({ page }) => {
  await signInAs(page, "hamza", /\/me$/);
  await expect(page.getByRole("heading", { name: "Welcome back, Hamza" })).toBeVisible();

  const msc = page.locator("article", { hasText: "MSc Global Software Development" });
  const letter = page.locator("article", { hasText: "Experience letter" });
  await expect(msc.getByText("Hochschule Fulda")).toBeVisible();
  await expect(letter.getByText("Deutsche Bank AG")).toBeVisible();
  await expect(msc.getByText("Verified")).toBeVisible();

  const download = page.waitForEvent("download");
  await msc.getByRole("button", { name: "Download copy of MSc Global Software Development" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("CRED-HSFU-MSC-2026-0087.pdf");
  expect((await readFile(await file.path())).subarray(0, 5).toString()).toBe("%PDF-");
});

test("Hamza's session cannot download someone else's document; no session gets 401", async ({ page, request }) => {
  expect((await request.get("/api/me/documents/CRED-HSFU-MSC-2026-0087/download")).status()).toBe(401);
  await signInAs(page, "hamza", /\/me$/);
  const response = await page.request.get("/api/me/documents/CRED-UPT-HACK-2026-1044/download");
  expect(response.status()).toBe(404);
  expect((await response.json()).error.code).toBe("not_found");
});

test("Hamza shares the MSc and the experience letter with XYZ GmbH for 2 days, then cancels the URL", async ({ page }) => {
  await signInAs(page, "hamza", /\/me$/);
  await page.getByRole("checkbox", { name: "Select MSc Global Software Development" }).click();
  await page.getByRole("checkbox", { name: /^Select Experience letter/ }).click();
  await expect(page.getByText("2 documents selected")).toBeVisible();
  await page.getByRole("region", { name: "Selection" }).getByRole("button", { name: "Generate URL" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Share 2 documents" })).toBeVisible();
  await dialog.getByLabel("Company name").fill("XYZ GmbH");
  await dialog.getByText("2 days", { exact: true }).click();
  await dialog.getByRole("button", { name: "Generate URL" }).click();

  await expect(dialog.getByRole("heading", { name: "URL ready for XYZ GmbH" })).toBeVisible();
  await expect(dialog.getByTestId("share-url")).toHaveText(/^http:\/\/localhost:3000\/s\/[A-Za-z0-9_-]{43}$/);
  await expect(dialog.getByRole("img", { name: /QR code/ })).toBeVisible();
  await expect(dialog.getByText("View only: the company cannot download these documents.")).toBeVisible();
  await dialog.getByRole("link", { name: "See shared URLs" }).click();

  await expect(page).toHaveURL(/\/me\/shares$/);
  const row = page.getByTestId("share-row").first();
  await expect(row.getByText("XYZ GmbH")).toBeVisible();
  await expect(row.getByText("MSc Global Software Development")).toBeVisible();
  await expect(row.getByText("Experience letter, Junior Software Engineer")).toBeVisible();
  await expect(row.getByText(/Expires in (1 day 23 h|2 days)/)).toBeVisible();
  await expect(row.getByText("Not opened yet")).toBeVisible();

  await row.getByRole("button", { name: "Cancel URL" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel URL" }).click();
  await expect(page.getByText("Share cancelled: XYZ GmbH can no longer open the URL")).toBeVisible();
  await expect(row.getByText("Cancelled")).toBeVisible();
  await expect(row.getByRole("button", { name: "Cancel URL" })).toHaveCount(0);
});
