import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "@/db/schema";
import type { Transaction } from "@/lib/db";

const connect = (url: URL) => drizzle({ connection: { connectionString: url.href }, schema });

const superuserUrl = new URL(process.env.ADMIN_DATABASE_URL ?? "");
superuserUrl.pathname = new URL(process.env.DATABASE_URL ?? "").pathname;

/** Not bound by row-level security. The tests use it to switch a safeguard off and compare. */
export const superuser = connect(superuserUrl);
export const owner = connect(new URL(process.env.OWNER_DATABASE_URL ?? ""));

/** Runs the work in a transaction, returns its result and takes every change back. */
export async function rolledBack<T>(
  begin: (work: (tx: Transaction) => Promise<void>) => Promise<void>,
  work: (tx: Transaction) => Promise<T>,
): Promise<T> {
  const results: T[] = [];
  const undo = new Error("rolled back on purpose");
  await begin(async (tx) => {
    results.push(await work(tx));
    throw undo;
  }).catch((error: unknown) => {
    if (error !== undo) throw error;
  });
  return results[0] as T;
}
