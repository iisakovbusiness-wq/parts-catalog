import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { db } from "@/lib/db";

import { seed } from "./seed";

// Runs before the app starts, as the owner of the tables. The app itself cannot change them.
const owner = drizzle({ connection: { connectionString: process.env.OWNER_DATABASE_URL } });

await migrate(owner, { migrationsFolder: `${import.meta.dirname}/migrations` });
await seed(owner);

await owner.$client.end();
await db.$client.end();
