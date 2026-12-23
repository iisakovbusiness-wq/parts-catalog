import { drizzle } from "drizzle-orm/node-postgres";

// Loaded before the tests. Builds the test database the way a real one is built: roles from
// db/roles.sql, then db/migrate.ts, which also adds the demo data.
const name = new URL(process.env.DATABASE_URL ?? "").pathname.slice(1);
if (!name.endsWith("_test")) throw new Error(`Refusing to drop the database "${name}".`);

const server = drizzle({ connection: { connectionString: process.env.ADMIN_DATABASE_URL } });
await server.execute(`drop database if exists ${name} with (force)`);
await server.execute(`create database ${name} owner catalog_owner`);
await server.$client.end();

const migration = Bun.spawnSync(["bun", "run", "db:migrate"], {
  stdio: ["ignore", "ignore", "inherit"],
});
if (!migration.success) throw new Error("The migration failed.");
