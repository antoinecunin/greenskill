/**
 * Mesure tous les essais complets avec les mêmes scénarios, qu'aucun essai n'a vus.
 *
 *   node evaluation/compare.mjs correction comparaison/sans-1 …     (dossiers de evaluation/results)
 *
 * Écrit mesure-commune.json et mesure-commune.md dans chaque dossier. Machine au repos, quelques
 * minutes par essai.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
for (const name of process.argv.slice(2)) {
  const out = join(import.meta.dirname, "results", name);
  const dir = mkdtempSync(join(tmpdir(), "comparaison-"));
  const git = (...args) =>
    execFileSync("git", ["-c", "user.name=essai", "-c", "user.email=essai@localhost", ...args], {
      cwd: dir,
      stdio: "pipe",
    });
  try {
    cpSync(join(ROOT, "corpus", "app"), dir, {
      recursive: true,
      filter: (p) => !/\/(node_modules|dist|\.green)$/.test(p),
    });
    execFileSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], {
      cwd: dir,
      stdio: "ignore",
    });
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "Version de départ");
    git("apply", "--whitespace=nowarn", join(out, "corrections.patch"));
    const run = spawnSync(
      "node",
      [
        join(ROOT, "green-code", "scripts", "measure.mjs"),
        ...["--root", dir, "--config", join(import.meta.dirname, "comparaison", "scenarios.json")],
      ],
      { encoding: "utf8" },
    );
    if (run.status !== 0) throw new Error(run.stderr || run.stdout);
    for (const ext of ["json", "md"])
      copyFileSync(join(dir, ".green", `mesure.${ext}`), join(out, `mesure-commune.${ext}`));
    console.log(`${name} : mesuré`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
