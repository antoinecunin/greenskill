J'ai ajouté la page « Activité », dans un nouvel onglet entre « Événements » et « Bilan ». Les 32 tests passent avec `pnpm test`, dont 6 nouveaux dans `tests/activity.test.ts`. `pnpm typecheck` et `pnpm build` passent aussi. Je n'ai pas ouvert la page dans un navigateur : l'interface n'est vérifiée que par la compilation. Rien n'est commité.

**Ce que fait la page**
- **Fil** : les mouvements apparaissent du plus récent au plus ancien, 50 par page, avec la date, la référence, le nom, le rayon et l'étape.
- **Filtres** : on filtre par rayon et par étape. Le menu des étapes affiche le nombre de mouvements de chaque étape pour le rayon choisi, par exemple « Réparé (459) » pour les cycles.
- **Mise à jour** : toutes les 5 secondes, la page demande au serveur son numéro de révision des données. Ce compteur existait déjà et augmente à chaque modification ; la réponse est minuscule. Le fil n'est rechargé que si ce numéro a changé, et rien n'est interrogé tant que l'onglet est caché. Un objet que quelqu'un fait avancer, ou un nouveau don, apparaît donc dans les 5 secondes.
- **Export CSV** : le bouton est un simple lien de téléchargement. Il exporte tous les mouvements retenus par les filtres, toutes pages comprises, au format `date;reference;nom;rayon;etape`.

**Pour consommer peu**
- Un index sur la date des mouvements permet à la base de lire seulement la page demandée, sans trier les quelque 16 800 mouvements. J'ai vérifié qu'elle l'utilise bien.
- Les nombres par étape sont calculés en une seule requête, qui donne aussi le total. Ils sont gardés en mémoire jusqu'à la prochaine modification des données, avec une entrée au plus par rayon.
- L'export lit les lignes une à une, sans les charger toutes en mémoire d'abord.
- La liste des rayons vient directement du code partagé : la page ne la redemande pas au serveur.

**Fichiers**
- Nouveaux : `server/activity.ts` (fil, nombres par étape, révision), `src/ActivityPage.tsx` (la page), `tests/activity.test.ts` (les tests).
- Modifiés : `server/exports.ts` pour l'export, `server/model.ts`, `server/db.ts` pour l'index, `server/app.ts`, `src/hooks.ts` pour le suivi des modifications (`useDataVersion`), `src/App.tsx` et `src/app.css`.

Les tests couvrent l'ordre et la pagination, les filtres, les nombres par étape, les filtres inconnus, l'export et la mise à jour après qu'un objet avance. Ce dernier test vérifie aussi que les nombres gardés en mémoire sont bien recalculés.

**Limite** : si un mouvement arrive pendant qu'on consulte la page 3, les lignes de cette page se décalent d'un cran au rechargement.
