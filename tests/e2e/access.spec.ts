import type { Page, Request } from "@playwright/test";

import { asEditor, asReader, expect, signedOut, test } from "./fixtures";

test("every answer forbids frames and guessing its type", async ({ request }) => {
  for (const address of ["/sign-in", "/nope"]) {
    expect((await request.get(address)).headers(), address).toMatchObject({
      "content-security-policy": "frame-ancestors 'none'",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    });
  }
});

test.describe("a reader", () => {
  test.use(asReader);

  test("gets no way to edit and no page for it", async ({ page, part }) => {
    await page.goto(`/parts/${String(part.id)}`);
    await expect(page.getByRole("heading", { name: part.name })).toBeVisible();
    await expect(page.getByRole("link", { name: "Bearbeiten" })).toHaveCount(0);
    for (const address of [`/parts/${String(part.id)}/edit`, "/parts/new"]) {
      const response = await page.goto(address);
      expect(response?.status(), address).toBe(404);
    }
  });
});

test.describe("the actions of the editors", () => {
  test.use(asEditor);

  const actions = [
    { name: "withdraw", catchCall: catchWithdraw, change: { published: false } },
    { name: "save", catchCall: catchSave, change: { name: "Von einem Leser geändert" } },
  ];
  for (const { name, catchCall, change } of actions) {
    test(`refuse a reader who calls them directly: ${name}`, async ({
      page,
      part,
      stored,
      playwright,
    }) => {
      // What the browser of an editor sends when the button is pressed, caught before it leaves.
      const call = await catchCall(page, part.id);
      const request = (options: object) =>
        playwright.request.newContext({ baseURL: process.env.BASE_URL, ...options });
      const [reader, nobody, editor] = await Promise.all([
        request(asReader),
        request(signedOut),
        request(asEditor),
      ]);

      expect((await reader.fetch(call.url, call.options)).status()).toBe(404);
      const answer = await nobody.fetch(call.url, call.options);
      expect(answer.headers()["x-action-redirect"]).toContain("/sign-in");
      expect(await stored(part.id)).toEqual(part);

      // Control: the very same call works with the session of an editor.
      await editor.fetch(call.url, call.options);
      expect(await stored(part.id)).toMatchObject({ ...change, version: part.version + 1 });

      await Promise.all([reader.dispose(), nobody.dispose(), editor.dispose()]);
    });
  }
});

async function catchWithdraw(page: Page, id: number) {
  await page.goto(`/parts/${String(id)}`);
  return catchAction(page, () => page.getByRole("button", { name: "Zurückziehen" }).click());
}

async function catchSave(page: Page, id: number) {
  await page.goto(`/parts/${String(id)}/edit`);
  await page.getByLabel("Bezeichnung").fill("Von einem Leser geändert");
  return catchAction(page, () => page.getByRole("button", { name: "Speichern" }).click());
}

/** Stops the request of a Server Action and returns it, ready to be sent by somebody else. */
async function catchAction(page: Page, trigger: () => Promise<void>) {
  const caught = new Promise<Request>((resolve) => {
    void page.route("**/*", async (route) => {
      if (route.request().headers()["next-action"] === undefined) return route.continue();
      resolve(route.request());
      return route.abort();
    });
  });
  await trigger();
  const request = await caught;
  await page.unroute("**/*");
  const headers = await request.allHeaders();
  delete headers.cookie;
  return {
    url: request.url(),
    options: { method: "POST", headers, data: request.postDataBuffer() ?? undefined },
  };
}
