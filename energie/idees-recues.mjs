/**
 * Les conseils classiques font-ils vraiment gagner de l'énergie en JavaScript ?
 * Chaque variante tourne dans son propre processus, en alternance (A, B, B, A…).
 *   node energie/idees-recues.mjs [nombre de paires]
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const names = Array.from({ length: 1000 }, (_, i) => `élément ${i}`);
const ua = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36";
const record = { id: 1, name: "a", tags: ["x", "y", "z"], place: { lat: 1.5, lng: 2.5 }, ok: true };
const TOP = /Chrome\/([\d.]+)/;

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
    () => ua.match(/Chrome\/([\d.]+)/)[1].length,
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
};

/** Toujours les mêmes cœurs : ce processeur en mélange des rapides et des économes. */
const CORES = "0-3";

const energy = () =>
  Number(execFileSync("rapl-read", { encoding: "utf8" }).match(/^intel-rapl:0 (\d+)$/m)[1]);
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};

if (process.argv[2] === "--run") {
  const [, , , name, variant] = process.argv;
  const [, a, b, n] = CASES[name];
  const f = variant === "a" ? a : b;
  let sink = 0;
  for (let i = 0; i < n / 10; i++) sink += f(i); // échauffement
  const e0 = energy(),
    t0 = performance.now();
  let ops = 0;
  // au moins 1 s de travail : la variante rapide fait simplement plus d'opérations
  do {
    for (let i = 0; i < n / 10; i++) sink += f(i);
    ops += n / 10;
  } while (performance.now() - t0 < 1000);
  const ms = performance.now() - t0;
  console.log(JSON.stringify({ ms, uj: energy() - e0, ops, sink }));
} else {
  const pairs = Number(process.argv[2] ?? 10);
  const idle = [];
  for (let i = 0; i < 5; i++) {
    const e = energy(),
      t = performance.now();
    await new Promise((r) => setTimeout(r, 1500));
    idle.push((energy() - e) / (performance.now() - t));
  }
  const rest = median(idle); // µJ/ms = mW
  console.log(`Repos : ${(rest / 1000).toFixed(1)} W (soustrait)\n`);
  for (const [name, [title]] of Object.entries(CASES)) {
    const net = { a: [], b: [] };
    for (let i = 0; i < pairs; i++)
      for (const v of i % 2 ? ["b", "a"] : ["a", "b"]) {
        const r = JSON.parse(
          execFileSync(
            "taskset",
            ["-c", CORES, process.execPath, fileURLToPath(import.meta.url), "--run", name, v],
            { encoding: "utf8" },
          ),
        );
        net[v].push((r.uj - rest * r.ms) / r.ops);
      }
    const gains = net.a.map((a, i) => 1 - net.b[i] / a);
    const boot = Array.from({ length: 2000 }, () =>
      median(gains.map(() => gains[Math.floor(Math.random() * gains.length)])),
    ).sort((x, y) => x - y);
    const [lo, hi] = [boot[50], boot[1949]];
    const pct = (x) => `${(x * 100).toFixed(0)} %`;
    console.log(
      `${title}\n   ${median(net.a).toPrecision(3)} → ${median(net.b).toPrecision(3)} µJ par opération ; gain ${pct(median(gains))} [${pct(lo)} ; ${pct(hi)}] ${lo > 0 ? "GAIN" : hi < 0 ? "PERTE" : "non significatif"}`,
    );
  }
}
