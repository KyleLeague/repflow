import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  initial,
  clock,
  show,
  toLb,
  count,
  volume,
  moves,
} from "../app/model.ts";
import { read, write } from "../app/storage.ts";
import { handleJournal } from "../adapters/route.ts";
test("initial plan and units", () => {
  assert.deepEqual(
    initial.plans.map((p) => [p.day, p.key, p.items.length]),
    [
      [5, "pull", 4],
      [6, "leg", 3],
      [7, "push", 5],
    ],
  );
  assert.equal(show(toLb("12.5", "kg"), "kg"), "12.5");
  assert.equal(show(null, "lb"), "");
  assert.equal(clock(3661), "01:01:01");
});
test("only checked weighted sets contribute to volume", () => {
  const log = {
    items: [
      {
        ...moves[0],
        rows: [
          { w: 25, r: 8, done: true },
          { w: 10, r: 8, done: false },
        ],
      },
      { ...moves[10], rows: [{ w: null, r: 30, done: true }] },
    ],
  };
  assert.equal(volume(log), 200);
  assert.equal(count(log), 2);
});
test("browser storage round trip, stale writes and validation", () => {
  const db = new Map(),
    store = {
      getItem: (k) => db.get(k) ?? null,
      setItem: (k, v) => db.set(k, v),
    };
  assert.equal(read(store).revision, 0);
  assert.ok(write(store, 0, initial));
  assert.deepEqual(read(store).data, initial);
  assert.equal(write(store, 0, initial), false);
  assert.throws(() => write(store, 1, { ...initial, unit: "bad" }));
  assert.equal(read(store).revision, 1);
});
test("optional database handler separates owners and rejects stale revisions", async () => {
  const sql = new DatabaseSync(":memory:");
  sql.exec(
    readFileSync(new URL("../adapters/schema.sql", import.meta.url), "utf8"),
  );
  const db = {
    prepare: (q) => ({
      bind: (...a) => ({ first: async () => sql.prepare(q).get(...a) }),
    }),
  };
  const run = (user, revision) =>
    handleJournal(
      new Request(
        "https://example.org/api/journal",
        revision === undefined
          ? {}
          : {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ data: initial, revision }),
            },
      ),
      db,
      user,
    );
  assert.equal((await run(null)).status, 401);
  assert.equal((await run("a", 0)).status, 200);
  assert.equal((await run("a", 0)).status, 409);
  assert.equal((await run("a", 1)).status, 200);
  assert.deepEqual((await (await run("a")).json()).data, initial);
  assert.equal((await (await run("b")).json()).data, null);
  sql.close();
});
