La page « Activité » est en place, avec un nouvel onglet entre « Événements » et « Bilan ». `pnpm test` passe (33 tests, dont 7 nouveaux), `pnpm typecheck` aussi, et `vite build` compile. Je n'ai pas fait de commit. Je n'ai pas ouvert la page dans un navigateur, et aucun test ne couvre le code React : le projet n'a pas d'environnement de test pour l'interface.

**Ce que fait la page** (`src/ActivityPage.tsx`, sur le modèle de `ItemsPage`)
- **Fil :** tableau Date / Étape / Référence / Objet / Rayon, du plus récent au plus ancien, 50 mouvements par page avec Précédent / Suivant.
- **Filtres :** un par rayon et un par étape. Chaque étape affiche son nombre de mouvements pour le rayon choisi, et « Toutes les étapes » affiche le total. Changer un filtre ramène à la page 1.
- **Mise à jour :** toutes les 3 secondes, la page demande au serveur son numéro de révision des données, qui augmente à chaque écriture. Le fil n'est relu que si ce numéro a changé, et la vérification s'arrête quand l'onglet est caché, comme sur la page Bilan. Cela se trouve dans un nouveau hook, `useServerChanges` (`src/hooks.ts`).
- **Export CSV :** colonnes `date;etape;reference;nom;rayon`.

**Côté serveur** (`server/activity.ts`, branché dans `server/app.ts`)
- `GET /api/activity` renvoie une page du fil, le nombre de mouvements par étape pour le rayon choisi et le total.
- `GET /api/activity/version` renvoie le numéro de révision.
- `GET /api/activity/movements.csv` produit l'export, en réutilisant `csvCell` pour protéger les cellules.
- J'ai ajouté un index sur la date des mouvements (`server/db.ts`), qui sert au tri du fil.

**Tests** (`tests/activity.test.ts`) : ordre du fil et pagination, filtres et nombres par étape, rayon ou étape inconnus, contenu et protection des cellules du CSV, et mise à jour après qu'un objet a avancé. Ils sont dans un fichier séparé pour partir de données neuves, car les tests de `api.test.ts` modifient la base.

**Choix à valider**
- **Portée de l'export :** il contient tous les mouvements qui correspondent aux filtres, pas seulement les 50 de la page affichée. C'est ce que j'ai compris de « les mouvements affichés par les filtres ».
- **Lien plutôt que bouton :** l'export est un lien de téléchargement, comme « Attestations de l'année » et « Ajouter à mon agenda » dans l'application. Il suffit de le mettre en forme si vous voulez qu'il ait l'air d'un bouton.

**Points à connaître**
- **Mouvements datés dans le futur :** les données de démonstration en contiennent jusqu'au 21/12/2026. Un objet avancé aujourd'hui sans date apparaît donc sous ces mouvements, et non en haut du fil.
- **Révision globale :** le numéro change à chaque écriture, y compris un nouveau don ou une reprise de tableur. Ces écritures créent aussi des mouvements « Arrivé », donc la relecture est justifiée.
- **Fil qui bouge pendant la lecture :** si quelqu'un fait avancer un objet pendant que vous êtes en page 2 ou plus, le contenu de la page se décale.
