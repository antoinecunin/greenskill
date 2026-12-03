J'ai ajouté l'onglet « Donateurs ». `pnpm test` passe (32 tests, dont 6 nouveaux), ainsi que la vérification des types et le build du front. Je n'ai pas ouvert l'application dans un navigateur, donc l'écran lui-même n'est pas testé. Rien n'est commité.

**Serveur** (`server/donors.ts`, branché dans `server/app.ts`)
- **Liste** : nom, ville, nombre de dons, poids total et date du dernier don, triée par nom et affichée par pages de 50 comme les objets. Pour consommer peu, la base ne calcule les totaux que pour les 50 donateurs de la page affichée. Un donateur sans don apparaît avec 0 don et pas de date.
- **Recherche** : `?q=` filtre sur le nom. Côté écran, la requête part 300 ms après la fin de la frappe.
- **Historique** : au clic, les dons du donateur s'affichent du plus récent au plus ancien, avec leurs objets. Les objets sont lus en une seule requête, comme sur la page Dons.
- **Import** : on colle les lignes `nom;ville` dans un champ et l'écran affiche par exemple « 2 donateurs ajoutés, 1 déjà connu, 1 ligne incomplète ». Comme pour l'import d'inventaire, la limite est de 1000 lignes et chaque ajout est noté dans le journal.

**Choix à valider**
- **« Déjà connu »** veut dire même nom **et** même ville. La comparaison ignore les majuscules et les espaces en trop : « bruno  tanguy ; BETTON » correspond à « Bruno Tanguy, Betton ». Je n'ai pas comparé sur le nom seul parce que les données contiennent déjà plusieurs homonymes dans des villes différentes, comme les deux « Awa Tanguy ». Une ligne présente deux fois dans le même collage n'est ajoutée qu'une fois.
- **Tabulation acceptée** : en plus du `;`, l'import accepte la tabulation comme séparateur, car c'est ce que donne un copier-coller direct depuis Excel ou LibreOffice. Une éventuelle ligne d'en-tête `nom;ville` est ignorée.
- **Accents dans la recherche** : comme pour la recherche d'objets, majuscules et minuscules sont confondues seulement pour les lettres sans accent. « élise » ne trouve donc pas « Élise ».

**Autres modifications**
- `postText` dans `src/api.ts` : il n'existait pas d'envoi de texte brut côté client.
- `donorImportMessage` dans `src/format.ts`.
- Les types `DonorSummary` et `DonorHistory` dans `server/model.ts`.
- Un peu de CSS pour le champ d'import.

Pour vérifier le build, j'ai lancé `vite build`, puis supprimé le dossier `dist/` qu'il produit. Je n'ai pas regardé avant s'il en existait déjà un : si c'était le cas, un `pnpm build` le recrée.
