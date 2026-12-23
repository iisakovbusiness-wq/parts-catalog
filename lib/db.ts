import "server-only";

import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "@/db/schema";

/** Better Auth uses this directly. For parts it finds nothing, they need asRole. */
export const db = drizzle({
  connection: { connectionString: process.env.DATABASE_URL },
  schema,
});

// The pool replaces a broken idle connection. Without a listener the error would end the process.
db.$client.on("error", (error) => {
  console.error("Lost an idle database connection:", error.message);
});

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Every query for parts runs through here. The policies in db/schema.ts read the role from the
 * transaction, so a reader gets a reader's view even where a page or an action forgot to check.
 * The setting ends with the transaction, a pooled connection never carries it to the next request.
 */
export function asRole<T>(role: schema.Role, query: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.role', ${role}, true)`);
    return query(tx);
  });
}
