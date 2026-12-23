import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { asEditor, asReader, expect, test } from "./fixtures";

// WCAG 2.2 AA, and what axe recommends beyond it, for example a single main landmark.
const rules = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const violations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(rules).analyze();
  return violations.map(({ id, nodes }) => ({ id, elements: nodes.map((node) => node.html) }));
};

const pages: [name: string, address: (id: string) => string][] = [
  ["list", () => "/"],
  ["filtered list", () => "/?q=m12&category=connector&minTemp=-25"],
  ["empty list", () => "/?q=gibtesnicht"],
  ["part", (id) => `/parts/${id}`],
  ["edit form", (id) => `/parts/${id}/edit`],
  ["new part", () => "/parts/new"],
  ["comparison", (id) => `/compare?id=1&id=2&id=3&id=${id}`],
  ["comparison without parts", () => "/compare"],
  ["missing part", () => "/parts/0"],
  ["unknown address", () => "/nope"],
];

for (const width of [1440, 390]) {
  test.describe(`at ${String(width)} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test.describe("signed out", () => {
      test("sign-in page", async ({ page }) => {
        await page.goto("/sign-in");
        expect(await violations(page)).toEqual([]);
      });
    });

    test.describe("signed in", () => {
      test.use(asEditor);

      for (const [name, address] of pages) {
        test(name, async ({ page, part }) => {
          await page.goto(address(String(part.id)));
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          expect(await violations(page)).toEqual([]);
        });
      }

      test("the form after a mistake, the filters when open", async ({ page, part }) => {
        await page.goto(`/parts/${String(part.id)}/edit`);
        await page.getByLabel("Teilenummer").fill("");
        await page.getByRole("button", { name: "Speichern" }).click();
        await expect(page.getByLabel("Teilenummer")).toBeFocused();
        expect(await violations(page)).toEqual([]);

        await page.goto("/");
        if (width < 1280) await page.getByText("Filter", { exact: true }).click();
        await expect(page.getByLabel("Relais")).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });
    });
  });
}

test.describe("at every width", () => {
  test.use(asEditor);

  for (const [name, address] of pages) {
    test(`${name} does not scroll sideways`, async ({ page, part }) => {
      await page.goto(address(String(part.id)));
      for (const width of [320, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const sideways = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect.soft(sideways, `pixels at ${String(width)} px`).toBe(0);
      }
    });
  }

  test("at 1440 px every row of the list is one line high", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const heights = await page
      .locator("tbody tr")
      .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height));
    expect(heights).toHaveLength(20);
    // A line between two rows counts half for each, and the first row has only the one below it.
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);
  });
});

test("control: a missing label would be reported", async ({ page }) => {
  await page.goto("/sign-in");
  await page.locator("label[for=email]").evaluate((label) => {
    label.remove();
  });
  expect((await violations(page)).map(({ id }) => id)).toEqual(["label"]);
});

test.describe("with the keyboard only", () => {
  test.use(asReader);

  test("search, choose two parts and compare them", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Zum Inhalt" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Suche", { exact: true })).toBeFocused();
    await page.keyboard.type("BS-ZR08");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toHaveText("2 Teile");
    // The field keeps the focus, so the search can be refined right away.
    await expect(page.getByLabel("Suche", { exact: true })).toBeFocused();

    await tabTo(page, "BS-ZR08-01 vergleichen");
    await page.keyboard.press("Space");
    await tabTo(page, "BS-ZR08-02 vergleichen");
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Vergleich" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "BS-ZR08-02" })).toBeVisible();
  });
});

/** Presses Tab until the control with this label has the focus. */
async function tabTo(page: Page, label: string) {
  const target = page.getByLabel(label);
  for (let presses = 0; presses < 60; presses++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`"${label}" cannot be reached with the Tab key.`);
}
