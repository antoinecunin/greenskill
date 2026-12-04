/**
 * Temps de calcul sur cRonstrue, avant et après les corrections.
 *   node evaluation/open-source/temps.mjs <dossier avant> <dossier après>
 * Ajoutée après la mesure d'énergie, dont le témoin avait échoué. Règle fixée avant de lancer :
 * un gain compte si son intervalle est entièrement au-dessus de celui du témoin.
 * Un seul lancement, publié quel que soit le résultat.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { compare } from "../../green-code/scripts/energy.mjs";

const ROUNDS = 30;
const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error("Donner le dossier d'avant et celui d'après");
const temp = mkdtempSync(join(tmpdir(), "cronstrue-"));
try {
  const build = (dir, name) => {
    const out = join(temp, name);
    const tsc = join(resolve(dir), "node_modules", "typescript", "bin", "tsc");
    execFileSync(process.execPath, [tsc, "-p", join(resolve(dir), "src"), "--outDir", out]);
    return out;
  };
  const old = build(before, "avant");
  const dirs = { before: old, after: build(after, "apres"), control: old };
  const run = (dir) => {
    const args = ["-c", "2", process.execPath, join(import.meta.dirname, "cronstrue.mjs")];
    const r = JSON.parse(
      execFileSync("taskset", [...args, "--run", dir, "1"], { encoding: "utf8" }),
    );
    return (r.ms * 1000) / r.ops;
  };
  const times = { before: [], after: [], control: [] };
  run(old);
  const names = Object.keys(dirs);
  for (let i = 0; i < ROUNDS; i++)
    for (let j = 0; j < 3; j++) {
      const name = names[(i + j) % 3];
      times[name].push(run(dirs[name]));
    }
  const result = compare(times.before, times.after);
  const control = compare(times.before, times.control);
  const pct = (x) => `${(x * 100).toFixed(1)} %`;
  const row = (title, c) =>
    `| ${title} | ${c.before.toFixed(2)} | ${c.after.toFixed(2)} | ${pct(c.gain)} | ${pct(c.low)} à ${pct(c.high)} |`;
  const text = [
    `${cpus()[0].model}, Node ${process.version}, un seul cœur, ${ROUNDS} tours alternés.`,
    "",
    "| Traduire une expression cron | Avant (µs) | Après (µs) | Gain | Intervalle |",
    "| --- | --- | --- | --- | --- |",
    row("Avec les corrections", result),
    row("Témoin : deux fois la version d'avant", control),
    "",
    result.low > control.high
      ? "Le gain dépasse le témoin."
      : "Le gain ne dépasse pas le témoin : rien n'est prouvé.",
    "",
  ].join("\n");
  console.log(text);
  writeFileSync(join(import.meta.dirname, "temps.md"), text);
  writeFileSync(
    join(import.meta.dirname, "temps.json"),
    `${JSON.stringify({ result, control, times }, null, 2)}\n`,
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
