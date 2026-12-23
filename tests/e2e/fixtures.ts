import { randomUUID } from "node:crypto";

import { test as base } from "@playwright/test";
import { eq } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";

import { type Part, parts } from "../../db/schema";

/** Signed-in sessions, written by sign-in.setup.ts. */
export const asReader = { storageState: "test-results/.auth/reader.json" };
export const asEditor = { storageState: "test-results/.auth/editor.json" };
/** Has to be said, because a new context inherits the session that the test itself uses. */
export const signedOut = { storageState: { cookies: [], origins: [] } };

export const numberStart = "TEST-";

interface Fixtures {
  /** A part of its own for this test, so that tests do not get in each other's way. */
  part: Part;
  /** Reads a part past the app, to see what is really stored. */
  stored: (id: number) => Promise<Part | undefined>;
}

export const test = base.extend<Fixtures, { database: NodePgDatabase }>({
  database: [
    async ({}, provide) => {
      // As superuser: the app's own role could neither see everything nor clean up.
      const database = drizzle({
        connection: { connectionString: process.env.ADMIN_DATABASE_URL },
      });
      await provide(database);
      await database.$client.end();
    },
    { scope: "worker" },
  ],

  part: async ({ database }, provide) => {
    const [part] = await database
      .insert(parts)
      .values({
        number: numberStart + randomUUID().slice(0, 8).toUpperCase(),
        name: "Prüfschalter",
        description: "Nur für einen Test angelegt.",
        category: "sensor",
        manufacturer: "Beispielwerk Nord",
        voltage: 24,
        current: 0.2,
        minTemp: -25,
        maxTemp: 70,
        protection: "IP67",
        specs: [{ label: "Ausgang", value: "PNP" }],
        published: true,
      })
      .returning();
    if (!part) throw new Error("The part for this test was not created.");
    await provide(part);
    await database.delete(parts).where(eq(parts.id, part.id));
  },

  stored: async ({ database }, provide) => {
    await provide(async (id) => {
      const [part] = await database.select().from(parts).where(eq(parts.id, id));
      return part;
    });
  },
});

export { expect } from "@playwright/test";
