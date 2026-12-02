import assert from "node:assert/strict";
import { test } from "node:test";
import { score } from "../evaluation/score.mjs";

const at = (id, defect, file, start, end) => ({ id, defect, zones: [{ file, start, end }] });
const cases = [
  at("D1", true, "a.ts", 10, 12),
  at("D2", true, "a.ts", 30, 30),
  at("L1", false, "a.ts", 14, 15),
];

test("compte chaque défaut une fois, et les leurres à part", () => {
  const s = score(
    [
      { file: "a.ts", line: 10 },
      { file: "./a.ts", line: 12 },
      { file: "a.ts", line: 14 },
      { file: "a.ts", line: 50 },
      { file: "b.ts", line: 30 },
    ],
    cases,
  );
  assert.deepEqual(s.found, ["D1"]);
  assert.deepEqual(s.missed, ["D2"]);
  assert.deepEqual(s.fooled, ["L1"]);
  assert.equal(s.unlisted.length, 2);
});

test("entre deux zones proches, la plus proche gagne", () => {
  assert.deepEqual(score([{ file: "a.ts", line: 16 }], cases).fooled, ["L1"]);
  assert.deepEqual(score([{ file: "a.ts", line: 9 }], cases).found, ["D1"]);
});
