import { type SQL, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgPolicy,
  pgRole,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export * from "./auth-schema";

/** The app connects as this role. db/roles.sql creates it, without BYPASSRLS. */
const appRole = pgRole("catalog_app").existing();

/** asRole() in lib/db.ts sets it for each transaction. Unset, it matches no policy. */
const currentRole = sql`current_setting('app.role', true)`;

export const category = pgEnum("category", ["sensor", "connector", "power_supply", "relay"]);
export const protection = pgEnum("protection", ["IP20", "IP40", "IP54", "IP65", "IP67", "IP68"]);

/** A value only some parts have, such as the number of poles of a connector. */
export interface Spec {
  label: string;
  value: string;
}

export const parts = pgTable(
  "parts",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    number: text().notNull().unique(),
    name: text().notNull(),
    description: text().notNull(),
    category: category().notNull(),
    manufacturer: text().notNull(),
    voltage: numeric({ precision: 7, scale: 2, mode: "number" }).notNull(),
    current: numeric({ precision: 7, scale: 2, mode: "number" }).notNull(),
    minTemp: integer("min_temp").notNull(),
    maxTemp: integer("max_temp").notNull(),
    protection: protection().notNull(),
    specs: jsonb().$type<Spec[]>().notNull().default([]),
    published: boolean().notNull().default(false),
    version: integer().notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    /** What a search looks at, see contains() in lib/parts.ts. */
    searchText: text("search_text")
      .notNull()
      .generatedAlwaysAs(
        (): SQL => sql`${parts.number} || ' ' || ${parts.name} || ' ' || ${parts.description}`,
      ),
  },
  (part) => [
    pgPolicy("readers_see_published_parts", {
      for: "select",
      to: appRole,
      using: sql`${currentRole} = 'reader' and ${part.published}`,
    }),
    pgPolicy("editors_see_and_write_every_part", {
      for: "all",
      to: appRole,
      using: sql`${currentRole} = 'editor'`,
      withCheck: sql`${currentRole} = 'editor'`,
    }),
    index("parts_search_idx").using("gin", part.searchText.op("gin_trgm_ops")),
    check("parts_temperature_range", sql`${part.minTemp} <= ${part.maxTemp}`),
  ],
);

export type Part = typeof parts.$inferSelect;
