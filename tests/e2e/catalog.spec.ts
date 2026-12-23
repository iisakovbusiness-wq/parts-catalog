import type { Page } from "@playwright/test";

import { asReader, expect, test } from "./fixtures";

// Runs twice, with and without JavaScript, see playwright.config.ts.
test.use(asReader);

const rows = (page: Page) => page.getByRole("table").getByRole("rowheader");
const status = (page: Page) => page.getByRole("status");
const filters = (page: Page) => page.getByRole("search");

test("search for a piece of a part number", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Suche", { exact: true }).fill("m12-04");
  await page.getByRole("button", { name: "Suchen" }).click();
  await expect(rows(page)).toHaveText(["MK-M12-04A", "MK-M12-04AE", "MK-M12-04D"]);
  await expect(page).toHaveURL(/q=m12-04/);
});

test("filter, then take one filter back", async ({ page }) => {
  await page.goto("/");
  await filters(page).getByLabel("Netzteile").check();
  await filters(page).getByLabel("Probenetz").check();
  await filters(page).getByLabel("−40 °C").check();
  await page.getByRole("button", { name: "Filter anwenden" }).click();
  await expect(rows(page)).toHaveText(["PN-HS24-050K"]);

  await page.getByRole("link", { name: "bis −40 °C entfernen" }).click();
  await expect(status(page)).toHaveText("8 Teile");
  await expect(filters(page).getByLabel("beliebig")).toBeChecked();
  await expect(filters(page).getByLabel("Netzteile")).toBeChecked();
});

test("sort by a column, then the other way round", async ({ page }) => {
  await page.goto("/?category=power_supply");
  const current = page.getByRole("columnheader", { name: "Strom" });
  await current.getByRole("link").click();
  await expect(current).toHaveAttribute("aria-sort", "ascending");
  await expect(rows(page).first()).toHaveText("BS-TN24-010");
  await current.getByRole("link").click();
  await expect(current).toHaveAttribute("aria-sort", "descending");
  await expect(rows(page).first()).toHaveText("PN-HS24-200");
});

test("turn the page and keep the filter", async ({ page }) => {
  await page.goto("/?protection=IP67");
  const first = await rows(page).first().textContent();
  await page.getByRole("navigation", { name: "Seiten" }).getByRole("link", { name: "2" }).click();
  await expect(page.getByRole("link", { name: "2", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(rows(page).first()).not.toHaveText(first ?? "");
  await expect(page.getByRole("link", { name: "IP67 entfernen" })).toBeVisible();
});

test("compare two parts and look at the differences only", async ({ page }) => {
  await page.goto("/?q=BS-ZR08");
  await page.getByLabel("BS-ZR08-01 vergleichen").check();
  await page.getByLabel("BS-ZR08-02 vergleichen").check();
  await page.getByRole("button", { name: "Vergleichen" }).click();

  const voltage = page.getByRole("row", { name: /^Nennspannung/ });
  await expect(voltage).toContainText("unterschiedlich");
  await expect(voltage.getByRole("cell")).toHaveText(["24 V", "230 V"]);
  const time = page.getByRole("row", { name: /^Zeitbereich/ });
  await expect(time).not.toContainText("unterschiedlich");

  await page.getByRole("link", { name: "Nur Unterschiede" }).click();
  await expect(time).toBeHidden();
  await expect(voltage).toBeVisible();
});

test("unusable values in an address never end in an error", async ({ page, javaScriptEnabled }) => {
  for (const address of [
    "/?page=-1&sort=drop&minTemp=1e9&category=x&protection=&q=%25_%5C%00%27",
    "/?q[]=1&page[]=2&q=a&q=b",
    "/compare?id=1&id=abc&id=99999999999",
    "/compare",
  ]) {
    const response = await page.goto(address);
    expect(response?.status(), address).toBe(200);
  }
  for (const address of ["/parts/0", "/parts/99999999999", "/parts/abc", "/nope"]) {
    const response = await page.goto(address);
    expect(response?.status(), address).toBe(404);
    // What notFound() leads to is drawn in the browser only. Unknown addresses are plain HTML.
    if (javaScriptEnabled || address === "/nope") {
      await expect(page.getByRole("heading", { name: "Diese Seite gibt es nicht" })).toBeVisible();
    }
  }
});
