/** Compare des constats à la vérité terrain du jeu de cas piégés. */
import { readFileSync } from "node:fs";
import { join, normalize } from "node:path";

/** Un relecteur pose parfois son commentaire une ou deux lignes à côté. */
const MARGIN = 2;

/** Lit truth.json et remplace les textes repères par des numéros de ligne. */
export function loadTruth(corpus) {
  const truth = JSON.parse(readFileSync(join(corpus, "truth.json"), "utf8"));
  const zone = ({ file, from, to }) => {
    const text = readFileSync(join(corpus, "app", file), "utf8");
    const line = (mark) => {
      const at = text.indexOf(mark);
      if (at < 0) throw new Error(`Repère introuvable dans ${file} : ${mark}`);
      return text.slice(0, at).split("\n").length;
    };
    return { file, start: line(from), end: line(to) };
  };
  const load = (entries, defect) =>
    entries.map((e) => ({ ...e, defect, zones: [e, ...(e.also ?? [])].map(zone) }));
  return [...load(truth.defects, true), ...load(truth.lures, false)];
}

/** Le cas visé par un constat : celui dont la zone est la plus proche, à MARGIN lignes près. */
export function match(finding, cases) {
  let best;
  let distance = MARGIN + 1;
  for (const c of cases)
    for (const z of c.zones) {
      if (normalize(finding.file) !== z.file) continue;
      const d = Math.max(z.start - finding.line, finding.line - z.end, 0);
      if (d < distance) [best, distance] = [c, d];
    }
  return best;
}

/** Trouvés, ratés, leurres signalés à tort, et constats hors liste (à juger à la main). */
export function score(findings, cases) {
  const hits = new Set();
  const unlisted = [];
  for (const f of findings) {
    const c = match(f, cases);
    if (c) hits.add(c);
    else unlisted.push(f);
  }
  const defects = cases.filter((c) => c.defect);
  const ids = (list) => list.map((c) => c.id);
  return {
    found: ids(defects.filter((c) => hits.has(c))),
    missed: ids(defects.filter((c) => !hits.has(c))),
    fooled: ids(cases.filter((c) => !c.defect && hits.has(c))),
    unlisted,
  };
}
