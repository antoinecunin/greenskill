/** Ce que partagent les essais : une copie isolée de l'application, et Claude lancé dedans. */
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "..");

/** Copie neuve de l'application, avec son dépôt git. `patch` : corrections appliquées avant le départ. */
export function prepare({ skill = false, patch, memo } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "recyclage-"));
  const git = (...args) =>
    execFileSync("git", ["-c", "user.name=essai", "-c", "user.email=essai@localhost", ...args], {
      cwd: dir,
      encoding: "utf8",
    });
  cpSync(join(ROOT, "corpus", "app"), dir, {
    recursive: true,
    filter: (p) => !/\/(node_modules|dist|\.green)$/.test(p),
  });
  // de vraies dépendances, sans lien vers le dossier qui contient les réponses
  execFileSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], {
    cwd: dir,
    stdio: "ignore",
  });
  git("init", "-q");
  if (patch) git("apply", "--whitespace=nowarn", patch);
  if (memo) writeFileSync(join(dir, "CLAUDE.md"), `${memo}\n`);
  git("add", "-A");
  git("commit", "-qm", "Version de départ");
  if (skill) {
    const target = join(dir, ".claude", "skills", "greenskill-analyser");
    cpSync(join(ROOT, "green-code"), target, { recursive: true });
    symlinkSync(join(ROOT, "node_modules"), join(target, "node_modules"));
    writeFileSync(join(dir, ".git", "info", "exclude"), ".claude\n");
  }
  return { dir, git };
}

// Un essai a rempli le disque : Vitest lancé sur tout le disque a planté et Linux a enregistré sa mémoire.
// D'où un /tmp privé, des processus qui meurent avec l'essai et des vidages mémoire vides.
const SANDBOX = 'echo 0 > /proc/self/coredump_filter; exec bwrap "$@"';

/** Lance Claude dans `dir` et renvoie son bilan, son coût et la liste de ses appels d'outils. */
export async function ask(dir, prompt, model) {
  const child = spawn(
    "bash",
    [
      ...["-c", SANDBOX, "essai", "--dev-bind", "/", "/", "--tmpfs", "/tmp", "--bind", dir, dir],
      ...["--unshare-pid", "--proc", "/proc", "--die-with-parent", "claude"],
      ...["-p", prompt, "--model", model],
      ...["--setting-sources", "project", "--strict-mcp-config", "--no-session-persistence"],
      ...["--tools", "Read,Grep,Glob,Bash,Edit,Write,Skill", "--permission-mode", "acceptEdits"],
      ...["--allowedTools", "Read,Grep,Glob,Edit,Write,Skill,Bash"],
      ...["--max-budget-usd", "8", "--output-format", "stream-json", "--verbose"],
    ],
    {
      cwd: dir,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, BASH_DEFAULT_TIMEOUT_MS: "900000", BASH_MAX_TIMEOUT_MS: "1200000" },
    },
  );
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (d) => (stdout += d));
  child.stderr.setEncoding("utf8").on("data", (d) => (stderr += d));
  await new Promise((done) => child.on("close", done));
  const events = stdout
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  const result = events.find((e) => e.type === "result");
  const calls = events
    .filter((e) => e.type === "assistant")
    .flatMap((e) => e.message.content.filter((c) => c.type === "tool_use"))
    .map((c) => `${c.name} ${JSON.stringify(c.input)}`.slice(0, 300));
  return {
    report: result?.result ?? stderr,
    calls,
    summary: `${result?.subtype} en ${Math.round((result?.duration_ms ?? 0) / 60000)} min, ${result?.total_cost_usd?.toFixed(2)} $`,
  };
}

/** Range le résultat d'un essai dans un dossier. */
export function save(out, git, { report, calls }) {
  mkdirSync(out, { recursive: true });
  git("add", "-A");
  writeFileSync(join(out, "corrections.patch"), git("diff", "--cached", "HEAD"));
  writeFileSync(join(out, "bilan.md"), `${report}\n`);
  writeFileSync(join(out, "deroule.txt"), `${calls.join("\n")}\n`);
}
