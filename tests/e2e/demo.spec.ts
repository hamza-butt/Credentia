import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

// The 3-minute pitch demo (SPEC 9), start to finish, driven from the home page's role cards.
test.describe.configure({ mode: "serial" });

async function signInFromHome(page: Page, action: string, landing: RegExp) {
  await page.context().clearCookies();
  await page.goto("/");
  await page.getByRole("button", { name: action }).click();
  await expect(page).toHaveURL(landing);
}

let shareUrl = "";

test("1. the trust authority approves Timișoara Coding Academy", async ({ page }) => {
  await signInFromHome(page, "Sign in as trust authority", /\/trust$/);
  await page.locator("article", { hasText: "Timișoara Coding Academy" }).getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Timișoara Coding Academy is verified and has its own digital stamp")).toBeVisible();
});

test("2. UPT issues the sample certificate to Lena, who gets an invite email", async ({ page }) => {
  await signInFromHome(page, "Sign in as UPT", /\/org$/);
  await page.getByTestId("pdf-input").setInputFiles("public/demo/sample-certificate.pdf");
  await expect(page.getByAltText("First page of the PDF")).toBeVisible();
  await page.getByLabel("Recipient email").fill("lena.popescu@gmail.demo");
  await page.getByLabel("Recipient name").fill("Lena Popescu");
  await page.getByLabel("Title").fill("Certificate of Completion, Applied Machine Learning");
  await page.getByRole("combobox", { name: "Type" }).click();
  await page.getByRole("option", { name: "Certificate" }).click();
  await page.getByRole("button", { name: "Issue document" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Issue", exact: true }).click();
  await expect(dialog.getByRole("heading", { name: "Issued" })).toBeVisible({ timeout: 20_000 });

  await page.goto("/demo/outbox");
  await page.getByRole("link", { name: /lena\.popescu@gmail\.demo/ }).first().click();
  await expect(page.getByRole("link", { name: "Create my account" })).toBeVisible();
});

test("3. Hamza checks a downloaded copy, then shares the MSc and the experience letter with XYZ GmbH", async ({ page }) => {
  await signInFromHome(page, "Sign in as Hamza", /\/me$/);
  const msc = page.locator("article").filter({ has: page.getByRole("heading", { name: "MSc Global Software Development", exact: true }) });
  await expect(msc.getByText("Verified", { exact: true })).toBeVisible();
  await expect(page.locator("article", { hasText: "Deutsche Bank AG" })).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download copy of MSc Global Software Development" }).click();
  const copy = await readFile(await (await download).path());
  await page.goto("/check");
  await page.getByTestId("check-input").setInputFiles({ name: "msc-copy.pdf", mimeType: "application/pdf", buffer: copy });
  await expect(page.getByRole("region", { name: "Result: Verified" })).toBeVisible();

  await page.goto("/me");
  await page.getByRole("checkbox", { name: "Select MSc Global Software Development" }).click();
  await page.getByRole("checkbox", { name: /^Select Experience letter/ }).click();
  await page.getByRole("region", { name: "Selection" }).getByRole("button", { name: "Generate URL" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Company name").fill("XYZ GmbH");
  await dialog.getByText("2 days", { exact: true }).click();
  await dialog.getByRole("button", { name: "Generate URL" }).click();
  shareUrl = (await dialog.getByTestId("share-url").textContent())!.trim();
  expect(shareUrl).toMatch(/\/s\/[A-Za-z0-9_-]{43}$/);
});

test("4. XYZ GmbH opens the URL without an account: both verified, pages visible, nothing to download", async ({ browser }) => {
  const company = await browser.newPage();
  await company.goto(shareUrl);
  await expect(company.getByRole("heading", { name: "Shared with XYZ GmbH by Hamza Butt" })).toBeVisible();
  for (const tab of [/MSc Global Software Development/, /Experience letter/]) {
    await company.getByRole("tab", { name: tab }).click();
    const panel = company.getByRole("tabpanel");
    await expect(panel.getByRole("region", { name: "Result: Verified" })).toBeVisible();
    await expect(panel.locator('[data-passed="true"]')).toHaveCount(4);
    await expect(panel.getByRole("img", { name: /^Page 1 of/ })).toBeVisible();
  }
  await expect(company.locator("a[download], a[href$='.pdf'], a[href*='/download']")).toHaveCount(0);
  await company.close();
});

test("5. Hochschule Fulda revokes the MSc: the URL shows it revoked, the experience letter stays verified", async ({ page, browser }) => {
  await signInFromHome(page, "Sign in as Hochschule Fulda", /\/org$/);
  const id = "CRED-HSFU-MSC-2026-0087";
  await page.locator(`tr[data-credential="${id}"]`).getByRole("button", { name: `Actions for ${id}` }).click();
  await page.getByRole("menuitem", { name: "Revoke" }).click();
  await page.getByRole("button", { name: "Revoke document" }).click();
  await expect(page.getByText(`${id} revoked`)).toBeVisible();

  const company = await browser.newPage();
  await company.goto(shareUrl);
  await expect(company.getByRole("tabpanel").getByRole("region", { name: "Result: Revoked" })).toBeVisible();
  await company.getByRole("tab", { name: /Experience letter/ }).click();
  await expect(company.getByRole("tabpanel").getByRole("region", { name: "Result: Verified" })).toBeVisible();
  await company.close();
});

test("6. on /check the tampered PDF is not genuine and the original is verified", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Check a document" }).first().click();
  await expect(page).toHaveURL(/\/check$/);
  await page.getByTestId("check-input").setInputFiles("public/demo/tampered-certificate.pdf");
  await expect(page.getByRole("region", { name: "Result: Not genuine" })).toBeVisible();
  await page.getByRole("button", { name: "Check another file" }).click();
  await page.getByTestId("check-input").setInputFiles("public/demo/original-certificate.pdf");
  await expect(page.getByRole("region", { name: "Result: Verified" })).toBeVisible();
});

test("the home page's company card opens the demo URL the seed sent", async ({ page }) => {
  await page.context().clearCookies();
  await page.goto("/");
  await page.getByRole("link", { name: "Open the URL" }).click();
  await expect(page).toHaveURL(/\/s\/[A-Za-z0-9_-]{43}$/);
  await expect(page.getByRole("heading", { name: "Shared with XYZ GmbH by Hamza Butt" })).toBeVisible();
});
