La page **Activité** est en place, sans commit. `pnpm test` passe (31 tests, dont 5 nouveaux), ainsi que `pnpm typecheck` et `pnpm build`. J'ai aussi lancé le serveur construit : la mise à jour en direct arrive bien malgré la compression, et une déconnexion du navigateur ne provoque pas d'erreur. Je n'ai pas ouvert la page elle-même dans un navigateur.

**Serveur** (`server/activity.ts`, branché dans `server/app.ts`)
- `GET /api/activity?step=&category=&page=` renvoie le fil par pages de 50, comme pour les objets. Chaque ligne donne la référence, le nom et le rayon de l'objet. Le fil est trié par date de mouvement décroissante.
- La réponse contient aussi le nombre de mouvements de chaque étape pour le rayon choisi. Ce décompte est gardé en mémoire tant que les données ne changent pas, et il sert aussi à calculer le total des pages, ce qui évite un second comptage.
- Une étape ou un rayon inconnu est refusé (erreur 400).
- `GET /api/activity/movements.csv` exporte tous les mouvements qui correspondent aux filtres, pas seulement la page affichée. Colonnes : `date;reference;nom;rayon;etape`.
- `server/db.ts` : j'ai ajouté un index sur `movements(moved_on)`, pour que SQLite lise le fil dans l'ordre sans tout trier. `transaction()` prévient désormais les abonnés à chaque écriture.

**Mise à jour en direct**
- Plutôt que d'interroger le serveur toutes les quelques secondes, la page garde une connexion ouverte (`/api/activity/stream`, avec `EventSource`). Le serveur n'y envoie un message que lorsque les données changent : rien ne circule tant que personne ne fait avancer un objet.
- La page relit le fil seulement si la version a changé, après 500 ms de calme. Ainsi, « Passer en rayon », qui enchaîne jusqu'à 3 étapes, ne provoque qu'une seule relecture.
- En cas de coupure, le navigateur se reconnecte tout seul et le serveur renvoie la version actuelle.

**Client**
- `src/ActivityPage.tsx` contient le filtre par rayon, le filtre par étape (avec le nombre de mouvements entre parenthèses), le tableau, la pagination et l'export CSV.
- La liste des rayons est lue directement dans `server/reference.ts`, ce qui évite une requête.
- Nouvel onglet dans `src/App.tsx` et nouveau hook `useLiveVersion` dans `src/hooks.ts`.

**À savoir**
- L'export CSV est un lien `download`, comme « Attestations de l'année » sur la page Dons, et non un `<button>`. Je peux le styler comme un bouton si vous préférez.
- Les données de démonstration contiennent des mouvements datés après aujourd'hui (jusqu'au 21/12/2026). Ils apparaissent donc en tête du fil.
- Les nouveaux tests sont dans `tests/activity.test.ts`, avec une base fraîche, séparée des tests existants qui modifient les données.
