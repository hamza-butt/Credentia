import { expect, type Page } from "@playwright/test";

export const roles = {
  trust: "Trust authority",
  upt: "Politehnica University",
  fulda: "Hochschule Fulda",
  bank: "Company issuer",
  academy: "Training provider",
  hamza: "Student",
} as const;

/** Signs in with the demo button on /login and waits for the landing page. */
export async function signInAs(page: Page, role: keyof typeof roles, landing: RegExp) {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(roles[role]) }).click();
  await expect(page).toHaveURL(landing);
}

export async function signInWithPassword(page: Page, email: string, password: string, landing: RegExp) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(landing);
}
