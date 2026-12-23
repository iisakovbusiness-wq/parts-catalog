# Parts catalog

A catalog of technical parts with search, filters and a side-by-side comparison. Readers see
published parts. Editors also see drafts, and they add, change, publish and withdraw parts. The
interface is German, the code is English. All parts and manufacturers are invented.

![An editor's view of the list: filters on the left, the active ones above the table, two drafts among the published parts](docs/screenshot.png)

## Run it

```sh
docker compose up --build
```

Open http://localhost:3000 and sign in as `leser@example.com` with the password `demo-lesen`, or as
`redaktion@example.com` with `demo-redaktion`. To see both side by side, use a private window for
the second one. If the port is taken, set another one with `PORT=3001`.

To work on the app, stop it and run `docker compose up dev`: `next dev` at the same address, which
shows every change in the source right away.

## How it is built

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Drizzle, Better Auth, Zod and
PostgreSQL 18. Bun installs the packages and runs the scripts, the unit tests and the database
tests. Node.js runs the server and Playwright.

- **PostgreSQL decides who sees and changes what**, with forced row-level security. The policies are
  part of the schema (`db/schema.ts`). The app connects as a role that cannot bypass them and that
  may not delete parts or touch the role of a user (`db/migrations/0002_access.sql`). Every query
  for parts runs through `asRole` in `lib/db.ts`, which sets the role for one transaction.
- **Every Server Action that writes a part checks for itself** who is calling and what was sent
  (`app/(catalog)/parts/actions.ts`), because it is a public endpoint with or without its form.
  There is no `proxy.ts`: it would only guess from a cookie, and the checks belong next to the data.
- **The address holds the state of the list** (`lib/search-params.ts`): search, filters, sorting and
  page, read in Server Components and checked with Zod. A value that makes no sense is ignored.
- **The search finds pieces of words**, with a trigram index behind it. PostgreSQL uses it once the
  table is large enough, the 62 demo parts are read faster without it. Under row-level security that
  takes an operator marked as leakproof. `db/roles.sql` marks it and says why it is safe here.
- **Saving needs the version the editor has seen.** If somebody else was faster, nothing is
  overwritten. The form keeps what was typed and shows the stored value where it differs.
- **It works without JavaScript**: searching, comparing, signing in and editing are plain forms.
  JavaScript adds soft navigation and moves the focus to the first field to correct. Pages are
  rendered in one piece, without Suspense or `loading.tsx`, so that a missing part is a real 404.

## Tests

```sh
docker compose run --rm tests   # types, lint, unit tests and tests against a real PostgreSQL
docker compose run --rm e2e     # Playwright against the running app
```

- `tests/database` proves the policies with a control: with row-level security switched off, the
  same query finds the draft. The same goes for the index and its setting.
- `tests/e2e` runs the sign-in, the catalog and the editing twice, with JavaScript and without. It
  catches the request of an editor's action and sends it again with the session of a reader:
  refused, and the row is unchanged. The same request as an editor goes through.
- axe checks the pages with its rules for WCAG 2.2 AA and its own best practices, at 1440 and
  390 px. At six widths from 320 to 1440 px no page may scroll sideways. One test uses only the
  keyboard.

After a change to `db/schema.ts`, `bun run db:generate` writes the next migration. Only this needs
Bun on your own machine, with `bun install` before it.

## Deliberate limits

- The two accounts are for trying it out, their passwords are public. There is no registration, no
  password reset and no limit on sign-in attempts. Real use needs all three, or an identity
  provider.
- The app sets the role itself, so the policies catch a forgotten check, not SQL injected into the
  app. It can also read the tables of Better Auth, which it needs for signing in.
- Only a superuser can mark the search operator as leakproof, and the mark counts for everyone who
  uses the database, not only for the patterns of this app. That opens nothing new: whoever can send
  SQL of their own as the app can also set the role of an editor. A dump does not carry the mark, so
  it has to be set again after a restore or `pg_upgrade`. Without it the search finds the same
  parts, but reads the whole table.
- `next.config.ts` forbids showing the app in a frame. There is no full Content Security Policy
  that also limits which scripts may run.
- Without JavaScript, a missing part answers with 404 but an empty page: Next.js draws what
  `notFound()` leads to in the browser.
- The choice of parts to compare ends when you turn the page of the list.
- Further properties of a part are free text. They can be compared, but not filtered.
- Parts are withdrawn, never deleted, and only the current version is kept.

Made by Ilia Isakov, [Fudaut](https://www.fudaut.com). Built with Claude Code. [MIT license](LICENSE).
