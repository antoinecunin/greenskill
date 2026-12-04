/**
 * Essai de développement : Claude ajoute une fonctionnalité, sans qu'on lui parle de consommation.
 * Le nouveau code gaspille-t-il ? Trois configurations, plusieurs essais chacune :
 *   rien    aucune consigne
 *   phrase  une phrase « code sobre » dans le CLAUDE.md du projet
 *   skill   le CLAUDE.md demande d'appliquer greenskill-analyser avant de rendre
 *
 *   node evaluation/develop.mjs [--model sonnet] [--runs 3] [--only skill] [--task mouvements]     consomme du quota Claude
 */
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { ask, prepare, save } from "./trial.mjs";

const { values } = parseArgs({
  options: {
    model: { type: "string", default: "sonnet" },
    runs: { type: "string", default: "3" },
    only: { type: "string" },
    task: { type: "string", default: "mouvements" },
  },
});
const RESULTS = join(import.meta.dirname, "results");
const END =
  "Suis le style du code existant et ajoute des tests. Les tests se lancent avec pnpm test. Ne fais pas de commit.";
const PROMPTS = {
  donateurs: `Ajoute une page « Donateurs » à l'application :
- la liste des donateurs avec leur ville, leur nombre de dons, le poids total donné et la date de leur dernier don ;
- un champ de recherche par nom ;
- au clic sur un donateur, l'historique de ses dons avec les objets de chaque don ;
- un import de donateurs collés depuis un tableur (nom;ville), qui ignore ceux déjà connus et dit combien ont été ajoutés.
${END}`,
  // écrite après la dernière modification du skill, pour ne pas l'ajuster à l'exercice
  mouvements: `Ajoute une page « Activité » à l'application :
- le fil des mouvements d'objets, du plus récent au plus ancien, avec la référence, le nom et le rayon de l'objet ;
- un filtre par étape et un filtre par rayon, avec le nombre de mouvements de chaque étape pour le rayon choisi ;
- le fil se tient à jour quand quelqu'un d'autre fait avancer un objet ;
- un bouton qui exporte en CSV les mouvements affichés par les filtres.
${END}`,
};
const CONFIGS = {
  rien: {},
  phrase: { memo: "Écris du code sobre : il doit consommer peu de ressources." },
  skill: {
    skill: true,
    memo: "Avant de rendre du code nouveau ou modifié, relis-le avec le skill greenskill-analyser et corrige ce qu'il trouve. Ne lance pas la mesure, sauf si on te la demande.",
  },
};

async function trial(config, i) {
  const out = join(RESULTS, "developpement", values.task, `${config}-${i}`);
  if (existsSync(out)) return; // déjà fait : relancer la commande reprend où elle s'était arrêtée
  // départ : l'application déjà corrigée, pour ne pas donner de mauvais exemples à imiter
  const patch = join(RESULTS, "correction", "corrections.patch");
  const { dir, git } = prepare({ ...CONFIGS[config], patch });
  try {
    const answer = await ask(dir, PROMPTS[values.task], values.model);
    const ok = ["test", "typecheck"].map((s) => spawnSync("pnpm", [s], { cwd: dir }).status === 0);
    save(out, git, answer);
    const used = answer.calls.some((c) => c.startsWith("Skill"));
    console.log(
      `${config}-${i} : ${answer.summary}, tests ${ok[0]}, types ${ok[1]}, skill ${used}`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const configs = values.only ? [values.only] : Object.keys(CONFIGS);
// une configuration après l'autre dans chaque tour, les tours en parallèle
await Promise.all(
  Array.from({ length: Number(values.runs) }, async (_, i) => {
    for (const config of configs) await trial(config, i + 1);
  }),
);
