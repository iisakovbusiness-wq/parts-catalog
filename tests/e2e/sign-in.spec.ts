import { expect, type Page, test } from "@playwright/test";

// Runs twice, with and without JavaScript, see playwright.config.ts.

async function signIn(page: Page, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("E-Mail").fill("leser@example.com");
  await page.getByLabel("Passwort").fill(password);
  await page.getByRole("button", { name: "Anmelden" }).click();
}

test("sign in and out again", async ({ page, context }) => {
  await signIn(page, "demo-lesen");
  await expect(page.getByRole("heading", { name: "Bauteile" })).toBeVisible();
  const cookies = await context.cookies();

  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page).toHaveURL("/sign-in");
  // The session itself has ended, a copy of its cookie is worth nothing.
  await context.addCookies(cookies);
  await page.goto("/");
  await expect(page).toHaveURL("/sign-in");
});

test("a wrong password is refused and the address stays in the field", async ({ page }) => {
  await signIn(page, "falsch");
  await expect(page.getByText("E-Mail oder Passwort stimmt nicht.")).toBeVisible();
  await expect(page.getByLabel("E-Mail")).toHaveValue("leser@example.com");
  await page.goto("/");
  await expect(page).toHaveURL("/sign-in");
});
