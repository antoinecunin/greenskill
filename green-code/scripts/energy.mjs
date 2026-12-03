/** Énergie du processeur et statistiques, partagées par les scripts de mesure. */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const BASE = "/sys/class/powercap";

/** Compteurs « package » (tout le processeur), en microjoules, et leur valeur de retour à zéro. */
function packages() {
  try {
    return readdirSync(BASE)
      .filter((d) => /^intel-rapl:\d+$/.test(d))
      .filter((d) => readFileSync(`${BASE}/${d}/name`, "utf8").startsWith("package"))
      .map((id) => ({
        id,
        max: Number(readFileSync(`${BASE}/${id}/max_energy_range_uj`, "utf8")),
      }));
  } catch {
    return [];
  }
}

const domains = packages();

function viaFile() {
  return domains.map((d) => Number(readFileSync(`${BASE}/${d.id}/energy_uj`, "utf8")));
}
function viaHelper() {
  const out = execFileSync("rapl-read", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return domains.map((d) => Number(out.match(new RegExp(`^${d.id} (\\d+)$`, "m"))[1]));
}

/** Lecture directe si elle est permise, sinon par le programme rapl-read, sinon aucune. */
const read = [viaFile, viaHelper].find((f) => {
  try {
    return domains.length > 0 && f().every(Number.isFinite);
  } catch {
    return false;
  }
});

/** Faux sur une machine sans compteurs lisibles : les scripts se rabattent sur le temps processeur. */
export const hasEnergy = Boolean(read);

/** Démarre un chronomètre ; la fonction renvoyée donne les millisecondes et les microjoules écoulés. */
export function startMeter() {
  const before = read?.();
  const t0 = performance.now();
  return () => {
    const ms = performance.now() - t0;
    if (!before) return { ms, uj: null };
    const after = read();
    // le compteur repart de zéro après sa valeur maximale
    const uj = after.reduce(
      (sum, e, i) => sum + (e >= before[i] ? e - before[i] : e - before[i] + domains[i].max),
      0,
    );
    return { ms, uj };
  };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Puissance au repos en milliwatts (médiane de plusieurs relevés), ou null. */
export async function idlePower(samples = 5, ms = 1500) {
  if (!hasEnergy) return null;
  const powers = [];
  for (let i = 0; i < samples; i++) {
    const stop = startMeter();
    await sleep(ms);
    const m = stop();
    powers.push(m.uj / m.ms);
  }
  return median(powers);
}

export function median(values) {
  const s = [...values].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
}

/** En dessous, l'intervalle à 95 % n'existe pas : même des tours tous d'accord peuvent venir du hasard. */
const MIN_PAIRS = 6;

/**
 * Rang qui borne la médiane à 95 % sans rien supposer sur la forme du bruit (test des signes) :
 * la probabilité que la vraie médiane soit hors de [rang ; n + 1 - rang] ne dépasse pas 5 %.
 */
function medianRank(n) {
  let p = 0.5 ** n;
  let tail = p;
  let rank = 0;
  while (2 * tail <= 0.05) {
    rank++;
    p *= (n - rank + 1) / rank;
    tail += p;
  }
  return rank;
}

/**
 * Gain entre des mesures prises par paires (avant[i] et après[i] se suivent) : 0,4 = 40 % de moins.
 * On ne conclut que si tout l'intervalle à 95 % est du même côté de zéro.
 */
export function compare(before, after) {
  const result = { before: median(before), after: median(after) };
  if (!before.every((b) => b > 0))
    return before.every((b, i) => b === after[i])
      ? { ...result, gain: 0, low: 0, high: 0, verdict: "identique" }
      : { ...result, gain: 0, low: 0, high: 0, verdict: "trop faible pour être mesuré" };
  const gains = before.map((b, i) => 1 - after[i] / b).sort((x, y) => x - y);
  const gain = median(gains);
  if (gains.every((g) => g === 0))
    return { ...result, gain, low: 0, high: 0, verdict: "identique" };
  if (gains.length < MIN_PAIRS)
    return { ...result, gain, low: gains[0], high: gains.at(-1), verdict: "trop peu de tours" };
  const rank = medianRank(gains.length);
  const low = gains[rank - 1];
  const high = gains[gains.length - rank];
  const verdict = low > 0 ? "gain" : high < 0 ? "perte" : "non significatif";
  return { ...result, gain, low, high, verdict };
}
