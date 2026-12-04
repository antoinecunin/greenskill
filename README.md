# GreenSkill

Un skill pour Claude Code qui trouve le code qui gaspille des ressources (processeur, puce graphique, mémoire, réseau, disque), le corrige et mesure le gain. Il vise le TypeScript et le JavaScript : React, Node, three.js.

Réponse au défi « GreenSkill » de Salvia Développement, Nuit de l'Info 2026.

## Installer

Depuis ce dossier, en une commande :

```sh
mkdir -p ~/.claude/skills && cp -r green-code ~/.claude/skills/greenskill-analyser
```

Il faut Node 22.12 ou plus récent. Au premier lancement, les outils d'analyse (ast-grep, Biome, Knip) sont téléchargés avec npx s'ils ne sont pas déjà dans le projet : compter environ une minute, avec une connexion.

## Utiliser

Dans Claude Code, à la racine d'un projet :

| On écrit                                                   | Ce qui se passe                                             |
| ---------------------------------------------------------- | ----------------------------------------------------------- |
| `/greenskill-analyser` ou `/greenskill-analyser src/scene` | Analyse, tri des constats, bilan. Rien n'est modifié.       |
| « Réduis la consommation de `src/scene/ink.ts` »           | Analyse, correction, tests du projet, mesure avant / après. |

Pour que Claude relise aussi le code qu'il vient d'écrire, ajouter au `CLAUDE.md` du projet : « Avant de rendre du code nouveau ou modifié, relis-le avec le skill greenskill-analyser. »

Le détecteur marche aussi seul, sans Claude :

```
$ node green-code/scripts/detect.mjs --root corpus-3d/app
#3 src/label.ts:18  [rendu-3d/layout-read-each-frame]
   Taille ou position d'un élément lue à chaque image : le navigateur peut devoir refaire la mise en page
   > label.style.left = `${((at.x + 1) / 2) * width - label.offsetWidth / 2}px`;
…
10 constat(s) à vérifier
```

## Ce qui est détecté

**Par les outils**, qui lisent la structure du code et non son texte :

| Famille                   | Structures                                                                                                                                                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Entrées/sorties en boucle | appel HTTP, requête à la base ou attente par élément ; lecture synchrone dans une route                                                                                                                                                                      |
| Exceptions                | lancée puis rattrapée sur place ; utilisée pour valider une adresse                                                                                                                                                                                          |
| Copies et calculs répétés | accumulateur recopié à chaque tour, `new RegExp` en boucle, tri pour un minimum, texte concaténé en boucle                                                                                                                                                   |
| Rendu 3D et animation     | scène redessinée sans limite, dessinée plusieurs fois avec la même caméra, ombres refaites à chaque image, densité d'écran sans plafond, objet 3D créé à chaque image, forme trop fine, taille d'élément lue à chaque image, animation menée par un minuteur |
| Fuites                    | minuteur, écouteur ou boucle d'images jamais arrêtés ; moteur de rendu jamais libéré                                                                                                                                                                         |
| Poids                     | fichiers et dépendances inutilisés, composant React recréé à chaque affichage                                                                                                                                                                                |

Chaque règle (`green-code/rules/`) a ses exemples à signaler et à ne pas signaler (`green-code/rule-tests/`).

**Par Claude**, guidé par une liste, quand aucun outil n'est fiable : index manquant, pagination, cache sans limite, interrogation quand l'onglet est caché, cadence du décor, images de travail trop précises, objets identiques dessinés un par un, détail au loin, etc. Voir [SKILL.md](green-code/SKILL.md) et [decor-3d.md](green-code/decor-3d.md).

## Résultats mesurés

Intel i7-13620H, compteurs d'énergie du processeur, repos soustrait. Tous les essais sont dans `evaluation/results/`, y compris ceux qui ne nous arrangent pas.

### Trouver

Application piégée de 1 450 lignes : 19 défauts, 15 leurres (du code sain qui ressemble à un défaut). Moyenne de trois essais (un seul pour les outils, qui donnent toujours la même chose).

|                             | Défauts trouvés sur 19 | Leurres signalés sur 15 |
| --------------------------- | ---------------------- | ----------------------- |
| Outils seuls                | 3                      | 4                       |
| Claude Sonnet sans le skill | 17,7                   | 0,3                     |
| Claude Sonnet avec le skill | 18,0                   | 0                       |
| Claude Haiku sans le skill  | 12,0                   | 0                       |
| Claude Haiku avec le skill  | 12,3                   | 0                       |

Les outils seuls ne suffisent pas, et le skill ne fait presque pas mieux que Claude seul pour trouver. Ces essais datent d'avant les règles 3D.

