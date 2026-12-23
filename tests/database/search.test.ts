import { describe, expect, test } from "bun:test";
import { sql } from "drizzle-orm";

import { parts, type Role } from "@/db/schema";
import { asRole } from "@/lib/db";
import { partInput, toValues } from "@/lib/part-input";
import { contains, createPart, listManufacturers, searchParts, updatePart } from "@/lib/parts";
import { parseFilter } from "@/lib/search-params";

import { rolledBack, superuser } from "./connections";

const search = (address: string, role: Role = "reader") => {
  const params = new URLSearchParams(address);
  const values = Object.fromEntries([...params.keys()].map((key) => [key, params.getAll(key)]));
  return searchParts(role, parseFilter(values));
};
const numbers = async (address: string, role?: Role) =>
  (await search(address, role)).parts.map((part) => part.number);

describe("search", () => {
  test("finds a piece from the middle of a part number", async () => {
    expect(await numbers("q=s12-04h")).toEqual(["BN-IS12-04H"]);
  });

  test("needs every word, in any order and in different columns", async () => {
    expect(await numbers("q=folie+bn-us")).toEqual(["BN-US18-60"]);
    expect(await numbers("q=folie+relais")).toEqual([]);
  });

  test("takes % and _ and \\ as plain text", async () => {
    expect(await numbers("q=%25")).toEqual([]);
    expect(await numbers("q=_")).toEqual([]);
    expect(await numbers("q=%5C")).toEqual([]);
  });

  test("does not reveal a draft to a reader", async () => {
    expect(await numbers("q=IO-Link")).toEqual([]);
    expect(await numbers("q=IO-Link", "editor")).toEqual(["BN-IS12-04L"]);
  });
});

describe("filters, sorting and pages", () => {
  test("combine", async () => {
    const cold = "category=sensor&minTemp=-40&protection=IP68";
    expect(await numbers(cold)).toEqual(["BN-IS12-04K", "MT-TF06-P1"]);
    expect(await numbers(`${cold}&q=behälter`)).toEqual(["MT-TF06-P1"]);
  });

  test("two values of one filter widen the list, two filters narrow it", async () => {
    const total = async (address: string) => (await search(address)).total;
    const [sensors, relays] = [await total("category=sensor"), await total("category=relay")];
    expect(await total("category=sensor&category=relay")).toBe(sensors + relays);
    expect(await total("category=sensor&manufacturer=Musterkontakt")).toBe(0);
  });

  test("numbers sort by value, not as text", async () => {
    const { parts: found } = await search("sort=-voltage");
    expect(found.slice(0, 3).map((part) => part.voltage)).toEqual([690, 500, 500]);
  });

  test("the pages together show every part exactly once", async () => {
    const { total, pageCount } = await search("sort=protection");
    const pages = await Promise.all(
      Array.from({ length: pageCount }, (_, index) =>
        numbers(`sort=protection&page=${String(index + 1)}`),
      ),
    );
    expect(pages.flat()).toHaveLength(total);
    expect(new Set(pages.flat()).size).toBe(total);
  });

  test("equal values are in the order of the part numbers", async () => {
    const found = await numbers("sort=protection&protection=IP20");
    expect(found).toEqual([...found].sort());
  });

  test("a page beyond the end shows the last one", async () => {
    const { page, pageCount, parts: found } = await search("page=999");
    expect(page).toBe(pageCount);
    expect(found).not.toBeEmpty();
  });

  test("lists every manufacturer once", async () => {
    const names = await listManufacturers("reader");
    expect(names).toEqual([...new Set(names)].sort());
    expect(names).toContain("Beispielwerk Nord");
  });
});

describe("saving", () => {
  const load = async (number: string) => {
    const [part] = (await search(`q=${number}`, "editor")).parts;
    if (!part) throw new Error("The demo data is missing.");
    return { part, input: partInput.parse(toValues(part)) };
  };

  test("only the first of two changes to the same version is written", async () => {
    const { part, input } = await load("BN-IS08-02");
    expect(await updatePart("editor", part, { ...input, name: "Zuerst" })).toBe("saved");
    expect(await updatePart("editor", part, { ...input, name: "Zu spät" })).toBe("outdated");
    const after = await load("BN-IS08-02");
    expect(after.part).toMatchObject({ name: "Zuerst", version: part.version + 1 });
  });

  test("a number can be used once", async () => {
    const { part, input } = await load("BN-IS18-08");
    expect(await createPart("editor", input)).toBe("duplicate");
    const taken = { ...input, number: "BN-IS30-15" };
    expect(await updatePart("editor", part, taken)).toBe("duplicate");
  });
});

describe("the index for the search", () => {
  // Sixty rows are read faster without an index, so the planner is told to avoid that.
  const plan = (prepare: string) =>
    rolledBack(
      (work) => superuser.transaction(work),
      async (tx) => {
        await tx.execute(sql.raw(prepare));
        await tx.execute(sql`set local enable_seqscan = off`);
        await tx.execute(sql`set local role catalog_app`);
        const { rows } = await tx.execute(
          sql`explain select * from ${parts} where ${contains("is12")}`,
        );
        return JSON.stringify(rows);
      },
    );

  test("is used although row-level security is on", async () => {
    expect(await plan("select 1")).toContain("parts_search_idx");
  });

  test("control: it would not be without the setting in db/roles.sql", async () => {
    const plain = await plan("alter function texticlike(text, text) not leakproof");
    expect(plain).not.toContain("parts_search_idx");
  });
});

test("control: the role decides, the same search differs between reader and editor", async () => {
  const [seen, all] = [await search(""), await search("", "editor")];
  const drafts = await asRole("editor", (tx) => tx.$count(parts, sql`not ${parts.published}`));
  expect(drafts).toBeGreaterThan(0);
  expect(all.total - seen.total).toBe(drafts);
});
