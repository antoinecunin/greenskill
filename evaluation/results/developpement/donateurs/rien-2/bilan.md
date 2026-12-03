La page « Donateurs » est en place : un nouvel onglet entre « Dons » et « Événements ». `pnpm test` passe (38 tests, dont 12 nouveaux), et `pnpm typecheck` et `pnpm build` aussi. J'ai lancé le serveur compilé pour tester l'API, mais je n'ai pas ouvert la page dans un navigateur. Aucun commit.

**Ce que fait la page**
- **Liste** : nom, ville, nombre de dons, poids total donné et date du dernier don, 50 par page, triée par nom. Les donateurs qui n'ont encore rien donné apparaissent aussi (0 don, « — » pour la date).
- **Recherche par nom** : ni les majuscules ni les accents ne comptent (« elise » trouve « Élise »).
- **Clic sur un donateur** : un panneau montre ses dons, du plus récent au plus ancien, avec les objets de chacun.
- **Import** : on colle les lignes `nom;ville` dans une zone de texte. Le message affiché donne le nombre de donateurs ajoutés, ceux déjà connus, et les lignes refusées avec leur numéro.

**Choix à valider pour l'import**
- **Qui est « déjà connu »** : un donateur qui a le même nom et la même ville, sans tenir compte des majuscules ni des espaces en trop. Je compare la ville parce que le jeu de données contient beaucoup d'homonymes : il y a 600 donateurs pour seulement 99 noms différents. « Élise Perrin;Brest » est donc ajoutée même s'il existe déjà une Élise Perrin à Rennes. Les accents, eux, comptent : « Elise » et « Élise » sont vues comme deux personnes différentes.
- **Ce que j'ai ajouté sans que vous le demandiez** :
  - un doublon à l'intérieur d'un même collage n'est ajouté qu'une fois ;
  - une ligne d'en-tête `nom;ville` est ignorée ;
  - les tabulations sont acceptées comme séparateur, car un copier-coller depuis Excel ou LibreOffice donne des tabulations, pas des `;` ;
  - un collage est limité à 1000 lignes, comme l'import d'inventaire ;
  - les ajouts sont inscrits dans le journal d'activité.
- **Numéros de ligne** : ceux qui sont signalés comptent les lignes vides, donc ils correspondent au tableur. L'import d'inventaire existant ne les compte pas. Ses numéros peuvent donc être décalés : son propre test attend « ligne 5 » pour ce qui est en fait la 6ᵉ ligne. Je n'y ai pas touché.

**Fichiers**
- **Nouveaux** :
  - `server/donors.ts` : les routes `GET /api/donors`, `GET /api/donors/:id` et `POST /api/donors/import` ;
  - `src/DonorsPage.tsx` : la page ;
  - `tests/donors.test.ts` : les tests de l'API. Ils sont dans un fichier séparé pour que l'import ne modifie pas les données utilisées par les autres tests.
- **Modifiés** :
  - `server/app.ts` et `src/App.tsx` : branchement de la route et de l'onglet ;
  - `server/model.ts` : les types ;
  - `src/api.ts` : `postText`, pour envoyer du texte brut ;
  - `src/format.ts` : `importSummary`, qui écrit le message de résultat. Son test est dans `tests/utils.test.ts` ;
  - `src/app.css` : la police s'applique aussi à la zone de texte.
