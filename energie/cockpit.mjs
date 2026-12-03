/**
 * Cas réel : quatre corrections du décor 3D de Cockpit, mesurées une par une puis ensemble.
 *
 *   node energie/cockpit.mjs [--repo ../../Cockpit] [--rounds 10] [--essai]
 *
 * Travaille dans une copie temporaire du dépôt ; résultats dans evaluation/results/cockpit/.
 * Environ 50 minutes avec 10 tours. Machine au repos et branchée, rien d'autre ouvert.
 * --essai vérifie seulement que tout démarre (une étape, un tour) et n'écrit aucun résultat.
 */
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const ROOT = join(import.meta.dirname, "..");
const OUT = join(ROOT, "evaluation", "results", "cockpit");
const MEASURE = join(ROOT, "green-code", "scripts", "measure.mjs");

/** [nom du résultat, version d'avant, version d'après] */
const STEPS = [
  // deux fois la même version : l'écart trouvé ici est le bruit de la mesure
  ["0-temoin", "be8ab18", "be8ab18"],
  ["1-un-seul-passage", "be8ab18", "78ae609"],
  ["2-image-de-travail-legere", "78ae609", "3495d0f"],
  ["3-terrain-moins-fin-au-loin", "3495d0f", "6ad2be4"],
  ["4-trente-images-par-seconde", "6ad2be4", "64ccb7d"],
  ["5-les-quatre-ensemble", "be8ab18", "64ccb7d"],
];

const { values } = parseArgs({
  options: {
    repo: { type: "string", default: join(ROOT, "..", "..", "Cockpit") },
    rounds: { type: "string", default: "10" },
    essai: { type: "boolean", default: false },
  },
});
const repo = resolve(values.repo);
if (!values.essai && loadavg()[0] > 1) {
  console.error(
    `La machine travaille déjà (charge ${loadavg()[0].toFixed(1)}) : la mesure serait faussée. Tout fermer et attendre une minute.`,
  );
  process.exit(1);
}

const scenarios = {
  build: "node_modules/.bin/vite build && node_modules/.bin/tsdown",
  start: "node dist/server/index.js",
  ready: "/api/health",
  pages: [
    {
      name: "Décor du matin",
      path: "/",
      scene: ".scene[data-ready]",
      seconds: values.essai ? 2 : 10,
    },
  ],
};

const temp = mkdtempSync(join(tmpdir(), "green-cockpit-"));
process.on("exit", () => rmSync(temp, { recursive: true, force: true }));
// interrompu : la mesure en cours ferme d'abord ses serveurs et son navigateur
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(130));
const git = (...args) => execFileSync("git", ["-C", temp, ...args], { stdio: "pipe" });

execFileSync("git", ["clone", "-q", "--no-hardlinks", repo, temp]);
symlinkSync(join(repo, "node_modules"), join(temp, "node_modules"));
mkdirSync(join(temp, ".green"));
writeFileSync(join(temp, ".green", "scenarios.json"), JSON.stringify(scenarios));

for (const [name, before, after] of values.essai ? STEPS.slice(1, 2) : STEPS) {
  console.error(`\n${name} (${before} → ${after})`);
  git("checkout", "-q", after);
  const rounds = values.essai ? "1" : values.rounds;
  const args = [MEASURE, "--root", temp, "--base", before, "--rounds", rounds];
  const run = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (run.status !== 0) process.exit(1);
  if (values.essai) continue;
  for (const ext of ["md", "json"]) {
    const result = join(temp, ".green", `mesure.${ext}`);
    if (!existsSync(result)) continue;
    mkdirSync(OUT, { recursive: true });
    cpSync(result, join(OUT, `${name}.${ext}`));
  }
}
console.error(values.essai ? "\nTout démarre. Aucun résultat enregistré." : `\nRésultats : ${OUT}`);
