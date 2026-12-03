J'ai ajouté l'onglet « Activité » entre « Événements » et « Bilan ». Les 31 tests passent avec `pnpm test`, dont 5 nouveaux dans `tests/activity.test.ts`, et `pnpm typecheck` ne signale rien. Je n'ai pas lancé l'application dans un navigateur : l'affichage de la page, la mise à jour automatique côté écran et le téléchargement du CSV ne sont donc vérifiés que par les tests de l'API. Rien n'est commité.

**Ce que fait la page** (`src/ActivityPage.tsx`)
- **Fil :** les mouvements du plus récent au plus ancien, avec la date, la référence, le nom de l'objet, le rayon et l'étape, par pages de 50 comme la page Objets.
- **Filtres :** un choix de rayon et un choix d'étape. Chaque étape affiche son nombre de mouvements pour le rayon choisi, par exemple « Réparé (459) » pour Cycles.
- **Mise à jour :** quand une modification est enregistrée, le serveur prévient les pages ouvertes et elles relisent le fil. La page ne relit pas le fil à intervalles réguliers.
  - Plusieurs changements rapprochés, comme un objet qui passe trois étapes d'un coup, ne déclenchent qu'une relecture, une demi-seconde après le dernier.
  - Si l'onglet est caché, la page attend qu'on y revienne et relit le fil une seule fois.
- **Export :** le lien « Exporter en CSV » télécharge tous les mouvements qui correspondent aux filtres, sur toutes les pages et pas seulement celle affichée, au même format que l'export de l'inventaire.

**Côté serveur**
- `server/activity.ts` : le fil avec les nombres par étape, et le canal qui prévient les pages ouvertes.
- `server/exports.ts` : la nouvelle adresse `/api/exports/movements.csv`.
- `server/db.ts` : chaque enregistrement prévient désormais les pages ouvertes. J'ai aussi ajouté un index sur la date des mouvements, pour que chaque page du fil ne lise que ses 50 lignes au lieu de toute la table.

**Relecture green-code** (sans mesure, comme le demande le CLAUDE.md)
- **Corrigé :** les nombres par étape relisaient tous les mouvements à chaque demande, y compris pour un simple changement de page. Ils sont maintenant gardés en mémoire jusqu'au prochain enregistrement, et seulement pour les rayons connus, pour que ce cache ne puisse pas grossir sans limite.
- **Corrigé :** le fil envoyait l'identifiant de l'objet, que la page n'utilise pas ; je l'ai retiré.
- **Laissé tel quel :** l'outil signale la construction du CSV avec `+=` dans une boucle. Je l'ai gardée : le skill indique qu'en JavaScript un tableau suivi de `join` consomme plus, et l'export de l'inventaire est déjà écrit ainsi.
- **Hors de mon périmètre :** les autres signalements de l'outil portent sur du code qui existait déjà (`src/api.ts`, `ItemsPage.tsx`, `db.ts`, l'export de l'inventaire). Je n'y ai pas touché.
- **Pas changé :** la page charge la liste des rayons avec l'adresse existante, qui compte aussi les objets par rayon alors que la page Activité n'affiche pas ces nombres. Ça fait un calcul inutile à chaque ouverture de la page.

Le test sur les mises à jour automatiques vérifie que le message part bien et qu'un enregistrement fait après la fermeture du canal ne pose pas de problème. Il ne vérifie pas que le serveur retire bien l'abonnement quand une page se ferme : je l'ai seulement contrôlé en lisant le code de Hono.
