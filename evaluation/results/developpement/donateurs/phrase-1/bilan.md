J'ai ajouté l'onglet « Donateurs », entre « Dons » et « Événements ». `pnpm test` passe (33 tests, dont 7 nouveaux) et `pnpm typecheck` ne signale aucune erreur. Je n'ai pas ouvert la page dans un navigateur : l'interface est vérifiée par le typage, et les routes et la phrase de bilan de l'import par les tests. Rien n'est commité.

**Ce que fait la page**
- **Liste** : nom, ville, nombre de dons, poids total et date du dernier don, par ordre alphabétique et par pages de 50, comme pour les objets. Un donateur sans don affiche 0 et « — ».
- **Recherche par nom** : elle ne tient pas compte des majuscules, et part 300 ms après la fin de la saisie. Les caractères `%` et `_` sont cherchés tels quels, au lieu de servir de jokers.
- **Clic sur un nom** : un panneau affiche l'historique des dons, du plus récent au plus ancien, avec les objets de chacun.
- **Import** : on colle dans une zone de texte des lignes `nom;ville`. Le séparateur tabulation est aussi accepté, car c'est ce que donne un copier-coller direct depuis un tableur. Le résultat s'affiche en une phrase, par exemple « 3 donateurs ajoutés, 2 déjà connus, 1 ligne ignorée ». Les ajouts sont notés dans le journal d'activité.

**Pour consommer peu**
- Les totaux ne sont calculés que pour les 50 donateurs de la page affichée, pas pour les 600.
- Les objets de tous les dons d'un donateur sont lus en une seule requête, comme dans la page « Dons » existante.
- Une nouvelle recherche repart de la page 1 sans requête supplémentaire.

**À vérifier de ton côté**
- **Qui est « déjà connu »** : je compare le nom *et* la ville, sans tenir compte des majuscules ni des espaces en trop. En comparant le nom seul, on écarterait de vrais homonymes : les données contiennent par exemple plusieurs « Awa Morel » dans des villes différentes. Les doublons à l'intérieur d'un même collage sont aussi écartés.
- **Lignes refusées** : une ligne sans ville ou avec des colonnes en trop est ignorée et comptée à part. Comme pour l'import d'inventaire, un collage est limité à 1000 lignes.
- **Ligne d'en-tête** : si on colle l'en-tête du tableur (`nom;ville`), il sera importé comme un donateur.

**Fichiers**
- Nouveaux : `server/donors.ts` (les trois routes), `src/DonorsPage.tsx` (la page) et `tests/donors.test.ts`. Les nouveaux tests sont dans un fichier à part pour que les ajouts de donateurs ne faussent pas les chiffres attendus par `tests/api.test.ts`.
- Modifiés :
  - `server/app.ts` et `src/App.tsx` : branchement de la page ;
  - `server/model.ts` : types ;
  - `src/format.ts` : phrase de bilan de l'import ;
  - `src/app.css` : mise en forme de la zone d'import.
