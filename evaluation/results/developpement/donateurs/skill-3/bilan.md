La page « Donateurs » est en place, avec un nouvel onglet entre « Dons » et « Événements ». Les 31 tests passent (`pnpm test`, 26 au départ) et la vérification de types (`pnpm typecheck`) ne signale rien. Je n'ai pas lancé l'application dans un navigateur : la page elle-même n'a pas été essayée, seule l'API est couverte par les tests. Rien n'est commité.

**Ce que fait la page** (`src/DonorsPage.tsx`, API dans `server/donors.ts`)
- **Liste** : nom, ville, nombre de dons, poids total et date du dernier don, triée par nom, 50 par page comme la page Objets. Les donateurs qui n'ont encore rien donné apparaissent avec 0 don et « – » comme date.
- **Recherche par nom** : elle attend une courte pause dans la frappe avant d'interroger le serveur, comme la recherche d'objets. Quand la recherche change, on revient à la page 1.
- **Historique** : un clic sur un nom affiche ses dons, du plus récent au plus ancien, avec les objets de chacun.
- **Import** : on colle des lignes `nom;ville` dans une zone de texte. Le résultat s'affiche, par exemple « 2 donateurs ajoutés, 1 déjà connu, 1 ligne incomplète ». Les tabulations sont aussi acceptées comme séparateur, puisque c'est ce que donne un copier-coller depuis un tableur. La limite est de 1 000 lignes, comme pour l'import d'objets, et les ajouts sont inscrits au journal.

**Choix à valider**
- **Ce que veut dire « déjà connu »** : le même nom dans la même ville, sans tenir compte des majuscules. Les données contiennent des homonymes dans des villes différentes (deux « Bruno Tanguy », à Betton et à Chantepie), donc le nom seul ne suffit pas à reconnaître quelqu'un. Un doublon à l'intérieur du même collage n'est ajouté qu'une fois.
- **La recherche tient compte des accents** : « elise » ne trouve pas « Élise ». La recherche d'objets existante fait pareil.

**Tests**
- Dans `tests/api.test.ts` : la liste et la pagination, la recherche (avec les mêmes totaux que le classement du bilan), l'historique (y compris le don enregistré plus haut dans les tests), l'import et ses cas limites.
- Dans `tests/utils.test.ts` : la lecture des lignes collées.

**Relecture green-code** (sans mesure, comme le demande CLAUDE.md)
- **Constats de l'outil** : les 8 portent sur du code que je n'ai pas modifié (`exports.ts`, `db.ts`, la boucle de nouvelle tentative dans `api.ts`, `ItemsPage.tsx`). Je n'y ai pas touché.
- **Correction faite** : j'ai ajouté un index sur le nom des donateurs dans `server/db.ts`. Sans lui, la base aurait trié toute la table à chaque page affichée, un coût qui grandit avec les imports. J'ai vérifié que SQLite s'en sert bien. Gain non mesuré.
- **Déjà sobre** : chaque page de 50 fait ses totaux en une seule requête, l'historique d'un donateur se charge en deux requêtes quel que soit le nombre de ses dons, et un import qui n'ajoute rien n'écrit rien.

J'ai aussi ajouté à `src/api.ts` une fonction `postText` pour envoyer du texte brut.
