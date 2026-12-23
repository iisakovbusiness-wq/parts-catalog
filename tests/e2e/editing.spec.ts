import { eq } from "drizzle-orm";

import { parts } from "../../db/schema";
import { asEditor, asReader, expect, numberStart, test } from "./fixtures";

// Runs twice, with and without JavaScript, see playwright.config.ts.
test.use(asEditor);

test("add a part, publish it and take it back", async ({
  page,
  database,
  browser,
  javaScriptEnabled,
}, { project }) => {
  const number = `${numberStart}NEU-${String(project.name.length)}`;
  await database.delete(parts).where(eq(parts.number, number));

  await page.goto("/");
  await page.getByRole("link", { name: "Neues Teil" }).click();
  await page.getByLabel("Teilenummer").fill(number);
  await page.getByLabel("Bezeichnung").fill("Näherungsschalter für den Test");
  await page.getByLabel("Kategorie").selectOption("Sensoren");
  await page.getByLabel("Hersteller").fill("Beispielwerk Nord");
  await page.getByLabel("Beschreibung").fill("Wird gleich wieder gelöscht.");
  await page.getByLabel("Nennspannung").fill("24");
  await page.getByLabel("Nennstrom").fill("0,25");
  await page.getByLabel("Mindesttemperatur").fill("-25");
  await page.getByLabel("Höchsttemperatur").fill("70");
  await page.getByLabel("Schutzart").selectOption("IP67");
  await page.getByLabel("Weitere Merkmale").fill("Ausgang: PNP");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("Entwurf", { exact: true })).toBeVisible();
  await expect(page.getByText("0,25 A")).toBeVisible();
  const actions = page.getByRole("region", { name: "Redaktion" }).locator("a, button");
  await expect(actions).toHaveText(["Veröffentlichen", "Bearbeiten"]);
  await expect(actions.first()).toContainClass("button-primary");

  const reader = await browser.newContext(asReader);
  const seenByReader = async () => (await reader.request.get(page.url())).status();
  expect(await seenByReader()).toBe(404);
  await page.getByRole("button", { name: "Veröffentlichen" }).click();
  await expect(page.getByRole("status")).toContainText("Leser sehen das Teil jetzt.");
  await expect(actions).toHaveText(["Bearbeiten", "Zurückziehen"]);
  await expect(actions.first()).toContainClass("button-primary");
  if (javaScriptEnabled) await expect(actions.last()).toBeFocused();
  expect(await seenByReader()).toBe(200);
  await page.getByRole("button", { name: "Zurückziehen" }).click();
  await expect(page.getByRole("status")).toContainText("Leser sehen das Teil nicht mehr.");
  expect(await seenByReader()).toBe(404);

  await reader.close();
  await database.delete(parts).where(eq(parts.number, number));
});

test("mistakes are explained at the field and nothing typed is lost", async ({ page, part }) => {
  await page.goto(`/parts/${String(part.id)}/edit`);
  const voltage = page.getByLabel("Nennspannung");
  await voltage.fill("viel");
  await page.getByLabel("Bezeichnung").fill("Neuer Name");
  await page.getByLabel("Kategorie").selectOption("Relais");
  await page.getByLabel("Höchsttemperatur").fill("-40");
  await page.getByRole("button", { name: "Speichern" }).click();

  await expect(voltage).toHaveAttribute("aria-invalid", "true");
  await expect(voltage).toHaveAccessibleDescription("Bitte eine Zahl eingeben, zum Beispiel 2,5.");
  await expect(page.getByLabel("Höchsttemperatur")).toHaveAccessibleDescription(
    /mindestens so hoch/,
  );
  await expect(page.getByLabel("Bezeichnung")).toHaveAttribute("aria-invalid", "false");
  await expect(voltage).toHaveValue("viel");
  await expect(page.getByLabel("Bezeichnung")).toHaveValue("Neuer Name");
  await expect(page.getByLabel("Kategorie")).toHaveValue("relay");
});

test("a number that is taken is refused", async ({ page, part }) => {
  await page.goto(`/parts/${String(part.id)}/edit`);
  await page.getByLabel("Teilenummer").fill("BN-IS08-02");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByLabel("Teilenummer")).toHaveAccessibleDescription(
    "Diese Teilenummer gibt es schon.",
  );
});

test("a change based on an old version overwrites nothing", async ({
  page,
  part,
  stored,
  context,
}) => {
  await page.goto(`/parts/${String(part.id)}/edit`);

  const colleague = await context.newPage();
  await colleague.goto(`/parts/${String(part.id)}/edit`);
  await colleague.getByLabel("Bezeichnung").fill("Name der Kollegin");
  await colleague.getByLabel("Kategorie").selectOption("Relais");
  await colleague.getByRole("button", { name: "Speichern" }).click();
  await expect(colleague.getByRole("heading", { name: "Name der Kollegin" })).toBeVisible();

  await page.getByLabel("Bezeichnung").fill("Mein Name");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("inzwischen von jemand anderem geändert")).toBeVisible();
  await expect(page.getByLabel("Bezeichnung")).toHaveValue("Mein Name");
  await expect(page.getByLabel("Bezeichnung")).toHaveAccessibleDescription(
    "Jetzt gespeichert: Name der Kollegin",
  );
  await expect(page.getByLabel("Kategorie")).toHaveAccessibleDescription(
    "Jetzt gespeichert: Relais",
  );
  await expect(page.getByLabel("Hersteller")).toHaveAccessibleDescription("");
  expect(await stored(part.id)).toMatchObject({ name: "Name der Kollegin", version: 2 });

  // Saving again is allowed, now that the editor has seen what it replaces.
  await page.getByRole("button", { name: "Trotzdem speichern" }).click();
  await expect(page.getByRole("heading", { name: "Mein Name" })).toBeVisible();
  expect(await stored(part.id)).toMatchObject({ name: "Mein Name", version: 3 });
});