### Corriger

Une seule demande, une application corrigée en 10 minutes, tests toujours verts. Énergie par demande au serveur (`evaluation/results/correction/mesure-commune.md`, 10 tours alternés) :

| Demande                 | Avant     | Après   | Gain             |
| ----------------------- | --------- | ------- | ---------------- |
| Objets dormants         | 18 138 mJ | 33 mJ   | 99,8 %           |
| Liste filtrée           | 1 300 mJ  | 17,9 mJ | 99 %             |
| Export de l'inventaire  | 1 393 mJ  | 299 mJ  | 79 %             |
| Dons du mois            | 16,4 mJ   | 8,4 mJ  | 49 %             |
| Témoin, code non touché | 2,2 mJ    | 2 mJ    | non significatif |

Ces défauts ont été plantés exprès : une vraie application en a moins. Claude sans le skill obtient des gains équivalents quand on lui demande d'optimiser (trois essais, `evaluation/results/comparaison/`).

### Prévenir

C'est là que le skill sert le plus. Claude ajoute une page sans qu'on lui parle de consommation, trois essais par configuration, deux pages, classement à l'aveugle par un autre agent : les trois versions sans consigne passent chaque fois derrière les trois versions avec le skill. Les écarts sont faibles sur la deuxième page, et une simple phrase dans `CLAUDE.md` apporte déjà une bonne partie du gain (`evaluation/results/developpement/notation.md`).

### Les conseils qui ne valent pas en JavaScript

| Conseil                                                                    | Énergie par opération  |
| -------------------------------------------------------------------------- | ---------------------- |
| `throw` / `catch` remplacé par un retour                                   | près de 100 % de moins |
| `new RegExp` créé une seule fois                                           | 63 % de moins          |
| `+=` remplacé par un tableau et `join` (utile en C#)                       | **100 % de plus**      |
| `JSON.parse(JSON.stringify())` remplacé par `structuredClone`, petit objet | **67 % de plus**       |
| Vecteur 3D réutilisé au lieu d'être créé à chaque image                    | à mesurer              |

Commande : `node energie/idees-recues.mjs`.

### Cas réel : le décor 3D de Cockpit

Cockpit est notre réponse au sujet national. Quatre corrections de son décor sont mesurées une par une, puis ensemble, avec un témoin (deux fois la même version).

| Correction                                   | Version   | Trouvée par les outils | Puissance | Temps de la puce graphique |
| -------------------------------------------- | --------- | ---------------------- | --------- | -------------------------- |
| Décor dessiné en un passage au lieu de trois | `78ae609` | oui                    | à mesurer | à mesurer                  |
| Image de travail en 16 bits au lieu de 32    | `3495d0f` | non, liste manuelle    | à mesurer | à mesurer                  |
| Terrain détaillé seulement de près           | `6ad2be4` | oui                    | à mesurer | à mesurer                  |
| 30 images par seconde au plus                | `64ccb7d` | non, liste manuelle    | à mesurer | à mesurer                  |
| Les quatre ensemble                          |           |                        | à mesurer | à mesurer                  |

Ces corrections ont été faites avant les règles 3D, qui s'en inspirent : « trouvée par les outils » veut dire que le détecteur d'aujourd'hui signale la version d'avant.

Commande, machine branchée et au repos, environ 40 minutes : `node energie/cockpit.mjs`. Ajouter `--essai` pour vérifier en une minute que tout démarre. Le script cherche le dépôt Cockpit dans `../../Cockpit` ; ailleurs, ajouter `--repo <dossier>`.

## Limites

- TypeScript et JavaScript seulement.
- Un constat est une piste. Le détecteur ne suit pas les appels d'un fichier à l'autre et ne sait pas si un code tourne souvent : c'est à Claude, puis à vous, de juger.
- Les règles 3D sont vérifiées sur un petit décor piégé écrit avec elles (`corpus-3d/` : 10 défauts sur 13 trouvés, aucun des 9 leurres signalé). Ce n'est pas une mesure de leur qualité sur un projet inconnu.
- L'énergie est lue sur les compteurs du processeur (Linux, Intel), puce graphique intégrée comprise ; pas l'écran, ni une carte graphique séparée, ni le réseau. Le temps de la puce graphique vient du noyau Linux. Sans ces compteurs, la mesure se rabat sur le temps processeur et le dit.
- Lire les compteurs sans être administrateur demande d'installer un petit programme, une fois : `sudo sh energie/installer.sh`.

## Vérifier

```sh
pnpm install
pnpm verify
```

Licence MIT.
