import { describe, expect, test } from "bun:test";
import { eq, sql } from "drizzle-orm";

import { parts, type Role, user } from "@/db/schema";
import { readDemoParts } from "@/db/seed";
import { asRole, db, type Transaction } from "@/lib/db";

import { owner, rolledBack, superuser } from "./connections";

const publishedNumber = "BN-IS08-02";
const draftNumber = "PN-HS24-400";
const find = (number: string) => (tx: Transaction) =>
  tx.select({ number: parts.number }).from(parts).where(eq(parts.number, number));

/** The code PostgreSQL answers with, drizzle wraps the error. */
const refusal = (query: Promise<unknown>) =>
  query.then(
    () => "allowed",
    (error: unknown) => (error as { cause: { code: string } }).cause.code,
  );
const noPrivilege = "42501";

/** Runs like a request of this role, then takes everything back. */
const tryAs = <T>(role: Role, work: (tx: Transaction) => Promise<T>) =>
  rolledBack((attempt) => asRole(role, attempt), work);

describe("reading", () => {
  test("a reader sees published parts and no drafts", async () => {
    expect(await asRole("reader", find(publishedNumber))).toEqual([{ number: publishedNumber }]);
    expect(await asRole("reader", find(draftNumber))).toEqual([]);
  });

  test("an editor sees drafts as well", async () => {
    expect(await asRole("editor", find(draftNumber))).toEqual([{ number: draftNumber }]);
  });

  test("without a role nothing is visible, not even to the owner of the table", async () => {
    expect(await db.select().from(parts)).toEqual([]);
    expect(await owner.select().from(parts)).toEqual([]);
  });

  test("the role does not outlive its transaction", async () => {
    const connection = sql`select pg_backend_pid() as pid, current_setting('app.role', true) as role`;
    const { rows: during } = await asRole("editor", (tx) => tx.execute(connection));
    const { rows: after } = await db.execute(connection);
    expect(during[0]?.role).toBe("editor");
    // The pool handed out the same connection again, now without a role.
    expect(after[0]).toEqual({ pid: during[0]?.pid, role: "" });
  });

  test("control: with row-level security switched off the same query finds the draft", async () => {
    const readDraft = (state: "enable" | "disable") =>
      rolledBack(
        (work) => superuser.transaction(work),
        async (tx) => {
          await tx.execute(sql.raw(`alter table parts ${state} row level security`));
          await tx.execute(sql`set local role catalog_app`);
          await tx.execute(sql`select set_config('app.role', 'reader', true)`);
          return find(draftNumber)(tx);
        },
      );
    expect(await readDraft("enable")).toEqual([]);
    expect(await readDraft("disable")).toEqual([{ number: draftNumber }]);
  });
});

describe("writing", () => {
  const change = (tx: Transaction) =>
    tx
      .update(parts)
      .set({ name: "Geändert" })
      .where(eq(parts.number, publishedNumber))
      .returning({ name: parts.name });

  test("a reader changes nothing, an editor does", async () => {
    expect(await asRole("reader", change)).toEqual([]);
    expect(await tryAs("editor", change)).toEqual([{ name: "Geändert" }]);
  });

  test("a reader cannot add a part, an editor can", async () => {
    const newParts = (await readDemoParts())
      .slice(0, 1)
      .map((part) => ({ ...part, number: "NEU" }));
    const add = (tx: Transaction) => tx.insert(parts).values(newParts);
    expect(await refusal(asRole("reader", add))).toBe(noPrivilege);
    expect((await tryAs("editor", add)).rowCount).toBe(1);
  });

  test("nobody deletes a part", async () => {
    expect(await refusal(asRole("editor", (tx) => tx.delete(parts)))).toBe(noPrivilege);
  });

  test("the app can neither add a user nor change a role", async () => {
    const promote = db.update(user).set({ role: "editor" }).where(eq(user.role, "reader"));
    expect(await refusal(promote)).toBe(noPrivilege);
    const register = db.insert(user).values({ id: "1", name: "Neu", email: "neu@example.com" });
    expect(await refusal(register)).toBe(noPrivilege);
  });
});
