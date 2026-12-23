import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

/** For the health check of the container: the app answers and reaches its database. */
export async function GET() {
  await db.execute(sql`select 1`);
  return new Response("ok");
}
