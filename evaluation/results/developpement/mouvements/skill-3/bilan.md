J'ai ajouté l'onglet **Activité**, entre « Événements » et « Bilan ». `pnpm test` passe (31 tests, dont 5 nouveaux dans `tests/activity.test.ts`) et `pnpm typecheck` aussi. Je n'ai pas ouvert la page dans un navigateur : le côté React n'est vérifié que par le typecheck. Rien n'est commité.

**Ce que fait la page**
- **Le fil** liste les mouvements du plus récent au plus ancien : date, étape, référence, nom et rayon de l'objet. Il est découpé en pages de 50, avec les boutons Précédent / Suivant comme dans la page Objets.
- **Les filtres** : un menu par rayon et un menu par étape. Chaque étape affiche son nombre de mouvements pour le rayon choisi, par exemple « Réparé (459) » pour les Cycles.
- **La mise à jour en direct** : le serveur prévient la page dès qu'une écriture est enregistrée (déplacement, don, import de tableur), et la page recharge alors le fil et les nombres. La connexion se rétablit seule si le wifi coupe. Si l'onglet est caché, le rechargement attend qu'il redevienne visible. Une série de mouvements rapprochés, comme « Passer en rayon », ne provoque qu'un seul rechargement.
- **L'export CSV** : le lien « Exporter en CSV » télécharge tous les mouvements qui correspondent aux filtres, pas seulement la page affichée. Les colonnes sont `date;etape;reference;nom;rayon`.

**Fichiers modifiés**
- `server/activity.ts` (nouveau) : le fil, les nombres par étape, l'export CSV et le flux de mise à jour.
- `server/db.ts` : un mécanisme pour être prévenu après chaque écriture, et un index sur la date des mouvements pour que le fil ne trie pas toute la table à chaque page.
- `src/hooks.ts` : `useDataChanges()`, qui écoute le serveur.
- `src/ActivityPage.tsx` (nouveau), et des retouches dans `src/App.tsx`, `server/app.ts` et `server/model.ts`.

**Relecture green-code (sans mesure)**
- Les 8 alertes de l'outil portent toutes sur du code qui existait déjà, aucune sur le mien. Je n'y ai pas touché.
- J'ai corrigé trois choses dans mon code :
  - Le fil recomptait tous les mouvements à chaque changement de page. Il lit maintenant seulement la page plus une ligne, pour savoir s'il y a une suite, et le total vient des nombres par étape déjà chargés.
  - Deux champs inutiles à la page étaient envoyés pour rien ; je les ai retirés.
  - L'export lit les lignes une à une au lieu de les charger toutes d'abord.
- J'ai laissé de côté le calcul des nombres par étape : il parcourt tous les mouvements, ce qu'on ne peut pas éviter pour tout compter, et il ne tourne qu'au changement de rayon ou quand les données changent.

Les données de départ contiennent des mouvements datés dans le futur, jusqu'au 21 décembre 2026. Ils apparaissent donc en haut du fil.
