#!/usr/bin/env node
/**
 * Cherche les structures de code qui gaspillent des ressources.
 *
 *   node detect.mjs [--root <projet>] [--json] [dossiers…]
 *
 * Lance ast-grep (règles de ce skill), Biome et Knip, puis réunit leurs constats dans
 * <projet>/.green/findings.json. Ne modifie aucun fichier du projet.
 * Un constat est une piste à vérifier, pas un verdict.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Versions utilisées si le projet n'a pas déjà l'outil. */
const TOOLS = {
  "ast-grep": "@ast-grep/cli@0.51.3",
  biome: "@biomejs/biome@2.6.9",
  knip: "knip@6.50.0",
};

/**
 * Les règles de Biome qui concernent le gaspillage, et leur famille.
 * Absentes exprès : noAwaitInLoops (signale aussi l'en-tête d'un for…of ; voir rules/await-in-loop.yml)
 * et useTopLevelRegex (aucun gain d'énergie mesuré, et 48 constats sur 59 à l'essai).
 */
const BIOME_RULES = {
  "performance/noAccumulatingSpread": {
    family: "copies",
    sources: "Biome noAccumulatingSpread",
    message: "Tout l'accumulateur est recopié à chaque élément",
    advice: "Modifier l'accumulateur sur place, ou utiliser Object.fromEntries / flatMap.",
  },
  "correctness/noNestedComponentDefinitions": {
    family: "rendus",
    sources: "react.dev (composants imbriqués)",
    message: "Composant défini dans un autre : recréé en entier à chaque affichage",
    advice: "Le sortir au niveau du fichier.",
  },
  "nursery/noEagerArrayMethodsInLoops": {
    family: "copies",
    sources: "WSG 3.14",
    message: "Tableau intermédiaire créé seulement pour être parcouru",
    advice: "Faire le tri ou la transformation dans le corps de la boucle.",
  },
  "nursery/noArraySortForMinMax": {
    family: "calcul-repete",
    sources: "WSG 3.14",
    message: "Tableau trié en entier pour n'en lire que le minimum ou le maximum",
    advice: "Un seul parcours suffit.",
  },
};

/** Le même endroit signalé deux fois : on garde la règle la plus précise. */
const MORE_PRECISE = new Set(["http-in-loop", "query-in-loop"]);

/** L'outil du projet, sinon celui installé avec le skill, sinon npx (réseau requis la 1re fois). */
function command(tool, root) {
  for (let dir of [root, SKILL]) {
    for (;;) {
      const bin = join(dir, "node_modules", ".bin", tool);
      if (existsSync(bin)) return [bin];
      if (dirname(dir) === dir) break;
      dir = dirname(dir);
    }
  }
  return ["npx", "--yes", "--package", TOOLS[tool], tool];
}

/** Lance un outil et lit son JSON. Un code de sortie non nul veut souvent dire « constats trouvés ». */
function run(tool, args, root) {
  const [bin, ...prefix] = command(tool, root);
  return new Promise((done, fail) => {
    const options = { cwd: root, maxBuffer: 256 * 1024 * 1024, timeout: 180_000 };
    execFile(bin, [...prefix, ...args], options, (error, stdout, stderr) => {
      try {
        done(JSON.parse(stdout));
      } catch {
        fail(new Error((stderr || error?.message || "sortie illisible").trim().slice(0, 600)));
      }
    });
  });
}

async function astGrep(root, paths) {
  const config = join(SKILL, "sgconfig.yml");
  const found = await run(
    "ast-grep",
    ["scan", "-c", config, "--json=compact", "--include-metadata", ...paths],
    root,
  );
  return found.map((f) => ({
    tool: "ast-grep",
    rule: f.ruleId,
    family: f.metadata.family,
    sources: f.metadata.sources,
    file: relative(root, resolve(root, f.file)),
    line: f.range.start.line + 1,
    message: f.message,
    advice: f.note ?? "",
    code: f.lines.trim().split("\n")[0].slice(0, 160),
  }));
}

async function biome(root, paths) {
  const only = Object.keys(BIOME_RULES).map((r) => `--only=${r}`);
  const config = `--config-path=${join(SKILL, "config", "green.biome.json")}`;
  const args = ["lint", config, ...only, "--reporter=json", "--max-diagnostics=none", ...paths];
  const { diagnostics } = await run("biome", args, root);
  const lines = new Map();
  const code = (file, line) => {
    if (!lines.has(file)) lines.set(file, readFileSync(resolve(root, file), "utf8").split("\n"));
    return lines.get(file)[line - 1]?.trim().slice(0, 160) ?? "";
  };
  return diagnostics
    .filter((d) => BIOME_RULES[d.category.replace("lint/", "")])
    .map((d) => {
      const rule = d.category.replace("lint/", "");
      const { path, start } = d.location;
      return {
        tool: "biome",
        rule: rule.split("/")[1],
        ...BIOME_RULES[rule],
        file: relative(root, resolve(root, path)),
        line: start.line,
        code: code(path, start.line),
      };
    });
}

