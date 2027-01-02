# Database

D1 is SQLite behind an API. Most surprises come from that API.

## Saving without transactions

- There are no interactive transactions. `db.batch([...])` is the only unit that succeeds or fails as a whole, and no statement in it can use a result of another one in code.
- **An `UPDATE` that matches no row is not an error, so it does not undo the batch.** Every following statement must repeat the condition in SQL. `updateWorkshop` and `deletePerson` show the two ways: ask for the new random `rev`, or repeat the check.
- **Checks that protect something belong into the statement, not into a `SELECT` before it.** Two requests can run at the same time. Read first only to choose a good error message.
- After a conditional write, look at `.returning()`. An empty result means that somebody else was faster or the rule said no.
- Better Auth sends its own statements, which cannot join our batch. After a failure in its hooks, undo its part by hand (see `src/lib/auth.ts`).

## Limits

- 100 bound values per statement, also in `IN (...)` lists and inserts with several rows. Use a subquery, or one insert per row in a batch.
- A broken constraint arrives as text only. `UNIQUE constraint failed` names table and columns, never the index. `isUniqueError` searches the whole chain of causes, because Drizzle wraps the error.

## Migrations

1. Change `src/lib/schema.ts`, run `npx drizzle-kit generate`, read the SQL.
2. Add `STRICT` to new tables by hand. Drizzle cannot write it, and without it SQLite accepts any type in any column.
3. **`DROP TABLE` deletes data in other tables.** SQLite cannot change a rule of an existing table, so Drizzle rebuilds the table. It switches foreign keys off for that, but D1 ignores this, and every row that belongs to the old table disappears with it. Rebuilding `events` would delete all answers. Prefer new columns, or check the rule in Zod only. If a rebuild is unavoidable, save and restore the child rows in the same migration and try it on a filled database; `0002_other_location.sql` and its test show how. D1 runs one migration file as one transaction. Newer SQLite has `ALTER TABLE … DROP CONSTRAINT`, but D1 refuses it (December 2026).
   Read the `INSERT … SELECT` that Drizzle writes for a rebuild: it also selects the new columns from the old table, and SQLite takes an unknown name in double quotes as a text. Every row would then contain the name of the column. Write `NULL` there.
4. `npm run setup` applies migrations locally. The Worker tests and the e2e tests apply them on their own.

`test/unit/migrations.test.ts` refuses steps 2 and 3 when they are forgotten. The migration that is already committed must not be edited, because databases remember it by name.

## Conventions

- The tables of Better Auth belong to Better Auth. It decides their columns and stores moments as numbers. Our own tables store moments as ISO text in UTC, and dates and times of events as Vienna wall time (see [events.md](events.md)).
- People and logins are separate. A person can exist without a login, and deleting a login keeps the person.
- `cf d1 query` has no local mode. For the local database use `findLocalDb` from `scripts/lib/local-db.ts`, as `scripts/make-organizer.ts` does.
