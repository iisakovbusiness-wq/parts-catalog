import { z } from "zod";

import { category, protection } from "@/db/schema";

import { categoryLabels, degrees } from "./format";

export const coldestOptions = [0, -10, -25, -40, -55] as const;
export const sortColumns = [
  "number",
  "name",
  "manufacturer",
  "voltage",
  "current",
  "minTemp",
  "protection",
] as const;
export type SortColumn = (typeof sortColumns)[number];

/** A parameter can be missing, appear once or appear several times. */
const all = z
  .union([z.array(z.string()), z.string().transform((value) => [value])])
  .catch([])
  .transform((values) => values.map(clean).filter((value) => value !== ""));
const first = all.transform((values) => values[0] ?? "");

/** Keeps the values that are on the list. Whatever else an edited address contains is ignored. */
const anyOf = <T extends string>(options: readonly T[]) =>
  all.transform((values) => options.filter((option) => values.includes(option)));

const filterSchema = z.object({
  q: first.transform((value) => value.replace(/\s+/g, " ")),
  category: anyOf(category.enumValues),
  manufacturer: all.transform((values) => [...new Set(values)].slice(0, 20)),
  protection: anyOf(protection.enumValues),
  minTemp: first.transform((value) => coldestOptions.find((option) => String(option) === value)),
  sort: first.transform((value) => ({
    column: sortColumns.find((column) => column === value.replace(/^-/, "")) ?? "number",
    descending: value.startsWith("-"),
  })),
  page: first.transform((value) => (/^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1)),
});

export type Filter = z.output<typeof filterSchema>;

/** Reads the state of the list from the address. There is no input that makes this fail. */
export function parseFilter(searchParams: Record<string, string | string[] | undefined>): Filter {
  return filterSchema.parse(searchParams);
}

/** The address of a list. Defaults are left out, so every link to a view is the same. */
export function listHref(filter: Filter, change: Partial<Filter> = {}): string {
  // Any change other than the page number leads to a different list and starts it at the top.
  const next = { ...filter, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.q !== "") params.set("q", next.q);
  for (const name of ["category", "manufacturer", "protection"] as const) {
    for (const value of next[name]) params.append(name, value);
  }
  if (next.minTemp !== undefined) params.set("minTemp", String(next.minTemp));
  const sort = sortParam(next.sort);
  if (sort !== "number") params.set("sort", sort);
  if (next.page > 1) params.set("page", String(next.page));
  return params.size > 0 ? `/?${params.toString()}` : "/";
}

export function sortParam({ column, descending }: Filter["sort"]): string {
  return descending ? `-${column}` : column;
}

/**
 * The first page, the last one and those around the current one. Where only a single page would be
 * missing in between, that page is shown as well.
 */
export function shownPages(page: number, pageCount: number): number[] {
  const pages = [...new Set([1, page - 1, page, page + 1, pageCount])].filter(
    (number) => number >= 1 && number <= pageCount,
  );
  return pages.flatMap((number, index) =>
    number - (pages[index - 1] ?? 0) === 2 ? [number - 1, number] : [number],
  );
}

/** Every active filter with the address that removes only this one. */
export function activeFilters(filter: Filter): { label: string; removeHref: string }[] {
  const without = <T>(values: T[], removed: T) => values.filter((value) => value !== removed);
  return [
    ...(filter.q === ""
      ? []
      : [{ label: `Suche: ${filter.q}`, removeHref: listHref(filter, { q: "" }) }]),
    ...filter.category.map((value) => ({
      label: categoryLabels[value],
      removeHref: listHref(filter, { category: without(filter.category, value) }),
    })),
    ...filter.manufacturer.map((value) => ({
      label: value,
      removeHref: listHref(filter, { manufacturer: without(filter.manufacturer, value) }),
    })),
    ...(filter.minTemp === undefined
      ? []
      : [
          {
            label: `bis ${degrees(filter.minTemp)}`,
            removeHref: listHref(filter, { minTemp: undefined }),
          },
        ]),
    ...filter.protection.map((value) => ({
      label: value,
      removeHref: listHref(filter, { protection: without(filter.protection, value) }),
    })),
  ];
}

/** Control characters out, among them NUL, which PostgreSQL refuses in a text. */
function clean(value: string): string {
  return value
    .replace(/\p{Cc}+/gu, " ")
    .trim()
    .slice(0, 100);
}
