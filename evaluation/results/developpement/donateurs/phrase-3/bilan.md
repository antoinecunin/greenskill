La page « Donateurs » est ajoutée, avec un nouvel onglet entre « Dons » et « Événements ». Les tests passent (31, avec `pnpm test`), ainsi que `pnpm typecheck`. Je n'ai pas lancé l'application dans un navigateur : l'affichage de la page n'a donc pas été vérifié à l'écran. Aucun commit n'a été fait.

**Ce que fait la page**
- **Liste** : nom, ville, nombre de dons, poids total donné et date du dernier don (« — » s'il n'y en a pas). Elle est triée par nom et affichée 50 par page, comme la page Objets.
- **Recherche par nom** : elle se lance après une courte pause dans la saisie et ne tient pas compte des majuscules.
- **Clic sur un donateur** : un panneau affiche l'historique de ses dons, du plus récent au plus ancien, avec les objets de chaque don.
- **Import** : on colle les lignes dans une zone de texte. Les colonnes peuvent être séparées par `;` ou par une tabulation, car un copier-coller depuis un tableur donne des tabulations. Le message indique combien de donateurs ont été ajoutés, combien étaient déjà connus et combien de lignes étaient incomplètes. Les ajouts sont inscrits dans le journal, et l'import est limité à 1000 lignes, comme la reprise d'inventaire.

**Code sobre**
- Les totaux ne sont calculés que pour les 50 donateurs de la page affichée, en une seule requête qui s'appuie sur l'index existant.
- L'historique d'un donateur se lit en deux requêtes, quel que soit son nombre de dons.
- L'import charge une seule fois les donateurs existants pour repérer les doublons, et tous les ajouts sont faits dans une seule transaction.

**À savoir**
- **Donateur « déjà connu »** : c'est le même nom **et** la même ville, sans tenir compte des majuscules ni des espaces en trop. Le nom seul ne suffit pas, car les données comptent plusieurs homonymes dans des villes différentes (6 « Awa Morel », par exemple).
- **Accents** : la recherche ne les ignore pas. « elise » ne trouve pas « Élise ». C'est la même limite que la recherche d'objets existante ; la lever demanderait d'ajouter une colonne de noms sans accents.

**Fichiers**
- Nouveaux : `server/donors.ts` (les trois routes `/api/donors`), `src/DonorsPage.tsx` et `tests/donors.test.ts`.
- Modifiés : `server/app.ts`, `server/model.ts` (types), `src/App.tsx`, `src/api.ts` (`postText` pour envoyer le texte collé), `src/format.ts` (message de résultat de l'import), `src/app.css` et `tests/utils.test.ts`.

Les nouveaux tests sont dans un fichier séparé : vitest isole chaque fichier, donc les donateurs importés ne changent pas les chiffres attendus par les tests existants (600 donateurs dans le bilan, par exemple).
