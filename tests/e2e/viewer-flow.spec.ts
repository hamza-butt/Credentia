import { expect, type Page, test } from "@playwright/test";
import { signInAs } from "./helpers";

// The company side (SPEC 1, steps 11-13), on the demo share the seed sends to hr@xyz-gmbh.demo.
test.describe.configure({ mode: "serial" });

const MSC = "CRED-UPT-MSC-2026-0087";
const LETTER = "CRED-NOVA-EXP-2026-0007";

async function demoShareUrl(page: Page) {
  await page.goto("/demo/outbox");
  await page.getByRole("link", { name: /hr@xyz-gmbh\.demo/ }).first().click();
  return (await page.getByRole("link", { name: "View the shared documents" }).getAttribute("href"))!;
}

const panel = (page: Page) => page.getByRole("tabpanel");

test("the company opens the URL without an account: both documents verified, pages visible, nothing to download", async ({ page }) => {
  const url = await demoShareUrl(page);
  await page.goto(url);
  await expect(page.getByRole("heading", { name: "Shared with XYZ GmbH by Anna Schmidt" })).toBeVisible();

  await expect(panel(page).getByRole("region", { name: "Result: Verified" })).toBeVisible();
  await expect(panel(page).locator('[data-passed="true"]')).toHaveCount(4);
  await expect(panel(page).getByText("Issued by Politehnica University of Timișoara on 3 July 2026 and unchanged since.")).toBeVisible();
  const pageImage = panel(page).getByRole("img", { name: "Page 1 of 1" });
  await expect(pageImage).toBeVisible();
  await expect.poll(() => pageImage.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(500);

  await page.getByRole("tab", { name: /Experience letter/ }).click();
  await expect(panel(page).getByRole("region", { name: "Result: Verified" })).toBeVisible();
  await expect(panel(page).locator('[data-passed="true"]')).toHaveCount(4);
  await expect(panel(page).getByText("Nova Software SRL", { exact: true })).toBeVisible();

  // View only: no download or print controls and no link to a PDF.
  await expect(page.locator("a[download], a[href$='.pdf'], a[href*='/download']")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /\bdownload\b|\bprint\b/i })).toHaveCount(0);

  const token = url.split("/s/")[1];
  const png = await page.request.get(`/api/share/${token}/page/${MSC}/1`);
  expect(png.status()).toBe(200);
  expect(png.headers()).toMatchObject({ "content-type": "image/png", "cache-control": "no-store", "content-disposition": "inline" });
  // A document of Anna's that is not in this share stays out of reach.
  expect((await page.request.get(`/api/share/${token}/page/CRED-UPT-BSC-2024-0412/1`)).status()).toBe(404);
});

test("after UPT revokes the MSc, the URL shows it revoked and the letter stays verified", async ({ page, browser }) => {
  const upt = await browser.newPage();
  await signInAs(upt, "upt", /\/org$/);
  await upt.locator(`tr[data-credential="${MSC}"]`).getByRole("button", { name: `Actions for ${MSC}` }).click();
  await upt.getByRole("menuitem", { name: "Revoke" }).click();
  await upt.getByRole("button", { name: "Revoke document" }).click();
  await expect(upt.getByText(`${MSC} revoked`)).toBeVisible();
  await upt.close();

  await page.goto(await demoShareUrl(page));
  await expect(panel(page).getByRole("region", { name: "Result: Revoked" })).toBeVisible();
  await expect(panel(page).getByText(/then revoked by them on/)).toBeVisible();
  await expect(page.getByRole("tab", { name: /MSc Software Engineering/ }).getByLabel("Revoked")).toBeVisible();
  await page.getByRole("tab", { name: /Experience letter/ }).click();
  await expect(panel(page).getByRole("region", { name: "Result: Verified" })).toBeVisible();
});

test("on /check, the tampered PDF is not genuine and the original and a downloaded copy are verified", async ({ page }) => {
  await page.goto("/check");
  await page.getByTestId("check-input").setInputFiles("public/demo/tampered-certificate.pdf");
  await expect(page.getByRole("region", { name: "Result: Not genuine" })).toBeVisible();

  await page.getByRole("button", { name: "Check another file" }).click();
  await page.getByTestId("check-input").setInputFiles("public/demo/original-certificate.pdf");
  await expect(page.getByRole("region", { name: "Result: Verified" })).toBeVisible();
  await expect(page.getByText("Fingerprinted in your browser")).toBeVisible();

  // Anna downloads a copy of her BSc and checks that copy.
  await signInAs(page, "anna", /\/me$/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download copy of BSc Computer Science" }).click();
  const copy = await (await download).path();
  await page.goto("/check");
  await page.getByTestId("check-input").setInputFiles({ name: "bsc-copy.pdf", mimeType: "application/pdf", buffer: await import("node:fs/promises").then((fs) => fs.readFile(copy)) });
  await expect(page.getByRole("region", { name: "Result: Verified" })).toBeVisible();
  await expect(page.getByText("BSc Computer Science", { exact: true })).toBeVisible();
});

test("the QR code entry /check?id= shows the result for that certificate, without the holder", async ({ page }) => {
  await page.goto(`/check?id=${LETTER}`);
  await expect(page.getByRole("region", { name: "Result: Verified" })).toBeVisible();
  await expect(page.locator('[data-passed="null"]')).toHaveCount(1);
  await expect(page.getByText("anna.schmidt@gmail.demo")).toHaveCount(0);

  await page.goto(`/check?id=${MSC}`);
  await expect(page.getByRole("region", { name: "Result: Revoked" })).toBeVisible();
  await page.goto("/check?id=CRED-NOPE-2026-0001");
  await expect(page.getByRole("region", { name: "Result: Not genuine" })).toBeVisible();
});

test("unknown and cancelled URLs have their own states", async ({ page }) => {
  await page.goto("/s/this-is-not-a-real-token");
  await expect(page.getByRole("heading", { name: "This URL does not work" })).toBeVisible();

  await signInAs(page, "anna", /\/me$/);
  const headers = { Origin: "http://localhost:3000" };
  const created = await page.request.post("/api/me/shares", {
    headers,
    data: { credentialIds: [LETTER], recipient: "Blue Labs", expiresInDays: 1 },
  });
  expect(created.status()).toBe(201);
  const { shareId, url } = await created.json();
  expect((await page.request.post(`/api/me/shares/${shareId}/cancel`, { headers })).status()).toBe(200);

  await page.goto(url);
  await expect(page.getByRole("region", { name: "Result: URL cancelled" })).toBeVisible();
  await expect(page.getByText("Anna Schmidt stopped sharing these documents with Blue Labs.")).toBeVisible();
  const token = url.split("/s/")[1];
  expect((await page.request.get(`/api/share/${token}/page/${LETTER}/1`)).status()).toBe(403);
});
