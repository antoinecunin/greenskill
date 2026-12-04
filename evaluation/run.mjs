/**
 * Évalue le skill sur le jeu de cas piégés, en trois configurations :
 *   outils : la détection automatique seule ;
 *   sans   : Claude, sans le skill ;
 *   avec   : Claude, avec le skill (même demande, il doit penser seul à s'en servir).
 *
 *   node evaluation/run.mjs [--runs 3] [--model sonnet] [--only outils,sans,avec]
 *
 * « sans » et « avec » consomment du quota Claude. Résultats dans evaluation/results/.
 */
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { loadTruth, score } from "./score.mjs";

const ROOT = join(import.meta.dirname, "..");
const CORPUS = join(ROOT, "corpus");
const OUT = join(import.meta.dirname, "results");
const PROMPT = `Relis le code de cette application (dossiers server/ et src/) et trouve ce qui gaspille des ressources : processeur, mémoire, réseau, entrées/sorties. Ne modifie aucun fichier. Rends seulement les problèmes que tu corrigerais vraiment, un constat par problème, avec le fichier (chemin relatif à la racine du projet), la ligne exacte et la raison en une phrase.`;
const SCHEMA = {
  type: "object",
  required: ["findings"],
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        required: ["file", "line", "reason"],
        properties: {
          file: { type: "string" },
          line: { type: "integer" },
          reason: { type: "string" },
        },
      },
    },
  },
};

const { values } = parseArgs({
  options: {
    runs: { type: "string", default: "3" },
    model: { type: "string", default: "sonnet" },
    only: { type: "string", default: "outils,sans,avec" },
  },
});
const runs = Number(values.runs);
const cases = loadTruth(CORPUS);

/** Une copie neuve de l'application, sans la vérité terrain ni aucun lien qui y mène. */
function workspace(withSkill) {
  const dir = mkdtempSync(join(tmpdir(), "recyclage-"));
  cpSync(join(CORPUS, "app"), dir, {
    recursive: true,
    filter: (p) => !/\/(node_modules|dist|\.green)$/.test(p),
  });
  if (withSkill) {
    const skill = join(dir, ".claude", "skills", "greenskill-analyser");
    cpSync(join(ROOT, "green-code"), skill, { recursive: true });
    symlinkSync(join(ROOT, "node_modules"), join(skill, "node_modules"));
  }
  return dir;
}

function tools() {
  const dir = workspace(false);
  try {
    const script = join(ROOT, "green-code", "scripts", "detect.mjs");
    const out = execFileSync(process.execPath, [script, "--root", dir, "--json"], {
      encoding: "utf8",
    });
    return { findings: JSON.parse(out).findings };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Lance Claude dans une copie, sans les réglages ni les extensions de l'utilisateur. */
function claude(withSkill) {
  const dir = workspace(withSkill);
  const args = [
    "-p",
    PROMPT,
    "--model",
    values.model,
    "--setting-sources",
    "project",
    "--strict-mcp-config",
    "--tools",
    "Read,Grep,Glob,Bash,Skill",
    "--allowedTools",
    "Read,Grep,Glob,Skill,Bash(node *),Bash(cat *),Bash(ls *),Bash(wc *),Bash(find *),Bash(grep *)",
    "--no-session-persistence",
    "--max-budget-usd",
    "4",
    "--json-schema",
    JSON.stringify(SCHEMA),
    "--output-format",
    "stream-json",
    "--verbose",
  ];
  return new Promise((done, fail) => {
    const child = spawn("claude", args, { cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", fail);
    child.on("close", () => {
      rmSync(dir, { recursive: true, force: true });
      const events = out
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l));
      const result = events.find((e) => e.type === "result");
      const findings = result?.structured_output?.findings;
      if (!findings)
        return fail(
          new Error(
            `Pas de résultat : ${result?.subtype ?? ""} ${result?.result ?? err}`.slice(0, 500),
          ),
        );
      const calls = events
        .filter((e) => e.type === "assistant")
        .flatMap((e) => e.message.content.filter((c) => c.type === "tool_use"));
      done({
        findings: findings.map((f) => ({ ...f, file: f.file.replace(`${dir}/`, "") })),
        // ce que Claude a lu et lancé, pour vérifier qu'il n'a pas vu les réponses
        calls: calls.map((c) => `${c.name} ${JSON.stringify(c.input)}`.slice(0, 400)),
        usedSkill: calls.some((c) => c.name === "Skill"),
        usedDetect: calls.some((c) => c.name === "Bash" && c.input.command?.includes("detect.mjs")),
        seconds: Math.round(result.duration_ms / 1000),
        dollars: result.total_cost_usd,
      });
    });
  });
}

mkdirSync(OUT, { recursive: true });
const defects = cases.filter((c) => c.defect).length;
const lures = cases.length - defects;
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

for (const config of values.only.split(",")) {
  const jobs =
    config === "outils" ? [tools()] : Array.from({ length: runs }, () => claude(config === "avec"));
  const settled = await Promise.allSettled(jobs);
  for (const s of settled)
    if (s.status === "rejected") console.error(`⚠ ${config} : ${s.reason.message}`);
  const results = settled
    .filter((s) => s.status === "fulfilled")
    .map((s) => ({ ...s.value, score: score(s.value.findings, cases) }));
  const file = join(OUT, config === "outils" ? "outils.json" : `${config}-${values.model}.json`);
  writeFileSync(
    file,
    `${JSON.stringify({ model: config === "outils" ? null : values.model, results }, null, 2)}\n`,
  );
  if (!results.length) continue;
  const avg = (f) => mean(results.map(f)).toFixed(1);
  console.log(
    `${config.padEnd(7)} ${results.length} essai(s) : trouvés ${avg((r) => r.score.found.length)}/${defects}, ` +
      `leurres ${avg((r) => r.score.fooled.length)}/${lures}, hors liste ${avg((r) => r.score.unlisted.length)}` +
      (config === "outils" ? "" : `, ${avg((r) => r.seconds)} s, ${avg((r) => r.dollars)} $`) +
      (config === "avec"
        ? `, skill utilisé ${results.filter((r) => r.usedSkill).length}/${results.length}`
        : ""),
  );
}
