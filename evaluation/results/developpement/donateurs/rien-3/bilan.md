J'ai ajouté l'onglet « Donateurs ». `pnpm test` passe (31 tests, dont 5 nouveaux), `pnpm typecheck` aussi, et le site se compile. Je n'ai pas ouvert la page dans un navigateur : l'interface n'est vérifiée que par la compilation. Aucun commit n'a été fait.

**Côté serveur** (nouveau fichier `server/donors.ts`, sur le modèle de `donations.ts` et `exports.ts`) :
- `GET /api/donors?q=…` renvoie pour chaque donateur sa ville, son nombre de dons, le poids total et la date de son dernier don, triés par nom. Les donateurs qui n'ont encore rien donné apparaissent aussi, avec 0 et sans date.
- La recherche porte sur le nom uniquement. Elle ignore les accents et les majuscules : « elise morel » trouve « Élise Morel ».
- `GET /api/donors/:id` renvoie l'historique des dons, du plus récent au plus ancien, avec les objets de chaque don.
- `POST /api/donors/import` reçoit le texte collé (`nom;ville`) et répond `{ created, ignored, rejected }`. Il refuse au-delà de 1000 lignes, comme l'import d'inventaire existant. Chaque ajout est noté dans le journal d'activité.

**Côté interface** (`src/DonorsPage.tsx`) : le tableau des donateurs, un champ de recherche, la fiche du donateur au clic sur son nom, et une zone d'import. Après un import, la page affiche par exemple « 2 donateurs ajoutés, 3 déjà connus, ligne 7 : nom ou ville manquant », puis recharge la liste.

**Choix faits pour l'import, à valider :**
- **Ce qui compte comme « déjà connu » :** même nom et même ville, sans tenir compte des accents, des majuscules ni des espaces en trop. Le nom seul ne suffit pas, car les données ont déjà plusieurs homonymes dans des villes différentes (deux « Awa Benali », à Rennes et à Bruz). Un doublon à l'intérieur du même collage compte aussi comme déjà connu.
- **Tabulations acceptées en plus du `;` :** un vrai copier-coller depuis un tableur sépare les colonnes par des tabulations.
- **Ligne d'en-tête :** si la première ligne est `nom;ville`, elle est sautée.
- **Lignes incomplètes :** une ligne sans nom ou sans ville est refusée, avec son numéro de ligne.

**À savoir :** la liste n'est pas découpée en pages. Elle renvoie tous les donateurs (600 aujourd'hui), ce qui passe bien maintenant mais deviendra lourd si les imports font beaucoup grossir la liste.

Les autres fichiers modifiés sont de petites retouches : la route dans `server/app.ts`, les types dans `server/model.ts`, la fonction `postText` dans `src/api.ts` pour envoyer le texte brut, l'onglet dans `src/App.tsx`, et le style de la zone d'import dans `src/app.css`.
