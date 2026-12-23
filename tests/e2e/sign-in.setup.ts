import { expect, test } from "@playwright/test";

import { demoAccounts } from "../../lib/demo-accounts";

for (const { role, email, password, name } of demoAccounts) {
  test(`sign in as ${role}`, async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/sign-in");
    await page.getByLabel("E-Mail").fill(email);
    await page.getByLabel("Passwort").fill(password);
    await page.getByRole("button", { name: "Anmelden" }).click();
    await expect(page.getByRole("heading", { name: "Bauteile" })).toBeVisible();
    await expect(page.getByText(`Angemeldet als ${name}`)).toBeVisible();
    await page.context().storageState({ path: `test-results/.auth/${role}.json` });
  });
}
