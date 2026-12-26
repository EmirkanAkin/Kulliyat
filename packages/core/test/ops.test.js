import assert from "node:assert/strict";
import { test } from "node:test";
import { applyOp } from "../src/ops.js";

const boss = { id: "sekiro__owl", name: "Owl", game: "sekiro", gameTitle: null };
const run = (ops, list = []) => ops.reduce(applyOp, list);

test("işlemler sırayla uygulanır", () => {
  const [owl] = run([
    { type: "add", boss, at: 1 }, { type: "death", boss, at: 2 }, { type: "death", boss, at: 3 },
    { type: "undo", boss, at: 3 }, { type: "slay", boss, at: 4 },
  ]);
  assert.deepEqual([owl.deaths, owl.slain, owl.slainAt, owl.added], [1, true, 4, true]);
  assert.deepEqual(owl.history, [{ kind: "died", at: 2 }, { kind: "slain", at: 4 }]);
  const [back] = run([{ type: "restore", boss, at: 5 }], [owl]);
  assert.deepEqual([back.slain, back.slainAt], [false, null]);
  assert.deepEqual(run([{ type: "remove", boss, at: 6 }], [owl]), []);
});

test("aynı işlem ikinci kez uygulanınca liste değişmez", () => {
  for (const op of [{ type: "add", boss, at: 1 }, { type: "death", boss, at: 2 }, { type: "slay", boss, at: 3 }]) {
    const once = run([op]);
    assert.equal(applyOp(once, op), once, op.type);
  }
  const list = run([{ type: "death", boss, at: 2 }, { type: "death", boss, at: 3 }]);
  const undone = applyOp(list, { type: "undo", boss, at: 3 });
  assert.equal(undone[0].deaths, 1);
  assert.equal(applyOp(undone, { type: "undo", boss, at: 3 }), undone);
  assert.deepEqual(applyOp([], { type: "undo", boss, at: 3 }), []);
});

test("zamanı yazılmamış eski ölüm de geri alınır, sayı sıfırın altına inmez", () => {
  const old = [{ ...boss, deaths: 2, slain: false, slainAt: null, seconds: 0, added: true, history: [{ kind: "died", label: "eski" }] }];
  const [first] = applyOp(old, { type: "undo", boss, at: null });
  assert.deepEqual([first.deaths, first.history], [1, []]);
  const [second] = applyOp([first], { type: "undo", boss, at: null });
  assert.equal(second.deaths, 0);
  assert.equal(applyOp([second], { type: "undo", boss, at: null })[0].deaths, 0);
});
