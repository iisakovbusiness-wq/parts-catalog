import { z } from "zod";

import type { Part } from "@/db/schema";

import { dataSheet } from "./format";
import { partId } from "./part-input";

const maxCompared = 4;

const comparisonSchema = z.object({
  id: z
    .union([z.array(z.string()), z.string().transform((value) => [value])])
    .catch([])
    .transform((values) => values.flatMap((value) => partId.safeParse(value).data ?? [])),
  show: z.literal("differences").optional().catch(undefined),
});

/** Reads the choice of parts from the address. Duplicates and unusable ids are dropped. */
export function parseComparison(searchParams: Record<string, string | string[] | undefined>) {
  const { id, show } = comparisonSchema.parse(searchParams);
  const ids = [...new Set(id)];
  return {
    ids: ids.slice(0, maxCompared),
    tooMany: ids.length > maxCompared,
    onlyDifferences: show === "differences",
  };
}

export function comparisonHref(ids: number[], onlyDifferences: boolean): string {
  const params = new URLSearchParams(ids.map((id) => ["id", String(id)]));
  if (onlyDifferences) params.set("show", "differences");
  return `/compare?${params.toString()}`;
}

export interface ComparedRow {
  label: string;
  /** One value per part, undefined where a part does not have this one. */
  values: (string | undefined)[];
  differs: boolean;
}

/** Puts the data sheets side by side. A value that is missing somewhere counts as a difference. */
export function compareParts(parts: Part[]): ComparedRow[] {
  const sheets = parts.map((part) => new Map(dataSheet(part).map((row) => [row.label, row.value])));
  const labels = new Set(sheets.flatMap((sheet) => [...sheet.keys()]));
  return [...labels].map((label) => {
    const values = sheets.map((sheet) => sheet.get(label));
    return { label, values, differs: new Set(values).size > 1 };
  });
}
