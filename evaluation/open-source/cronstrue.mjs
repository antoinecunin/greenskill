/**
 * Gain d'énergie sur cRonstrue, un projet open source (MIT), avant et après le passage du skill.
 *   node evaluation/open-source/cronstrue.mjs <dossier avant> <dossier après> [--essai]
 * Chaque version est compilée, puis tourne dans son propre processus, en alternance.
 * Le témoin compare la version d'avant à elle-même : un gain plus petit que le sien ne prouve rien.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compare, idlePower, startMeter } from "../../green-code/scripts/energy.mjs";

const CORES = "0-3";
/** Des expressions courantes, dont celles du README du projet. Choisies avant de voir le correctif. */
const EXPRESSIONS = [
  "* * * * *",
  "*/5 * * * *",
  "0 * * * *",
  "0 9 * * 1-5",
  "30 11 * * 1-5",
  "0 23 ? * MON-FRI",
  "23 12 * * SUN",
  "23 14 * * SUN#2",
  "0 0 1 * *",
  "0 0 1 JAN *",
  "0 2 * * 0",
  "15,45 8-18 * * *",
  "0 0 10 * * ?",
  "*/30 9-17 * * MON,WED,FRI",
  "0 0 1,15 * *",
  "@daily",
];

if (process.argv[2] === "--run") {
  const cronstrue = createRequire(import.meta.url)(join(process.argv[3], "cronstrue.js"));
  const seconds = Number(process.argv[4]);
  let sink = 0;
  const round = () => {
    for (const e of EXPRESSIONS) sink += cronstrue.toString(e).length;
  };
  for (let i = 0; i < 3000; i++) round(); // échauffement
  const stop = startMeter();
  const t0 = performance.now();
  let ops = 0;
  do {
    for (let i = 0; i < 100; i++) round();
    ops += 100 * EXPRESSIONS.length;
  } while (performance.now() - t0 < seconds * 1000);
  console.log(JSON.stringify({ ...stop(), ops, sink }));
} else {
  const trial = process.argv.includes("--essai");
  const [before, after] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!before || !after) throw new Error("Donner le dossier d'avant et celui d'après");
  const temp = mkdtempSync(join(tmpdir(), "cronstrue-"));
  const build = (dir, name) => {
    const out = join(temp, name);
    const tsc = join(resolve(dir), "node_modules", "typescript", "bin", "tsc");
    execFileSync(process.execPath, [tsc, "-p", join(resolve(dir), "src"), "--outDir", out]);
    return out;
  };
  try {
    const dirs = { before: build(before, "avant"), after: build(after, "apres") };
    const load = (dir) => createRequire(import.meta.url)(join(dir, "cronstrue.js")).toString;
    const texts = Object.values(dirs).map((d) => EXPRESSIONS.map((e) => load(d)(e)).join("\n"));
    if (texts[0] !== texts[1])
      throw new Error("Les deux versions ne donnent pas les mêmes phrases");

    const idle = await idlePower();
    if (idle === null)
      throw new Error("Compteurs d'énergie illisibles (voir energie/installer.sh)");
    const rounds = trial ? 3 : 30;
    const self = fileURLToPath(import.meta.url);
    const run = (dir) => {
      const args = ["-c", CORES, process.execPath, self, "--run", dir, trial ? "0.5" : "3"];
      const r = JSON.parse(execFileSync("taskset", args, { encoding: "utf8" }));
      return (r.uj - idle * r.ms) / r.ops;
    };
    const net = { before: [], after: [], control: [] };
    const order = { before: dirs.before, after: dirs.after, control: dirs.before };
    run(dirs.before); // le processeur se réveille
    for (let i = 0; i < rounds; i++) {
      // chacune passe à son tour en premier, au milieu et en dernier
      const names = Object.keys(order);
      for (let j = 0; j < 3; j++) {
        const name = names[(i + j) % 3];
        net[name].push(run(order[name]));
      }
    }
    const pct = (x) => `${(x * 100).toFixed(1)} %`;
    const row = (title, c) =>
      `| ${title} | ${c.before.toFixed(2)} | ${c.after.toFixed(2)} | ${pct(c.gain)} | ${pct(c.low)} à ${pct(c.high)} | ${c.verdict} |`;
    const result = compare(net.before, net.after);
    const control = compare(net.before, net.control);
    const text = [
      `${cpus()[0].model}, Node ${process.version}, repos de ${(idle / 1000).toFixed(1)} W soustrait, ${rounds} tours alternés.`,
      "",
      "| Traduire une expression cron | Avant (µJ) | Après (µJ) | Gain | Intervalle | Verdict |",
      "| --- | --- | --- | --- | --- | --- |",
      row("Avec les corrections", result),
      row("Témoin : deux fois la version d'avant", control),
      "",
    ].join("\n");
    console.log(text);
    if (!trial) {
      const out = join(import.meta.dirname, "resultat");
      writeFileSync(`${out}.md`, text);
      writeFileSync(`${out}.json`, `${JSON.stringify({ idle, result, control, net }, null, 2)}\n`);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
