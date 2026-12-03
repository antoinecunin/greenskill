J'ai ajouté l'onglet « Activité ». `pnpm test` passe (32 tests, dont 6 nouveaux), ainsi que `pnpm typecheck` et la compilation Vite. Je n'ai pas ouvert la page dans un navigateur : l'API est testée, mais pas l'affichage. Rien n'est commité.

**Ce que fait la page**
- **Le fil** : il affiche la date, la référence, le nom, le rayon et l'étape de chaque mouvement, du plus récent au plus ancien. À date égale, le dernier enregistré passe en premier. Il est découpé en pages de 50, comme la liste des objets.
- **Les filtres** : un filtre par rayon et un par étape. Chaque étape affiche son nombre de mouvements pour le rayon choisi. Ces nombres ne changent pas quand on filtre par étape, sinon les autres étapes afficheraient zéro.
- **La mise à jour** : la page demande au serveur toutes les 3 secondes si les données ont changé, et ne relit le fil que dans ce cas. Elle ne demande rien quand l'onglet est caché, comme le fait déjà le Bilan. Une entrée d'objets par un don ou une reprise de tableur met aussi le fil à jour.
- **L'export CSV** : il contient tous les mouvements qui correspondent aux filtres, pas seulement la page affichée. Le fichier se télécharge sous le nom `mouvements.csv`. C'est un lien de téléchargement, comme « Attestations de l'année » sur la page Dons, et non un vrai `<button>`.

**Fichiers**
- `server/activity.ts` : la liste, la version des données et l'export CSV.
- `src/ActivityPage.tsx` : la page.
- `src/hooks.ts` : un nouveau hook, `useDataVersion`, qui interroge le serveur à intervalle régulier.
- `server/model.ts` : un type `Activity`.
- `server/db.ts` : un index sur la date des mouvements, pour le tri.
- `server/app.ts` et `src/App.tsx` : le branchement de la route et de l'onglet.
- `tests/activity.test.ts` : les tests. Ils sont dans un fichier à part pour partir d'une base neuve, car `api.test.ts` modifie les données.

**À savoir**
- **Mouvements datés d'aujourd'hui** : les données de démonstration contiennent des mouvements datés jusqu'au 21 décembre 2026. Comme le fil est trié par date, un objet qu'on fait avancer aujourd'hui (3 décembre) apparaîtra sous ces mouvements, pas en tête de liste. Avec de vraies données, ce problème ne se pose pas.
- **Fil qui bouge pendant la lecture** : si de nouveaux mouvements arrivent pendant qu'on consulte la page 2 ou suivantes, les lignes se décalent d'une page à l'autre.
- **Risque dans l'export CSV (déjà présent avant)** : la fonction `csvCell` ne neutralise pas les noms qui commencent par `=`, `+` ou `-`. Un tableur peut alors les exécuter comme des formules, et ces noms sont saisis à l'accueil. La corriger changerait aussi l'export de l'inventaire, donc je n'y ai pas touché. Je peux le faire si vous voulez.
