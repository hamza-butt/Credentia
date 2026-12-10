import { expect, test } from "@playwright/test";
import { signInAs, signInWithPassword } from "./helpers";

test.describe.configure({ mode: "serial" });

test("a pending organisation waits for verification", async ({ page }) => {
  await signInAs(page, "academy", /\/org$/);
  await expect(page.getByRole("heading", { name: "Waiting for verification" })).toBeVisible();
  await expect(page.getByText("Pending verification")).toBeVisible();
});

test("the trust authority approves Timișoara Coding Academy", async ({ page }) => {
  await signInAs(page, "trust", /\/trust$/);
  const card = page.locator("article", { hasText: "Timișoara Coding Academy" });
  await expect(card.getByText("not at codingacademy.ro")).toBeVisible();
  await card.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Timișoara Coding Academy is verified and has its own digital stamp")).toBeVisible();
  await expect(page.getByRole("heading", { name: "No organisations are waiting" })).toBeVisible();
  await expect(page.locator("li", { hasText: "Timișoara Coding Academy" }).getByText("Verified organisation")).toBeVisible();
});

test("UPT issues a certificate to Lena, who gets an invite, then revokes it", async ({ page }) => {
  await signInAs(page, "upt", /\/org$/);
  await expect(page.getByRole("heading", { name: "Politehnica University of Timișoara" })).toBeVisible();

  await page.getByTestId("pdf-input").setInputFiles("public/demo/sample-certificate.pdf");
  await expect(page.getByAltText("First page of the PDF")).toBeVisible();
  await expect(page.getByText("1 page ·")).toBeVisible();
  await page.getByLabel("Recipient email").fill("Lena.Popescu@gmail.demo ");
  await page.getByLabel("Recipient name").fill("Lena Popescu");
  await page.getByLabel("Title").fill("Certificate of Completion, Applied Machine Learning");
  await page.getByRole("combobox", { name: "Type" }).click();
  await page.getByRole("option", { name: "Certificate" }).click();
  await page.getByRole("button", { name: "Issue document" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("lena.popescu@gmail.demo?")).toBeVisible();
  await dialog.getByRole("button", { name: "Issue", exact: true }).click();
  await expect(dialog.getByRole("heading", { name: "Issued" })).toBeVisible({ timeout: 20_000 });
  const id = (await dialog.locator(".font-mono").first().textContent())!.trim();
  expect(id).toMatch(/^CRED-UPT-CERT-\d{4}-\d{4}$/);
  await dialog.getByRole("button", { name: "Issue another" }).click();

  const row = page.locator(`tr[data-credential="${id}"]`);
  await expect(row.getByText("lena.popescu@gmail.demo")).toBeVisible();
  await expect(row.getByText("Valid")).toBeVisible();

  await page.goto("/demo/outbox");
  await page.getByRole("link", { name: /lena\.popescu@gmail\.demo/ }).first().click();
  await expect(page.getByRole("heading", { name: /sent you a document on CREDENTIA/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create my account" })).toHaveAttribute("href", /\/register\?email=lena\.popescu%40gmail\.demo/);

  await page.goto("/org");
  await page.locator(`tr[data-credential="${id}"]`).getByRole("button", { name: `Actions for ${id}` }).click();
  await page.getByRole("menuitem", { name: "Revoke" }).click();
  await page.getByRole("button", { name: "Revoke document" }).click();
  await expect(page.getByText(`${id} revoked`)).toBeVisible();
  await expect(page.locator(`tr[data-credential="${id}"]`).getByText("Revoked")).toBeVisible();
});

test("a new organisation registers, waits, and can be rejected with a reason", async ({ page, browser }) => {
  await signInWithPassword(page, "max.weber@gmail.demo", "Demo-Max-2026!", /\/me$/);
  await page.goto("/org/register");
  await page.getByText("Company", { exact: true }).click();
  await page.getByLabel("Official name").fill("Weber Consulting");
  await page.getByLabel("Website domain").fill("https://www.weber-consulting.de/");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Official contact email").fill("max.weber@gmail.demo");
  await expect(page.getByText("This email is not at weber-consulting.de")).toBeVisible();
  await page.getByRole("button", { name: "Register organisation" }).click();
  await expect(page.getByRole("heading", { name: "Waiting for verification" })).toBeVisible();

  const trust = await browser.newPage();
  await signInAs(trust, "trust", /\/trust$/);
  const card = trust.locator("article", { hasText: "Weber Consulting" });
  await expect(card.getByText("weber-consulting.de", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Reject" }).click();
  await trust.getByLabel("Reason").fill("The contact email is not at the organisation's domain.");
  await trust.getByRole("button", { name: "Reject registration" }).click();
  await expect(trust.getByText("Weber Consulting was rejected")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Registration not approved" })).toBeVisible();
  await expect(page.getByText("The contact email is not at the organisation's domain.")).toBeVisible();
});
