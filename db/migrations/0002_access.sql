-- What the app may do. The policies are part of db/schema.ts, but drizzle-kit writes neither FORCE
-- nor GRANT. FORCE binds the owner of the table to the policies as well.
ALTER TABLE "parts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- No DELETE: a part is withdrawn, never removed.
GRANT SELECT, INSERT, UPDATE ON "parts" TO "catalog_app";--> statement-breakpoint

-- Better Auth looks users up and keeps sessions. It can neither add a user nor change a role.
GRANT SELECT ON "user", "account" TO "catalog_app";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "session" TO "catalog_app";
