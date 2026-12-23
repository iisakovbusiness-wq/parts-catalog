import { describe, expect, test } from "bun:test";

import { activeFilters, type Filter, listHref, parseFilter, shownPages } from "@/lib/search-params";

const everything: Filter = {
  q: "",
  category: [],
  manufacturer: [],
  protection: [],
  minTemp: undefined,
  sort: { column: "number", descending: false },
  page: 1,
};

/** What Next.js makes of an address: a string for one value, an array for several. */
const parse = (address: string) => {
  const params = new URL(address, "http://localhost").searchParams;
  return parseFilter(
    Object.fromEntries(
      [...params.keys()].map((key) => {
        const values = params.getAll(key);
        return [key, values.length > 1 ? values : values[0]];
      }),
    ),
  );
};

describe("reading the address", () => {
  test("no parameters and empty ones mean the whole list", () => {
    expect(parse("/")).toEqual(everything);
    expect(parse("/?q=&minTemp=&sort=&page=")).toEqual(everything);
  });

  test("takes one or several values", () => {
    expect(parse("/?category=relay").category).toEqual(["relay"]);
    expect(parse("/?category=relay&category=sensor").category).toEqual(["sensor", "relay"]);
  });

  test("ignores what does not exist and keeps the rest", () => {
    const filter = parse("/?category=relay&category=x&protection=IP99&minTemp=-26&sort=-price");
    expect(filter).toEqual({
      ...everything,
      category: ["relay"],
      sort: { column: "number", descending: true },
    });
  });

  test.each(["0", "-1", "1.5", "1e9", "99999999999999999999", "x", "NaN"])(
    "page=%s is page 1",
    (page) => {
      expect(parse(`/?page=${page}`).page).toBe(1);
    },
  );

  test("a search is one line of at most 100 characters without control characters", () => {
    expect(parse("/?q=%00m12%0A%20buchse%00").q).toBe("m12 buchse");
    expect(parse(`/?q=${"a".repeat(5000)}`).q).toHaveLength(100);
  });
});

describe("writing the address", () => {
  test("leaves defaults out", () => {
    expect(listHref(everything)).toBe("/");
  });

  test("survives the way there and back", () => {
    const filter = parse(
      "/?q=100+%25+%26&category=sensor&manufacturer=Beispielwerk+S%C3%BCd&protection=IP67&protection=IP68&minTemp=-25&sort=-current&page=3",
    );
    expect(filter.q).toBe("100 % &");
    expect(parse(listHref(filter, { page: filter.page }))).toEqual(filter);
  });

  test("a change starts at page 1 again, turning the page keeps the filters", () => {
    const filter = parse("/?category=sensor&page=2");
    expect(listHref(filter, { q: "m12" })).toBe("/?q=m12&category=sensor");
    expect(listHref(filter, { page: 3 })).toBe("/?category=sensor&page=3");
  });
});

test("page numbers leave out two pages or more, never a single one", () => {
  expect(shownPages(1, 4)).toEqual([1, 2, 3, 4]);
  expect(shownPages(1, 5)).toEqual([1, 2, 5]);
  expect(shownPages(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(shownPages(5, 9)).toEqual([1, 4, 5, 6, 9]);
});

test("each active filter can be removed on its own", () => {
  const filter = parse("/?q=m12&category=sensor&category=relay&minTemp=-25&page=2");
  expect(activeFilters(filter)).toEqual([
    { label: "Suche: m12", removeHref: "/?category=sensor&category=relay&minTemp=-25" },
    { label: "Sensoren", removeHref: "/?q=m12&category=relay&minTemp=-25" },
    { label: "Relais", removeHref: "/?q=m12&category=sensor&minTemp=-25" },
    { label: "bis −25\u00a0°C", removeHref: "/?q=m12&category=sensor&category=relay" },
  ]);
});
