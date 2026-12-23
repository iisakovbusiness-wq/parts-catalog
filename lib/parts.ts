import "server-only";

import { and, asc, desc, DrizzleQueryError, eq, ilike, inArray, lte, type SQL } from "drizzle-orm";
import { DatabaseError } from "pg";

import { type Part, parts, type Role } from "@/db/schema";

import { asRole } from "./db";
import type { PartInput } from "./part-input";
import type { Filter } from "./search-params";

const pageSize = 20;

export async function searchParts(role: Role, filter: Filter) {
  const where = and(
    ...(filter.q === "" ? [] : filter.q.split(" ").map(contains)),
    filter.category.length > 0 ? inArray(parts.category, filter.category) : undefined,
    filter.manufacturer.length > 0 ? inArray(parts.manufacturer, filter.manufacturer) : undefined,
    filter.protection.length > 0 ? inArray(parts.protection, filter.protection) : undefined,
    filter.minTemp === undefined ? undefined : lte(parts.minTemp, filter.minTemp),
  );
  const direction = filter.sort.descending ? desc : asc;

  return asRole(role, async (tx) => {
    const total = await tx.$count(parts, where);
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(filter.page, pageCount);
    const found = await tx
      .select()
      .from(parts)
      .where(where)
      // The number is unique, it keeps equal values in a fixed order from page to page.
      .orderBy(direction(parts[filter.sort.column]), asc(parts.number))
      .limit(pageSize)
      .offset((page - 1) * pageSize);
    return { parts: found, total, page, pageCount };
  });
}

/** True if the word appears anywhere in the number, name or description. % and _ are plain text. */
export function contains(word: string): SQL {
  return ilike(parts.searchText, `%${word.replace(/[\\%_]/g, "\\$&")}%`);
}

export function listManufacturers(role: Role): Promise<string[]> {
  return asRole(role, async (tx) => {
    const rows = await tx
      .selectDistinct({ name: parts.manufacturer })
      .from(parts)
      .orderBy(parts.manufacturer);
    return rows.map((row) => row.name);
  });
}

/** The parts with these ids, in the order of the ids. What the role may not see is left out. */
export async function findParts(role: Role, ids: number[]): Promise<Part[]> {
  const found = await asRole(role, (tx) => tx.select().from(parts).where(inArray(parts.id, ids)));
  return found.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

export async function findPart(role: Role, id: number): Promise<Part | undefined> {
  const [part] = await findParts(role, [id]);
  return part;
}

/** A number that is taken is an answer for the editor, not a failure of the app. */
async function orDuplicate<T>(write: Promise<T>): Promise<T | "duplicate"> {
  try {
    return await write;
  } catch (error) {
    const cause = error instanceof DrizzleQueryError ? error.cause : undefined;
    const duplicate = cause instanceof DatabaseError && cause.constraint === "parts_number_unique";
    if (duplicate) return "duplicate";
    throw error;
  }
}

/** Returns the id of the new part, which starts as a draft. */
export async function createPart(role: Role, input: PartInput): Promise<number | "duplicate"> {
  const write = asRole(role, (tx) => tx.insert(parts).values(input).returning({ id: parts.id }));
  const created = await orDuplicate(write);
  if (created === "duplicate") return created;
  const [part] = created;
  if (!part) throw new Error("The database returned no id for the new part.");
  return part.id;
}

/**
 * Changes a part if it still has the version the editor started from. If it does not, somebody
 * else has saved in the meantime, and nothing is written.
 */
export async function updatePart(
  role: Role,
  { id, version }: Pick<Part, "id" | "version">,
  changes: PartInput | Pick<Part, "published">,
): Promise<"saved" | "outdated" | "duplicate"> {
  const write = asRole(role, (tx) =>
    tx
      .update(parts)
      .set({ ...changes, version: version + 1 })
      .where(and(eq(parts.id, id), eq(parts.version, version))),
  );
  const result = await orDuplicate(write);
  if (result === "duplicate") return result;
  return result.rowCount === 1 ? "saved" : "outdated";
}