/**
 * Seulement ce qui pèse : fichiers et dépendances que rien n'utilise (pas les simples exports).
 * Knip lit tout le projet ; on ne garde que les fichiers des dossiers demandés (donc pas ce skill).
 */
async function knip(root, paths) {
  if (!existsSync(join(root, "package.json"))) throw new Error("pas de package.json à la racine");
  const { issues } = await run("knip", ["--reporter", "json", "--no-exit-code"], root);
  const base = { tool: "knip", family: "poids", sources: "RWEB_0015, RGESN 6.5, WSG 3.12" };
  const asked = (file) =>
    paths.some((p) => !relative(resolve(root, p), resolve(root, file)).startsWith("..")) &&
    !file.startsWith(".");
  return issues.flatMap((i) => [
    ...i.files
      .filter(() => asked(i.file))
      .map(() => ({
        ...base,
        rule: "unused-file",
        file: i.file,
        line: 1,
        message: "Fichier que rien n'importe",
        advice: "Vérifier qu'il n'est pas chargé autrement, puis le supprimer.",
        code: "",
      })),
    ...i.dependencies.map((d) => ({
      ...base,
      rule: "unused-dependency",
      file: i.file,
      line: d.line ?? 1,
      message: `Dépendance inutilisée : ${d.name}`,
      advice: "La retirer de package.json.",
      code: d.name,
    })),
  ]);
}

function dedupe(findings) {
  const precise = new Set(
    findings.filter((f) => MORE_PRECISE.has(f.rule)).map((f) => `${f.file}:${f.line}`),
  );
  return findings.filter((f) => f.rule !== "await-in-loop" || !precise.has(`${f.file}:${f.line}`));
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    root: { type: "string", default: "." },
    json: { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
});
if (values.help) {
  console.log(`Cherche le code qui gaspille des ressources. Ne modifie aucun fichier du projet.

  node detect.mjs [--root <projet>] [--json] [dossiers…]

  --root   le projet à analyser (par défaut : le dossier courant)
  --json   affiche les constats en JSON
  dossiers ceux à analyser (par défaut : src, server, app et lib s'ils existent)

Les constats sont aussi écrits dans <projet>/.green/findings.json.`);
  process.exit(0);
}
const root = resolve(values.root);
const paths = positionals.length
  ? positionals
  : ["src", "server", "app", "lib"].filter((p) => existsSync(join(root, p)));
if (!paths.length) paths.push(".");

const missing = paths.filter((p) => !existsSync(resolve(root, p)));
if (missing.length) {
  console.error(`Introuvable dans ${root} : ${missing.join(", ")}`);
  process.exit(2);
}

const names = ["ast-grep", "biome", "knip"];
const results = await Promise.allSettled([
  astGrep(root, paths),
  biome(root, paths),
  knip(root, paths),
]);
const tools = Object.fromEntries(
  results.map((r, i) => [
    names[i],
    r.status === "fulfilled" ? "ok" : `échec : ${r.reason.message}`,
  ]),
);
const findings = dedupe(results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])))
  .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
  .map((f, i) => ({ id: i + 1, ...f }));

const report = { root, paths, tools, findings };
const out = join(root, ".green");
mkdirSync(out, { recursive: true });
// le dossier s'ignore lui-même : rien à ajouter au .gitignore du projet
writeFileSync(join(out, ".gitignore"), "*\n");
writeFileSync(join(out, "findings.json"), `${JSON.stringify(report, null, 2)}\n`);

if (values.json) {
  console.log(JSON.stringify(report));
} else {
  for (const f of findings) {
    console.log(`#${f.id} ${f.file}:${f.line}  [${f.family}/${f.rule}]\n   ${f.message}`);
    if (f.code) console.log(`   > ${f.code}`);
  }
  console.log(`\n${findings.length} constat(s) à vérifier, dans ${join(out, "findings.json")}`);
}
for (const [tool, state] of Object.entries(tools)) {
  if (state !== "ok") console.error(`⚠ ${tool} n'a pas tourné, ses règles manquent (${state})`);
}
// aucun outil n'a marché : « 0 constat » serait un mensonge
if (Object.values(tools).every((s) => s !== "ok")) process.exit(1);
