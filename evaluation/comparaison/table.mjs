// Tableau des essais complets : énergie « après » par demande (mJ), même mesure pour tous.
//   node evaluation/comparaison/table.mjs correction comparaison/sans-1 …
import { readFileSync } from "node:fs";
import { join } from "node:path";

const names = process.argv.slice(2);
const runs = names.map((n) =>
  JSON.parse(
    readFileSync(join(import.meta.dirname, "..", "results", n, "mesure-commune.json"), "utf8"),
  ),
);
const f = (x) => (x === undefined ? "–" : x.toPrecision(3));
for (const metric of ["energy", "cpu", "requests", "browser", "server"]) {
  const rows = runs[0].results.filter((r) => r.metrics[metric]);
  if (!rows.length) continue;
  console.log(`\n${metric} | avant | ${names.join(" | ")}`);
  for (const { name } of rows) {
    const ms = runs.map((r) => r.results.find((x) => x.name === name).metrics[metric]);
    const cells = ms.map((m) => `${f(m.after)} (${m.verdict})`);
    console.log(`${name} | ${f(ms[0].before)} | ${cells.join(" | ")}`);
  }
}
runs.forEach((r, i) => {
  console.log(`\n${names[i]} : ${r.warnings.join(" ; ") || "aucun avertissement"}`);
});
