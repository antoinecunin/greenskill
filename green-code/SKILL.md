---

name: green-code
description: Détecte et corrige dans du code TypeScript, JavaScript, React ou Node les structures qui gaspillent processeur, mémoire, réseau ou entrées/sorties (requêtes en boucle, N+1, exceptions utilisées comme tests, copies répétées, minuteurs jamais arrêtés, dépendances inutiles). Use this skill when the user asks to reduce resource or energy consumption, do a green IT or eco-design review, find wasteful code, or check that new code does not over-consume.
---

# Code sobre

Trouver le gaspillage avec des outils, juger chaque constat, corriger ce qui compte, et ne rien affirmer sans mesure.

## Démarche

1. **Détecter.** Exécuter (ne pas lire) le script, depuis la racine du projet :

   ```sh
   node <dossier du skill>/scripts/detect.mjs [--root projet] [dossiers…]
   ```

   Il ne modifie pas le code. Les constats sont dans `.green/findings.json`. S'il annonce qu'un outil n'a pas tourné, le dire dans le bilan : il manque des constats.

2. **Juger chaque constat**, en lisant le code autour et ses appelants. Retenir seulement ce qui répond oui aux deux questions :
   - Est-ce exécuté souvent, ou sur une quantité qui grandit avec l'usage ?
   - Peut-on l'éviter sans changer le comportement ?

   Fausses alertes courantes : boucle de quelques éléments au démarrage, migration, script ponctuel, `await` volontairement l'un après l'autre (ordre, limite de débit, chaque étape dépend de la précédente).

3. **Chercher ce que les outils ne voient pas** dans les fichiers modifiés ou les plus utilisés : liste renvoyée en entier sans pagination, champs inutiles envoyés au client, requête à chaque frappe, interrogation régulière quand l'onglet est caché, même donnée rechargée à chaque affichage, cache sans limite, absence de cache HTTP ou de compression, recherche dans un tableau à l'intérieur d'une boucle.

4. **Corriger**, un problème à la fois, du plus gros gain attendu au plus petit : d'abord les entrées/sorties (réseau, base, disque), puis la mémoire, puis le calcul. Garder le code lisible : un gain invisible ne justifie pas un code plus compliqué.

5. **Vérifier** : lancer les tests du projet, puis relancer la détection. Si un test casse, corriger ou annuler le changement.

6. **Rendre le bilan** : un tableau des constats corrigés (endroit, problème, correction, source), puis les constats écartés avec la raison en une phrase. Donner un chiffre seulement s'il a été mesuré ou compté (par exemple « 40 requêtes → 1 ») ; sinon écrire « non mesuré ».

## Conseils à ne pas suivre les yeux fermés

Mesuré en énergie sur Node 22 (processeur Intel, repos soustrait). Beaucoup de conseils viennent de C# ou Java et ne valent pas en JavaScript.

| Conseil                                                                            | Effet mesuré                               |
| ---------------------------------------------------------------------------------- | ------------------------------------------ |
| Remplacer `throw`/`catch` par un retour, pour un cas courant                       | Gain massif (coût presque nul)             |
| Remplacer `{...acc}` dans un `reduce` par une modification sur place               | Gain massif dès que la liste est longue    |
| Créer `new RegExp(…)` une seule fois                                               | Gain d'environ 66 %                        |
| Sortir une expression littérale `/…/` de la fonction                               | Aucun gain démontré : ne pas y toucher     |
| Remplacer `+=` par un tableau et `join`                                            | Environ deux fois **plus** d'énergie       |
| Remplacer `JSON.parse(JSON.stringify(x))` par `structuredClone` sur un petit objet | **Plus** d'énergie ; mieux : ne pas copier |
