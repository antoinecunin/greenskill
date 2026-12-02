import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

const DETECT = join(import.meta.dirname, "../green-code/scripts/detect.mjs");
let root;

before(() => {
  root = mkdtempSync(join(tmpdir(), "green-"));
  mkdirSync(join(root, "src"));
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ name: "essai", type: "module", main: "src/index.ts" }),
  );
  writeFileSync(
    join(root, "src/index.ts"),
    `export async function load(ids: string[]) {
  const out = [];
  for (const id of ids) {
    out.push(await fetch("/api/" + id));
  }
  for (const id of ids) {
    await save(id);
  }
  return ids.reduce((a, id) => ({ ...a, [id]: 1 }), {});
}
async function save(id: string) {
  return /^x/.test(id);
}
`,
  );
  mkdirSync(join(root, ".claude/skills/x"), { recursive: true });
  writeFileSync(join(root, ".claude/skills/x/outil.mjs"), "export const y = 1;\n");
  writeFileSync(join(root, "src/oublie.ts"), "export const x = 1;\n");
});
after(() => rmSync(root, { recursive: true, force: true }));

test("réunit les trois outils, sans doublon ni bruit", () => {
  const before = readFileSync(join(root, "src/index.ts"), "utf8");
  const out = execFileSync(process.execPath, [DETECT, "--root", root, "--json"], {
    encoding: "utf8",
  });
  const { tools, findings } = JSON.parse(out);
  assert.deepEqual(tools, { "ast-grep": "ok", biome: "ok", knip: "ok" });
  assert.deepEqual(
    findings.map((f) => `${f.file}:${f.line} ${f.rule}`),
    [
      "src/index.ts:4 http-in-loop", // et pas aussi await-in-loop
      "src/index.ts:7 await-in-loop",
      "src/index.ts:9 noAccumulatingSpread",
      "src/oublie.ts:1 unused-file",
    ],
  );
  assert.ok(findings.every((f) => f.family && f.sources && f.message));
  assert.equal(readFileSync(join(root, "src/index.ts"), "utf8"), before);
});

test("un dossier introuvable est une erreur, pas « 0 constat »", () => {
  const r = spawnSync(process.execPath, [DETECT, "--root", root, "absent"], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Introuvable/);
});

test("un outil en échec est signalé", () => {
  const bare = mkdtempSync(join(tmpdir(), "green-"));
  writeFileSync(join(bare, "a.js"), "export const a = 1;\n");
  const r = spawnSync(process.execPath, [DETECT, "--root", bare], { encoding: "utf8" });
  rmSync(bare, { recursive: true, force: true });
  assert.equal(r.status, 0);
  assert.match(r.stderr, /knip n'a pas tourné/);
});
