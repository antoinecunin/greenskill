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

## Sur un projet open source : cRonstrue

[cRonstrue](https://github.com/bradymholt/cRonstrue) (licence MIT) traduit une expression cron en phrase : `*/5 * * * *` devient « Every 5 minutes ». Nous avons lancé le skill sur sa version [`25418d0`](https://github.com/bradymholt/cRonstrue/commit/25418d0422af18c62676b822182445f09105a1e7), avec Claude Sonnet 5.5.

**Détecté.** Les outils signalent 10 constats. Claude en garde 3 et en écarte 7, en disant pourquoi. En lisant le code autour, il trouve d'autres cas du même défaut : environ 26 expressions régulières recompilées à chaque phrase traduite.

**Corrigé.** Chacune est maintenant compilée une seule fois ([correctif](evaluation/open-source/cronstrue.patch)). Les 562 tests du projet passent avant et après, sans en modifier un seul. Le correctif n'a pas été proposé au projet.

**Le coût et le gain :**

| Coût de l'analyse et de la correction |                                                          |
| ------------------------------------- | -------------------------------------------------------- |
| Tokens produits (Sonnet)              | 5 800                                                    |
| Tokens lus (Sonnet)                   | 20 nouveaux, 84 400 mis en cache, 517 000 relus du cache |
| Tokens Haiku (tâches annexes)         | 1 300 lus, 343 produits                                  |
| Prix estimé par Claude Code           | 0,45 $                                                   |
| Durée                                 | 54 secondes                                              |

| Gain, par phrase traduite             | Avant   | Après   | Gain      | Intervalle     |
| ------------------------------------- | ------- | ------- | --------- | -------------- |
| Temps de calcul                       | 8,70 µs | 8,35 µs | **4,4 %** | 3,8 % à 4,5 %  |
| Témoin : deux fois la version d'avant | 8,70 µs | 8,71 µs | -0,2 %    | -0,9 % à 0,1 % |

**L'énergie, elle, n'a pas pu être départagée.** Deux essais, tous les deux publiés :

| Essai                                                        | Avec les corrections | Témoin |
| ------------------------------------------------------------ | -------------------- | ------ |
| [PC occupé](evaluation/open-source/essai-1-pc-occupe.md)     | 6,6 %                | 1,9 %  |
| [PC au calme](evaluation/open-source/essai-2-pc-au-calme.md) | 22,6 %               | 16,4 % |

Au calme, le témoin compare un code à lui-même et affiche pourtant 16,4 % : le processeur passe d'un régime à l'autre, et cet écart est plus grand que l'effet cherché. Nous n'annonçons donc pas 22,6 %. Le temps de calcul a été mesuré ensuite, en une seule fois, avec une règle fixée avant de lancer : le gain doit dépasser le témoin.

**Est-ce rentable ?** Pas pour un petit usage. Si l'énergie baisse comme le temps, on gagne environ 6 millionièmes de joule par phrase : il faut de l'ordre de 600 millions de phrases pour économiser 1 Wh. Nous ne connaissons pas l'énergie d'un token, donc nous ne donnons pas de seuil exact. La leçon : lancer le skill sur du code qui tourne beaucoup, ou qui gaspille beaucoup, comme dans les essais ci-dessous.

Refaire les mesures, avec une copie du projet avant et une après le correctif : `node evaluation/open-source/temps.mjs <avant> <après>` et `node evaluation/open-source/cronstrue.mjs <avant> <après>`.

## Autres résultats mesurés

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

Commande : `node energie/idees-recues.mjs`.

### Autre cas réel : le décor 3D de Cockpit

Cockpit est notre réponse au sujet national ([code](https://github.com/antoinecunin/cockpit)). Quatre corrections de son décor ont inspiré les règles 3D. Leur gain n'est pas encore mesuré, nous n'annonçons donc aucun chiffre.

| Correction                                   | Version   | Signalée par le détecteur d'aujourd'hui |
| -------------------------------------------- | --------- | --------------------------------------- |
| Décor dessiné en un passage au lieu de trois | `78ae609` | oui                                     |
| Image de travail en 16 bits au lieu de 32    | `3495d0f` | non, liste manuelle                     |
| Terrain détaillé seulement de près           | `6ad2be4` | oui                                     |
| 30 images par seconde au plus                | `64ccb7d` | non, liste manuelle                     |

Pour mesurer, machine branchée et au repos, environ 40 minutes : `node energie/cockpit.mjs --repo <dossier de Cockpit>`. Ajouter `--essai` pour vérifier en une minute que tout démarre.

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
