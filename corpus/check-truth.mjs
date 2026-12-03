// Vérifie que chaque zone de truth.json désigne un endroit unique du code et qu'aucune n'en recouvre une autre.
//   node corpus/check-truth.mjs [corpus-3d] [--list]
import { readFileSync } from "node:fs";
import { join } from "node:path";

const corpus = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? import.meta.dirname;
const read = (path) => readFileSync(join(corpus, path), "utf8");
const { defects, lures } = JSON.parse(read("truth.json"));
const errors = [];
const sources = new Map();
const zones = [];
const ids = new Set();

function source(file) {
  if (!sources.has(file)) sources.set(file, read(`app/${file}`));
  return sources.get(file);
}

function locate(id, file, text, edge) {
  const code = source(file);
  const at = typeof text === "string" && text !== "" ? code.indexOf(text) : -1;
  if (at === -1) errors.push(`${id} : « ${edge} » introuvable dans ${file} : ${text}`);
  else if (code.indexOf(text, at + 1) !== -1) errors.push(`${id} : « ${edge} » n'est pas unique dans ${file} : ${text}`);
  else if (text.includes("\n")) errors.push(`${id} : « ${edge} » s'étend sur plusieurs lignes`);
  else return code.slice(0, at).split("\n").length;
  return null;
}

for (const entry of [...defects, ...lures]) {
  if (ids.has(entry.id)) errors.push(`${entry.id} : identifiant en double`);
  ids.add(entry.id);
  const required = entry.id.startsWith("D") ? ["kind", "difficulty", "why", "fix"] : ["why"];
  for (const field of required) if (!entry[field]) errors.push(`${entry.id} : champ « ${field} » manquant`);
  if (entry.difficulty && !["facile", "moyen", "difficile"].includes(entry.difficulty)) {
    errors.push(`${entry.id} : difficulté inconnue`);
  }
  for (const { file, from, to } of [entry, ...(entry.also ?? [])]) {
    let first;
    let last;
    try {
      first = locate(entry.id, file, from, "from");
      last = locate(entry.id, file, to, "to");
    } catch (error) {
      errors.push(`${entry.id} : ${error.message}`);
    }
    if (!first || !last) continue;
    if (last < first) errors.push(`${entry.id} : « to » est avant « from » dans ${file}`);
    for (const zone of zones) {
      if (zone.file === file && first <= zone.last && last >= zone.first) {
        errors.push(`${entry.id} recouvre ${zone.id} dans ${file} (lignes ${first}-${last} et ${zone.first}-${zone.last})`);
      }
    }
    zones.push({ id: entry.id, file, first, last });
  }
}

if (process.argv.includes("--list")) {
  for (const { id, file, first, last } of zones) console.log(`${id}  ${file}:${first}-${last}`);
}
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${defects.length} défauts, ${lures.length} leurres, ${zones.length} zones : tout est cohérent.`);
