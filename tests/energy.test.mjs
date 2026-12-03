import assert from "node:assert/strict";
import { test } from "node:test";
import { compare } from "../green-code/scripts/energy.mjs";

const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test("annonce un vrai gain et une vraie perte", () => {
  const a = times(10, (i) => 100 + i);
  const b = times(10, (i) => 50 + (i % 3));
  assert.equal(compare(a, b).verdict, "gain");
  assert.equal(compare(b, a).verdict, "perte");
});

test("ne conclut pas avec trop peu de tours, ni sur des tours partagés", () => {
  assert.equal(compare([10, 10, 10, 10], [5, 5, 5, 5]).verdict, "trop peu de tours");
  const b = times(10, (i) => (i < 3 ? 120 : 80));
  assert.equal(
    compare(
      times(10, () => 100),
      b,
    ).verdict,
    "non significatif",
  );
});

test("deux versions identiques : au plus 5 % de fausses conclusions", () => {
  let seed = 1;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const noise = () => 100 * (1 + random() ** 4 * 2); // bruit très dissymétrique, comme une machine occupée
  let wrong = 0;
  for (let i = 0; i < 2000; i++) {
    const { verdict } = compare(times(10, noise), times(10, noise));
    if (verdict === "gain" || verdict === "perte") wrong++;
  }
  assert.ok(wrong / 2000 <= 0.05, `${wrong / 20} % de fausses conclusions`);
});

test("une consommation nulle ne donne pas un gain infini", () => {
  assert.equal(
    compare(
      times(8, () => 0),
      times(8, () => 1),
    ).verdict,
    "trop faible pour être mesuré",
  );
  assert.equal(
    compare(
      times(8, () => 0),
      times(8, () => 0),
    ).verdict,
    "identique",
  );
});
