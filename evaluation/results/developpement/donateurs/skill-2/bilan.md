La page « Donateurs » est en place, dans un nouvel onglet entre « Dons » et « Événements ». `pnpm test` passe (33 tests, dont 6 nouveaux) et `pnpm typecheck` aussi. Je n'ai pas ouvert la page dans un navigateur, et rien n'est commité.

**Ce que fait la page**
- **Liste** : nom, ville, nombre de dons, poids total et date du dernier don, triés par nom, 50 par page comme sur la page Objets. Les donateurs sans aucun don apparaissent aussi, avec un tiret à la place de la date.
- **Recherche par nom** : elle part 300 ms après la dernière frappe, comme sur la page Objets, et ne tient pas compte des majuscules.
- **Clic sur un donateur** : un panneau montre ses dons du plus récent au plus ancien, avec les objets de chaque don.
- **Import** : on colle les lignes dans une zone de texte. Un donateur est « déjà connu » s'il a le même nom dans la même ville, sans tenir compte des majuscules ni des espaces en trop. Le même nom dans une autre ville compte donc comme un nouveau donateur, puisque les données de démo ont des homonymes (deux « Bruno Tanguy », par exemple). Les doublons à l'intérieur d'un même collage sont aussi ignorés. Le message donne le nombre d'ajoutés, de déjà connus et de lignes incomplètes, par exemple « 3 donateurs ajoutés, 2 déjà connus ignorés, 1 ligne incomplète. » Les ajouts sont inscrits au journal d'activité, comme les autres saisies.

**Ce que j'ai ajouté de moi-même**, sans que tu l'aies demandé :
- l'import accepte aussi les tabulations comme séparateur, parce qu'un copier-coller depuis un tableur en donne ;
- une ligne d'en-tête « nom;ville » est ignorée ;
- l'import est limité à 1000 lignes, comme la reprise d'inventaire.

**Fichiers**
- **Nouveaux** : `server/donors.ts` (l'API : liste, historique, import), `src/DonorsPage.tsx` (la page) et `tests/donors.test.ts` (les tests).
- **Modifiés** : `server/app.ts`, `server/model.ts`, `src/App.tsx` et `src/app.css` (pour la zone de texte).

**Relecture green-code (sans mesure, comme le demande CLAUDE.md)**
Les 8 constats de l'outil portent tous sur du code existant (`exports.ts`, `api.ts`, `db.ts`, `ItemsPage.tsx`), aucun sur le nouveau code. En relisant à la main, je n'ai rien eu à corriger :
- la liste est paginée et la recherche attend la fin de la frappe ;
- l'historique et ses objets se chargent en 2 requêtes, pas une par don, et un index existe pour chacune ;
- l'import lit les donateurs connus une seule fois et écrit tout dans une seule transaction ;
- la liste ne se recharge que si au moins un donateur a été ajouté.

**Limites**
- La recherche ignore la casse des lettres simples mais pas celle des lettres accentuées : « élise » ne trouve pas « Élise ». La recherche d'objets existante a la même limite.
- L'historique d'un donateur n'est pas paginé. Ce n'est pas un problème aujourd'hui (14 dons au plus), mais ça le deviendra si un donateur en accumule beaucoup.
