import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadTruth, match, score } from "../evaluation/score.mjs";

const ROOT = join(import.meta.dirname, "..");

test("décor 3D piégé : chaque règle trouve son défaut, aucun leurre n'est signalé", () => {
  const dir = mkdtempSync(join(tmpdir(), "relief-"));
  cpSync(join(ROOT, "corpus-3d/app"), dir, { recursive: true });
  const script = join(ROOT, "green-code/scripts/detect.mjs");
  const out = execFileSync(process.execPath, [script, "--root", dir, "--json"], {
    encoding: "utf8",
  });
  rmSync(dir, { recursive: true, force: true });
  const { findings } = JSON.parse(out);
  const cases = loadTruth(join(ROOT, "corpus-3d"));
  const automatic = cases.filter((c) => c.rule);
  const found = findings.map((f) => `${match(f, cases)?.id} ${f.rule}`);
  assert.deepEqual(found.sort(), automatic.map((c) => `${c.id} ${c.rule}`).sort());
  const { fooled, missed } = score(findings, cases);
  assert.deepEqual(fooled, []);
  // ceux-là demandent de lire le code : le skill les liste dans ce qu'il faut chercher à la main
  assert.deepEqual(missed, ["D11", "D12", "D13"]);
});
