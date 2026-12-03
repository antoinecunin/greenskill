/**
 * Les conseils classiques font-ils vraiment gagner de l'énergie en JavaScript ?
 * Chaque variante tourne dans son propre processus, en alternance (A, B, B, A…).
 *   node energie/idees-recues.mjs [nombre de paires] [cas…]
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { compare, idlePower, startMeter } from "../green-code/scripts/energy.mjs";

const names = Array.from({ length: 1000 }, (_, i) => `élément ${i}`);
const ua = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36";
const record = { id: 1, name: "a", tags: ["x", "y", "z"], place: { lat: 1.5, lng: 2.5 }, ok: true };
/** Dans une constante : écrit sur place, le correcteur de Biome en fait une expression littérale. */
const PATTERN = "Chrome/([\\d.]+)";
const TOP = /Chrome\/([\d.]+)/;

/** Comme le Vector3 de three.js. */
class Vector {
  constructor(x = 0, y = 0, z = 0) {
    this.set(x, y, z);
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
}
const from = new Vector();
const to = new Vector();
const toward = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

/** [titre, variante « à corriger », variante « corrigée », opérations]. Chaque fonction renvoie un nombre, pour que V8 ne supprime pas le travail. */
const CASES = {
  concat: [
    "Texte en boucle : += → tableau + join (1000 morceaux, texte lu ensuite)",
    () => {
      let s = "";
      for (const n of names) s += n;
      return s.charCodeAt(s.length >> 1);
    },
    () => {
      const p = [];
      for (const n of names) p.push(n);
      const s = p.join("");
      return s.charCodeAt(s.length >> 1);
    },
    60_000,
  ],
  regex: [
    "Expression régulière : dans la fonction → en haut du fichier",
    () => ua.match(/Chrome\/([\d.]+)/)[1].length,
    () => ua.match(TOP)[1].length,
    15_000_000,
  ],
  regexp: [
    "new RegExp(texte) à chaque passage → créée une fois",
    () => ua.match(new RegExp(PATTERN))[1].length,
    () => ua.match(TOP)[1].length,
    8_000_000,
  ],
  exception: [
    "Cas attendu : throw/catch → simple valeur de retour",
    (i) => {
      try {
        if (i % 2) throw new Error("absent");
        return 1;
      } catch {
        return 0;
      }
    },
    (i) => (i % 2 ? 0 : 1),
    1_000_000,
  ],
  clone: [
    "Copie d'un petit objet : JSON.parse(JSON.stringify()) → structuredClone",
    () => JSON.parse(JSON.stringify(record)).tags.length,
    () => structuredClone(record).tags.length,
    1_000_000,
  ],
  spread: [
    "reduce avec {...acc} → objet modifié sur place (1000 clés)",
    // biome-ignore lint/performance/noAccumulatingSpread: c'est le défaut qu'on mesure
    () => Object.keys(names.reduce((a, n) => ({ ...a, [n]: 1 }), {})).length,
    () =>
      Object.keys(
        names.reduce((a, n) => {
          a[n] = 1;
          return a;
        }, {}),
      ).length,
    30,
  ],
  vecteur: [
    "Vecteur neuf à chaque image → un seul, réutilisé",
    (i) => toward(new Vector(i, 1, 2), new Vector(3, i, 1)),
    (i) => toward(from.set(i, 1, 2), to.set(3, i, 1)),
    30_000_000,
  ],
};

/** Toujours les mêmes cœurs : ce processeur en mélange des rapides et des économes. */
const CORES = "0-3";

if (process.argv[2] === "--run") {
  const [, , , name, variant] = process.argv;
  const [, a, b, n] = CASES[name];
  const f = variant === "a" ? a : b;
  let sink = 0;
  for (let i = 0; i < n / 10; i++) sink += f(i); // échauffement
  const stop = startMeter();
  const t0 = performance.now();
  let ops = 0;
  // au moins 1 s de travail : la variante rapide fait simplement plus d'opérations
  do {
    for (let i = 0; i < n / 10; i++) sink += f(i);
    ops += n / 10;
  } while (performance.now() - t0 < 1000);
  console.log(JSON.stringify({ ...stop(), ops, sink }));
} else {
  const pairs = Number(process.argv[2] ?? 10);
  const idle = await idlePower();
  if (idle === null) throw new Error("Compteurs d'énergie illisibles (voir energie/installer.sh)");
  console.log(`Repos : ${(idle / 1000).toFixed(1)} W (soustrait)\n`);
  const pct = (x) => `${(x * 100).toFixed(0)} %`;
  const only = process.argv.slice(3);
  for (const [name, [title]] of Object.entries(CASES)) {
    if (only.length && !only.includes(name)) continue;
    const net = { a: [], b: [] };
    for (let i = 0; i < pairs; i++)
      for (const v of i % 2 ? ["b", "a"] : ["a", "b"]) {
        const self = [process.execPath, fileURLToPath(import.meta.url), "--run", name, v];
        const r = JSON.parse(execFileSync("taskset", ["-c", CORES, ...self], { encoding: "utf8" }));
        net[v].push((r.uj - idle * r.ms) / r.ops);
      }
    const c = compare(net.a, net.b);
    console.log(
      `${title}\n   ${c.before.toPrecision(3)} → ${c.after.toPrecision(3)} µJ par opération ; ` +
        `gain ${pct(c.gain)} [${pct(c.low)} ; ${pct(c.high)}] ${c.verdict.toUpperCase()}`,
    );
  }
}
