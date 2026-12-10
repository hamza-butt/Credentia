import { expect, test } from "@playwright/test";

const MAILPIT = "http://127.0.0.1:54324/api/v1";

test("a new person signs up with the invited email and confirms it from the email link", async ({ page, request }) => {
  const email = `lena.popescu+${Date.now()}@gmail.demo`;
  await page.goto(`/register?email=${encodeURIComponent(email)}`);
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.getByLabel("Full name").fill("Lena Popescu");
  await page.getByLabel("Password").fill("Demo-Lena-2026!");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Confirm your email" })).toBeVisible();

  // Signing in before confirming is refused with a clear message.
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("Demo-Lena-2026!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Confirm your email first")).toBeVisible();

  let link: string | undefined;
  await expect(async () => {
    const search = await (await request.get(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    const message = await (await request.get(`${MAILPIT}/message/${search.messages[0].ID}`)).json();
    link = /href="([^"]+)"/.exec(message.HTML)?.[1]?.replaceAll("&amp;", "&");
    expect(link).toBeTruthy();
  }).toPass({ timeout: 15_000 });

  await page.goto(link!);
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole("heading", { name: "Welcome back, Lena" })).toBeVisible();
});
