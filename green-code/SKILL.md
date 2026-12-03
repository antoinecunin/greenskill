---
name: greenskill-analyser
description: Détecte, corrige et mesure (avant / après) dans du code TypeScript, JavaScript, React, Node ou three.js les structures qui gaspillent processeur, puce graphique, mémoire, réseau ou entrées/sorties (requêtes en boucle, N+1, exceptions utilisées comme tests, copies répétées, minuteurs jamais arrêtés, décor 3D redessiné pour rien, dépendances inutiles). À utiliser quand on demande « réduis la consommation de … » (un fichier, un dossier, une fonction, une page). Use this skill when the user asks to reduce resource or energy consumption, do a green IT or eco-design review, find wasteful code, or check that new code does not over-consume.
---

# Code sobre

Trouver le gaspillage avec des outils, juger chaque constat, corriger ce qui compte, et ne rien affirmer sans mesure.

## Ce qui est demandé

- « Réduis la consommation de *telle portion de code* » : toute la démarche, sur cette portion et ce qu'elle appelle. Passer les fichiers ou dossiers visés à `detect.mjs`.
- `/greenskill-analyser` seul, ou suivi de fichiers : étapes 1 à 3, puis le bilan des constats classés du plus coûteux au plus léger. Ne rien modifier, et proposer de corriger.
- Relecture de code qu'on vient d'écrire : voir la fin de l'étape 3.

## Démarche

1. **Détecter.** Exécuter (ne pas lire) le script, depuis la racine du projet :

   ```sh
   node <dossier du skill>/scripts/detect.mjs [--root projet] [dossiers…]
   ```

   Il n'écrit que dans `.green/`, que git ignore. Les constats sont dans `.green/findings.json`. Ils ne couvrent qu'une petite partie du gaspillage : l'étape 3 compte autant. S'il annonce qu'un outil n'a pas tourné, le dire dans le bilan : il manque des constats.

2. **Juger chaque constat**, en lisant le code autour et ses appelants. Retenir seulement ce qui répond oui aux deux questions :
   - Est-ce exécuté souvent, ou sur une quantité qui grandit avec l'usage ?
   - Peut-on l'éviter sans changer le comportement ?

   Fausses alertes courantes : boucle de quelques éléments au démarrage, migration, script ponctuel, `await` volontairement l'un après l'autre (ordre, limite de débit, chaque étape dépend de la précédente).

3. **Chercher ce que les outils ne voient pas** dans les fichiers modifiés ou les plus utilisés : liste renvoyée en entier sans pagination, champs inutiles envoyés au client, requête à chaque frappe, interrogation régulière quand l'onglet est caché, même donnée rechargée à chaque affichage, cache sans limite, absence de cache HTTP ou de compression, recherche dans un tableau à l'intérieur d'une boucle.

   Pour chaque requête à la base, vérifier plutôt que supposer :
   - afficher son plan (`EXPLAIN QUERY PLAN` avec SQLite, `EXPLAIN` ailleurs). Un parcours de table ou un tri temporaire sur des données qui grandissent demande un index, sur la colonne de filtre **et** sur celle de tri ;
   - une page de résultats ne doit coûter que sa page : choisir d'abord les lignes, calculer les totaux ensuite, pour ces lignes seulement.

   Pour chaque action de l'utilisateur, compter ce qui part vraiment : une seule demande par action, sans demande intermédiaire périmée, et ni écriture, ni cache vidé, ni rechargement quand rien n'a changé.

   Si l'interrogation régulière est remplacée par un envoi du serveur (SSE, WebSocket) : relire une fois à chaque reconnexion, sinon les changements survenus pendant la coupure sont perdus. En HTTP/1.1, le navigateur n'ouvre que 6 connexions par site, donc 6 onglets.

   Pour un décor animé (three.js, WebGL, canvas), lire [decor-3d.md](decor-3d.md) : la plus grande partie du gaspillage y échappe aux outils.

   Si on ne demande qu'une relecture, s'arrêter ici et rendre les constats. Pour du code qu'on vient d'écrire, s'en tenir à ce code : corriger ce qu'on a trouvé, relancer les tests, dire en quelques lignes ce qui a changé et passer les étapes 4 et 7, sauf demande de mesure.

4. **Écrire les scénarios de mesure** dans `.green/scenarios.json`, avant de corriger : les demandes au serveur et les pages touchées par les constats retenus, au plus 6 demandes et 2 pages. Pour une page avec un décor animé, donner `scene`. Le format est en tête de `scripts/measure.mjs`. Choisir des usages réels, pas des cas fabriqués pour gonfler le gain. Ajouter un témoin, une demande dont le code ne sera pas touché : l'écart qu'il montre est le seuil sous lequel les autres gains ne prouvent rien.

5. **Corriger**, un problème à la fois, du plus gros gain attendu au plus petit : d'abord les entrées/sorties (réseau, base, disque), puis la mémoire, puis le calcul. Le comportement visible ne change pas. Garder le code lisible : un gain invisible ne justifie pas un code plus compliqué.

6. **Vérifier** : lancer les tests du projet. Si un test casse, corriger le code ou annuler le changement, jamais modifier le test.

7. **Mesurer** depuis la racine du projet :

   ```sh
   node <dossier du skill>/scripts/measure.mjs --base HEAD
   ```

   Il compare la version git donnée au dossier de travail, en énergie, temps processeur, attente, requêtes et données. Il prend plusieurs minutes : lui laisser 10 minutes, ne rien lancer d'autre en même temps. Le rapport est dans `.green/mesure.md`.
   - Avertissement « Pas de puce graphique » : ne pas utiliser les chiffres du décor.
   - Avertissement « ne renvoie plus la même réponse » : trouver pourquoi avant de continuer. Une date ou un identifiant peut l'expliquer ; sinon, c'est une régression.
   - Témoin : ne pas attribuer aux corrections un gain plus petit que le sien.
   - « Perte » : annuler la correction en cause.
   - « Non significatif » : annuler la correction si elle complique le code ; la garder seulement si elle le simplifie ou évite un problème que la mesure ne montre pas (fuite, données qui grandissent), et le dire.

8. **Rendre le bilan** : un tableau des corrections gardées (endroit, problème, correction, source, gain mesuré), les corrections annulées et pourquoi, les constats écartés avec la raison en une phrase. Recopier les chiffres de `.green/mesure.md` sans les arrondir à son avantage, y compris les pertes et les « non significatif ». Sans mesure, écrire « non mesuré ».

## Conseils à ne pas suivre les yeux fermés

Mesuré en énergie sur Node 22 (processeur Intel, repos soustrait). Beaucoup de conseils viennent de C# ou Java et ne valent pas en JavaScript.

| Conseil                                                                            | Effet mesuré                               |
| ---------------------------------------------------------------------------------- | ------------------------------------------ |
| Remplacer `throw`/`catch` par un retour, pour un cas courant                       | Gain massif (coût presque nul)             |
| Remplacer `{...acc}` dans un `reduce` par une modification sur place               | Gain massif dès que la liste est longue    |
| Créer `new RegExp(…)` une seule fois                                               | Gain d'environ 60 %                        |
| Sortir une expression littérale `/…/` de la fonction                               | Aucun gain démontré : ne pas y toucher     |
| Remplacer `+=` par un tableau et `join`                                            | Environ deux fois **plus** d'énergie       |
| Remplacer `JSON.parse(JSON.stringify(x))` par `structuredClone` sur un petit objet | **Plus** d'énergie ; mieux : ne pas copier |
