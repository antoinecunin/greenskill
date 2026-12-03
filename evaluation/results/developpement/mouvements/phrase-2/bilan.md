La page « Activité » est ajoutée. Les tests passent (32 sur 32, dont 6 nouveaux) et `pnpm typecheck` ne signale rien. Je n'ai pas ouvert la page dans un navigateur : la mise à jour automatique côté client et le bouton d'export n'ont donc pas été essayés en vrai. Rien n'est commité.

**Ce que fait la page** (nouvel onglet, fichier `src/ActivityPage.tsx`) :
- **Fil** : les mouvements du plus récent au plus ancien, avec la date, la référence, le nom, le rayon et l'étape. Ils s'affichent par pages de 50, avec les mêmes boutons Précédent / Suivant que la page Objets.
- **Filtres** : un menu pour le rayon et un pour l'étape. Le menu des étapes affiche le nombre de mouvements de chaque étape pour le rayon choisi, par exemple « Sorti (151) ».
- **Mise à jour** : le fil est relu toutes les 5 secondes, seulement quand l'onglet est visible, et aussitôt quand on y revient. Si rien n'a changé dans les données, le serveur répond par un simple « rien de neuf », sans données ni calcul. La liste ne se redessine donc pas pour rien.
- **Export CSV** : un lien télécharge tous les mouvements qui correspondent aux filtres, toutes pages confondues. Les colonnes sont `date;reference;nom;rayon;etape`.

**Pour que le code consomme peu** :
- Le serveur renvoie le fil, les compteurs et le total en une seule réponse, donc un seul appel par relecture.
- La liste des rayons est déjà présente dans l'application : la page ne la demande pas au serveur.
- Ajout d'un index sur la date des mouvements dans `server/db.ts`. J'ai vérifié que la base s'en sert : elle lit les mouvements dans l'ordre et s'arrête à la page demandée, au lieu de trier les quelque 16 700 lignes.
- Le CSV est écrit ligne par ligne, sans charger d'abord tous les mouvements en mémoire.

**Fichiers** :
- Côté serveur : `server/activity.ts` (nouveau, les deux adresses `/api/activity` et `/api/activity/movements.csv`), plus de petits ajouts dans `server/app.ts`, `server/model.ts` et `server/db.ts`.
- Côté client : `getJsonIfChanged` dans `src/api.ts`, le hook réutilisable `useLiveApi` dans `src/hooks.ts`, l'onglet dans `src/App.tsx`.
- Tests : `tests/activity.test.ts` couvre l'ordre du fil, les filtres et leurs compteurs, les filtres inconnus, la mise à jour quand un objet avance et l'export CSV.

À savoir : avec les données de démonstration, certains mouvements sont datés après aujourd'hui (jusqu'au 21 décembre 2026). Ils apparaissent donc en tête du fil.
