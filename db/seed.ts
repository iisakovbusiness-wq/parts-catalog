import { hashPassword } from "better-auth/crypto";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { asRole } from "@/lib/db";
import { demoAccounts } from "@/lib/demo-accounts";
import { partInput } from "@/lib/part-input";

import { account, parts, user } from "./schema";

/** Fills an empty database with the parts from demo-parts.tsv and the demo accounts. */
export async function seed(owner: NodePgDatabase): Promise<void> {
  if ((await owner.$count(user)) > 0) return;

  // Not even the owner may write parts, so they come in the way an editor would add them.
  const demoParts = await readDemoParts();
  await asRole("editor", (tx) => tx.insert(parts).values(demoParts).onConflictDoNothing());

  // The accounts come last and together: once they exist, the database counts as filled.
  await owner.transaction(async (tx) => {
    for (const { password, ...profile } of demoAccounts) {
      const id = crypto.randomUUID();
      await tx.insert(user).values({ id, ...profile, emailVerified: true });
      await tx.insert(account).values({
        id: crypto.randomUUID(),
        accountId: id,
        userId: id,
        providerId: "credential",
        password: await hashPassword(password),
      });
    }
  });
}

export async function readDemoParts() {
  const file = await Bun.file(new URL("demo-parts.tsv", import.meta.url)).text();
  const [header = "", ...rows] = file.trim().split("\n");
  const columns = header.split("\t");
  return rows.map((row) => {
    const cells = row.split("\t");
    const values = Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ""]));
    const specs = values.specs?.replaceAll(" / ", "\n");
    return { ...partInput.parse({ ...values, specs }), published: values.published === "yes" };
  });
}
