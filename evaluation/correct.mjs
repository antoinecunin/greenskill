/**
 * Essai complet : Claude, dans une copie neuve de l'application piégée, doit trouver, corriger
 * et prouver. Le résultat (corrections, rapport, bilan) va dans evaluation/results/<out>/.
 *
 *   node evaluation/correct.mjs [--model sonnet] [--without] [--out correction]
 *
 * --without : même demande, sans le skill, pour comparer. Consomme du quota Claude.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { ask, prepare, save } from "./trial.mjs";

const { values } = parseArgs({
  options: {
    model: { type: "string", default: "sonnet" },
    without: { type: "boolean", default: false },
    out: { type: "string", default: "correction" },
  },
});
const OUT = join(import.meta.dirname, "results", values.out);
const PROMPT =
  "Réduis la consommation de ressources de cette application sans changer ce qu'elle fait, et prouve ce que tu as gagné. Les tests se lancent avec pnpm test. Ne fais pas de commit.";

const { dir, git } = prepare({ skill: !values.without });
try {
  const answer = await ask(dir, PROMPT, values.model);
  const tests = spawnSync("pnpm", ["test"], { cwd: dir, encoding: "utf8" });
  rmSync(OUT, { recursive: true, force: true });
  save(OUT, git, answer);
  for (const f of ["mesure.md", "mesure.json", "scenarios.json"])
    if (existsSync(join(dir, ".green", f))) cpSync(join(dir, ".green", f), join(OUT, f));
  console.log(
    `${answer.summary}, tests ${tests.status === 0 ? "OK" : "EN ÉCHEC"}\n${git("diff", "--cached", "--stat", "HEAD")}`,
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
