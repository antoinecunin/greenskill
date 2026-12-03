J'ai ajouté l'onglet « Donateurs », entre « Dons » et « Événements ». Les 35 tests passent avec `pnpm test`, dont 9 nouveaux. Le typage (`pnpm typecheck`) et la compilation du front sont propres. Je n'ai pas testé la page dans un navigateur. Rien n'est commité.

**Ce que fait la page**
- **Liste** : nom, ville, nombre de dons, poids total et date du dernier don, triés par ordre alphabétique. Les donateurs qui n'ont encore rien donné apparaissent aussi, avec 0 don et « — » comme date. Pour le donateur que j'ai vérifié, le poids total est le même que dans le classement de l'onglet Bilan (274,1 kg).
- **Recherche par nom** : elle ne tient compte ni des accents, ni des majuscules, ni des espaces en trop. « elise » trouve donc « Élise ». La ville n'entre pas dans la recherche.
- **Clic sur un donateur** : un panneau affiche ses dons, du plus récent au plus ancien, avec la référence et le nom de chaque objet.
- **Import** : on colle des lignes `nom;ville` dans une zone de texte. Une tabulation marche aussi comme séparateur, puisque c'est ce que produit un copier-coller depuis un tableur. Une ligne d'en-tête `nom;ville` est ignorée. Le résultat s'affiche sous la forme « 3 donateurs ajoutés, 2 déjà connus », suivi des lignes refusées s'il y en a.

**Trois choix à valider**
- **Qui est « déjà connu »** : un donateur est considéré comme connu si le **même nom existe dans la même ville**. La base contient beaucoup d'homonymes dans des villes différentes (6 « Awa Morel », par exemple), donc comparer le nom seul aurait écarté de vrais nouveaux donateurs. Les doublons à l'intérieur d'un même collage ne sont ajoutés qu'une fois.
- **Lignes refusées** : une ligne sans nom ou sans ville est refusée, avec son numéro dans le texte collé. Au-delà de 1000 lignes, l'import est entièrement refusé, comme pour l'import d'inventaire existant.
- **Pas de pagination** : la liste renvoie tous les donateurs. Avec 600 donateurs ça reste léger, mais une pagination comme sur l'onglet Objets serait à prévoir si leur nombre augmente beaucoup.

Chaque donateur ajouté est inscrit dans le journal d'activité.

**Fichiers**
- `server/donors.ts` (nouveau) : les adresses de l'API pour la liste, l'historique et l'import.
- `src/DonorsPage.tsx` (nouveau) : la page.
- `tests/donors.test.ts` (nouveau) : les tests sont dans un fichier à part, sinon les donateurs importés auraient changé les chiffres attendus par `tests/api.test.ts`.
- Modifiés :
  - `server/app.ts` : branche les nouvelles adresses.
  - `server/model.ts` : les types des donateurs.
  - `src/App.tsx` : le nouvel onglet.
  - `src/api.ts` : une petite fonction `postText` pour envoyer le texte collé tel quel.
  - `src/app.css` : la mise en forme de la zone d'import.
